import ranges from "./samples.json";
import { motors } from "./motors.js";
const files = {
  porsche: "/tour/stand-porsche.wav",
  supra: "/tour/stand-supra.wav",
  p1: "/tour/stand-p1.wav",
  centenario: "/tour/stand-centenario.wav",
  laferrari: "/tour/stand-laferrari.wav",
};
const raw = new Map();
export function bank(id) {
  if (!raw.has(id))
    raw.set(
      id,
      fetch(files[id])
        .then((r) => {
          if (!r.ok) throw Error("Engine audio unavailable");
          return r.arrayBuffer();
        })
        .catch((err) => {
          raw.delete(id);
          throw err;
        }),
    );
  return raw.get(id);
}
const bounded = (x, min = 0, max = 1) => Math.max(min, Math.min(x, max));
// Mixer also runs in OfflineAudioContext so tests exercise the actual signal path.
export function soundStage(ctx, id, buffer, when = ctx.currentTime) {
  const p = motors[id],
    spans = ranges[id],
    nodes = [];
  const gain = (output, n = 0) => {
    const g = ctx.createGain();
    g.gain.value = n;
    g.connect(output);
    return g;
  };
  const filter = (target, kind, hz, q = 1) => {
    const f = ctx.createBiquadFilter();
    f.type = kind;
    f.frequency.value = hz;
    f.Q.value = q;
    f.connect(target);
    return f;
  };
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -10;
  compressor.ratio.value = 5;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.11;
  compressor.connect(ctx.destination);
  const volume = gain(compressor, 0),
    room = gain(volume, 0.84);
  // Short asymmetric reflections off two hard workshop walls.
  const pan = ctx.createStereoPanner();
  pan.connect(room);
  const exhaust = filter(pan, "lowpass", 6300, 0.64);
  for (const sign of [-1, 1]) {
    const d = ctx.createDelay(0.1);
    d.delayTime.value = sign === -1 ? 0.0157 : 0.0263;
    const wall = ctx.createStereoPanner();
    wall.pan.value = sign * 0.74;
    wall.connect(volume);
    room.connect(d);
    d.connect(filter(gain(wall, 0.125), "lowpass", 3000, 0.3));
  }
  function sample(i, loop, level, time) {
    const [a, b] = spans[i],
      s = ctx.createBufferSource(),
      v = gain(exhaust, level);
    s.buffer = buffer;
    s.connect(v);
    if (loop) {
      s.loop = true;
      s.loopStart = a;
      s.loopEnd = b;
      s.start(time, a);
    } else {
      s.start(time, a, b - a);
      s.onended = () => {
        s.disconnect();
        v.disconnect();
      };
    }
    if (loop || i === 0) nodes.push(s);
    return { s, v };
  }
  sample(0, false, 1.08, when);
  const layers = [1, 2, 3].map((i) => sample(i, true, 0, when));
  // Each bank contributes one pulse per cylinder every two crank revolutions.
  const pulsers = [-1, 1].map((sign) => {
    const out = ctx.createStereoPanner();
    out.pan.value = sign * p.spread;
    out.connect(room);
    const throat = filter(out, "lowpass", p.resonance, 0.87);
    const motor = ctx.createOscillator(),
      amplitude = gain(throat);
    const cos = new Float32Array(28),
      sin = new Float32Array(28);
    for (let h = 1; h < 28; h++) {
      const phase =
        h * (sign === 1 ? Math.PI + 0.031 : 0) + 0.33 * Math.sin(h * p.timbre);
      const w = Math.exp((-h * 0.26) / p.timbre) * (h === 2 ? 1.4 : 1);
      cos[h] = w * Math.cos(phase);
      sin[h] = w * Math.sin(phase);
    }
    motor.setPeriodicWave(ctx.createPeriodicWave(cos, sin));
    motor.connect(amplitude);
    motor.start(when);
    nodes.push(motor);
    return { motor, amplitude, throat };
  });
  const air = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    samples = air.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const wind = ctx.createBufferSource();
  wind.buffer = air;
  wind.loop = true;
  const induction = gain(room),
    breath = filter(induction, "bandpass", 950, 1.3);
  const waste = gain(room);
  wind.connect(breath);
  wind.connect(filter(waste, "highpass", 3300, 0.76));
  wind.start(when);
  nodes.push(wind);
  const turbo = ctx.createOscillator(),
    whistle = gain(room);
  turbo.connect(whistle);
  turbo.start(when);
  nodes.push(turbo);
  let previous = 0,
    lastLift = -10;
  function update(
    state,
    level,
    azimuth = 0,
    proximity = 1,
    time = ctx.currentTime,
  ) {
    const { rpm, age, throttle, spool, fire } = state;
    const n = rpm / p.limit,
      combustion = bounded(age / 0.32);
    const set = (param, x, t = 0.046) => param.setTargetAtTime(x, time, t);
    set(volume.gain, level * proximity, 0.02);
    set(pan.pan, azimuth * 0.23);
    set(
      exhaust.frequency,
      Math.min(14500, (3900 + 8100 * n + 1550 * throttle) * p.timbre),
    );
    const low = bounded((rpm - p.idle * 0.96) / (p.pitch[1] - p.idle * 0.96));
    const high = bounded((rpm - p.pitch[1]) / (p.pitch[2] - p.pitch[1]));
    const blend = [
      Math.cos((low * Math.PI) / 2),
      Math.sin((low * Math.PI) / 2) * Math.cos((high * Math.PI) / 2),
      Math.sin((high * Math.PI) / 2),
    ];
    const power = combustion * (0.54 + 0.55 * n + 0.38 * throttle);
    layers.forEach(({ s, v }, i) => {
      set(s.playbackRate, bounded(rpm / p.pitch[i], 0.49, 1.88), 0.028);
      set(v.gain, blend[i] * power);
    });
    for (const { motor, amplitude, throat } of pulsers) {
      set(motor.frequency, Math.max(fire / 2, 8), 0.024);
      set(amplitude.gain, combustion * (0.088 + 0.041 * throttle));
      set(throat.frequency, p.resonance + n * 1300);
    }
    set(breath.frequency, 470 * p.timbre + 1950 * n);
    set(induction.gain, combustion * (0.014 + 0.086 * throttle + 0.09 * spool));
    set(turbo.frequency, 1100 + spool * 4150);
    set(whistle.gain, 0.012 * spool);
    if (previous - throttle > 0.27 && n > 0.38 && time - lastLift > 1.28) {
      const take = sample(4, false, 0.36 * n, time);
      take.s.playbackRate.value = 0.7 + n * 0.42;
      waste.gain.setTargetAtTime(0.085 * spool, time, 0.015);
      waste.gain.setTargetAtTime(0.0001, time + 0.069, 0.12);
      lastLift = time;
    }
    previous = throttle;
  }
  return {
    update,
    stop(time = ctx.currentTime) {
      volume.gain.cancelScheduledValues(time);
      volume.gain.setTargetAtTime(0, time, 0.019);
      for (const node of nodes) node.stop(time + 0.13);
      if (ctx.close)
        setTimeout(() => {
          if (ctx.state !== "closed") ctx.close().catch(() => {});
        }, 200);
    },
  };
}
