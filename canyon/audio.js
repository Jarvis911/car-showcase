import { bank, soundStage } from "../src/workshop/exhaust.js";
import { wet, sat, sin, driver, boostAt, smooth, random } from "./track.js";

// An RPM-responsive mix built from the P1 bank designed for the garage.
// The air, skid and spray channels follow the same telemetry as the visuals.
export function soundtrack(notice) {
  let stage,
    context,
    master,
    gust,
    stream,
    slide,
    filtered,
    making,
    enabled = false;
  const support =
    "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  let narration = false,
    voice,
    active = 0;
  function speaker() {
    if (!support) return;
    const all = speechSynthesis
      .getVoices()
      .filter((v) => /^en[-_]/i.test(v.lang));
    voice =
      all.find((v) =>
        /Daniel|Alex|Aaron|Evan|Ryan|Guy|David|English UK Male/i.test(v.name),
      ) ||
      all.find((v) => v.default) ||
      all[0];
  }
  if (support) {
    speaker();
    speechSynthesis.addEventListener?.("voiceschanged", speaker);
  }
  function cancel() {
    if (support && narration) {
      active++;
      speechSynthesis.cancel();
    }
  }
  function say(line) {
    if (!narration || !enabled || !support || !line) return;
    cancel();
    const serial = active;
    const speech = new SpeechSynthesisUtterance(line);
    if (voice) speech.voice = voice;
    speech.lang = voice?.lang || "en-US";
    speech.rate = 1.14;
    speech.pitch = 0.92;
    speech.volume = 0.96;
    speech.onerror = (e) => {
      if (serial !== active || ["interrupted", "canceled"].includes(e.error))
        return;
      notice("Narration unavailable on this device. Captions are on.");
      narration = false;
    };
    try {
      speechSynthesis.speak(speech);
    } catch {
      speech.onerror({ error: "unavailable" });
    }
  }
  async function start() {
    if (!window.AudioContext) {
      enabled = false;
      notice("Audio is unavailable on this device.");
      return;
    }
    context ??= new AudioContext();
    await context.resume();
    if (making) return making;
    making = (async () => {
      const track = await context.decodeAudioData((await bank("p1")).slice(0));
      stage = soundStage(context, "p1", track);
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      const air = context.createBuffer(
          1,
          context.sampleRate * 3,
          context.sampleRate,
        ),
        data = air.getChannelData(0);
      for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1;
      const layer = (hz, quality) => {
        const src = context.createBufferSource();
        src.buffer = air;
        src.loop = true;
        const filter = context.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = hz;
        filter.Q.value = quality;
        const gain = context.createGain();
        gain.gain.value = 0;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        src.start(0, Math.random());
        return { gain: gain.gain, freq: filter.frequency };
      };
      gust = layer(230, 0.36);
      stream = layer(1450, 0.56);
      slide = layer(490, 0.84);
      filtered = layer(85, 1);
    })();
    return making;
  }
  function sound(on) {
    enabled = on;
    if (on)
      start().catch(() => {
        enabled = false;
        making = null;
        notice("Could not load engine audio. Tap sound to retry.");
      });
    else {
      cancel();
      narration = false;
      if (context) context.suspend().catch(() => {});
    }
  }
  function speak(on) {
    if (on && !enabled) sound(true);
    if (!on) cancel();
    narration = on && support;
  }
  let gear = 0,
    shift = -1,
    prev = -1;
  function update(p, boost, t, story) {
    if (!enabled || !stage || context.state !== "running") return;
    const { d, speed, x } = p;
    const selected = Math.min(6, Math.max(1, Math.floor(speed / 13) + 1));
    if (gear !== selected || t < prev) {
      shift = t;
      gear = selected;
    }
    prev = t;
    const rpm =
      1080 +
      Math.min(
        6800,
        (5150 * speed) / (gear * 12.6) + 460 * boost + 145 * sin(t * 3.4),
      );
    const cut = t - shift < 0.093;
    const level = narration && story ? 0.24 : 0.57;
    stage.update(
      {
        rpm,
        age: t + 1,
        throttle: cut ? 0 : 0.51 + 0.48 * boost,
        spool: 0.13 + boost * 0.35,
        fire: rpm / 15,
      },
      level,
      sin(t * 1.4) * 0.28,
    );
    const set = (node, n) => node.setTargetAtTime(n, context.currentTime, 0.07);
    const v = sat(speed / 62);
    set(master.gain, level);
    set(gust.gain, 0.21 * v + 0.31 * boost);
    set(stream.gain, (0.04 * boost + 0.22 * wet(d)) * v);
    set(slide.gain, (0.038 + Math.abs(p.steer || 0) * 0.18) * v);
    set(slide.freq, 640 + 230 * v);
    set(filtered.gain, 0.27 * v + 0.64 * (p.shake || 0) + boost * 0.51);
  }
  function pause(stopped) {
    if (stopped) cancel();
    if (!context || !enabled) return;
    if (stopped) context.suspend().catch(() => {});
    else context.resume().catch(() => {});
  }
  return {
    support,
    say,
    cancel,
    sound,
    speak,
    pause,
    update,
    get on() {
      return enabled;
    },
    get voice() {
      return narration;
    },
  };
}

// A separately scheduled audio graph keeps tire wash and engine load in sync
// even if exporting one frame takes longer than its playback time.
export async function filmSound(start, end, story, voiceFile, signal) {
  const ctx = new OfflineAudioContext(
    2,
    Math.round((end - start) * 48000),
    48000,
  );
  const source = await ctx.decodeAudioData((await bank("p1")).slice(0));
  const engine = soundStage(ctx, "p1", source);
  if (voiceFile) {
    const clip = ctx.createBufferSource();
    try {
      clip.buffer = await ctx.decodeAudioData(await voiceFile.arrayBuffer());
    } catch {
      throw Error("Cannot decode that voice track. Try a WAV or MP3 file.");
    }
    clip.connect(ctx.destination);
    clip.start(0);
  }
  const noise = ctx.createBuffer(1, 96000, 48000);
  const air = noise.getChannelData(0),
    r = random(629);
  for (let j = 0; j < air.length; j++) air[j] = r() * 2 - 1;
  function brush(hz) {
    const filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      src = ctx.createBufferSource();
    src.loop = true;
    src.buffer = noise;
    src.connect(filter);
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = 0.75;
    filter.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.value = 0;
    src.start(0);
    return gain.gain;
  }
  const wind = brush(230),
    spray = brush(1550),
    jet = brush(96);
  for (let i = 0; i < Math.ceil(30 * (end - start)); i++) {
    const time = i / 30,
      t = start + time;
    const p = driver(t),
      boost = Math.max(boostAt(t), story ? smooth(2.24, 0.8, t) : 0);
    const v = (driver(t + 0.025).d - driver(t - 0.025).d) / 0.05;
    const gear = Math.min(6, Math.max(1, Math.floor(v / 13) + 1));
    const rpm =
      1080 +
      Math.min(
        6800,
        (5150 * v) / (gear * 12.6) + 460 * boost + 145 * sin(t * 3.4),
      );
    const level =
      (voiceFile ? 0.21 : 0.58) *
      smooth(0, 0.13, time) *
      smooth(end, end - 0.32, t);
    engine.update(
      {
        rpm,
        age: time + 1,
        throttle: 0.49 + 0.5 * boost,
        spool: 0.13 + boost * 0.35,
        fire: rpm / 15,
      },
      level,
      sin(t * 1.4) * 0.28,
      1,
      time,
    );
    wind.linearRampToValueAtTime(level * (0.22 + 0.27 * boost), time);
    spray.linearRampToValueAtTime(level * (0.02 + 0.28 * wet(p.d)), time);
    jet.linearRampToValueAtTime(level * (0.21 + 0.59 * boost), time);
  }
  signal.throwIfAborted();
  return ctx.startRendering();
}
