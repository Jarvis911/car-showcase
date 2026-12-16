// Two interleaved pulse trains model the four-stroke firing rate. They
// represent banks for the flat-six and V12s, and paired exhaust groups
// for the straight-six. The profiles are synthesized artistic impressions.
const profiles = {
  porsche: {
    cylinders: 6,
    cutoff: 2370,
    intake: 1170,
    resonance: 283,
    bass: 0.24,
    spread: 0.31,
  },
  centenario: {
    cylinders: 12,
    cutoff: 3250,
    intake: 1450,
    resonance: 395,
    bass: 0.3,
    spread: 0.36,
  },
  laferrari: {
    cylinders: 12,
    cutoff: 3950,
    intake: 1980,
    resonance: 532,
    bass: 0.19,
    spread: 0.28,
  },
  supra: {
    cylinders: 6,
    cutoff: 1790,
    intake: 960,
    resonance: 212,
    bass: 0.35,
    spread: 0.16,
  },
};
export function motor(ctx = new AudioContext()) {
  const master = ctx.createGain(),
    limit = ctx.createDynamicsCompressor();
  master.gain.value = 0;
  limit.threshold.value = -9;
  limit.ratio.value = 6;
  limit.attack.value = 0.004;
  limit.release.value = 0.14;
  master.connect(limit).connect(ctx.destination);
  const volume = (level, output) => {
    const g = ctx.createGain();
    g.gain.value = level;
    g.connect(output);
    return g;
  };
  function filter(type, hz, q, output) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    f.connect(output);
    return f;
  }
  const engine = volume(0.48, master);
  const exhaust = filter("lowpass", 780, 0.84, engine);
  const cabin = filter("peaking", 283, 1.18, exhaust);
  cabin.gain.value = 3;
  const air = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate);
  const samples = air.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function hiss(output) {
    const node = ctx.createBufferSource();
    node.buffer = air;
    node.loop = true;
    node.connect(output);
    node.start(0, Math.random() * 1.8);
  }
  const stereo = (pan, output) => {
    const stage = ctx.createStereoPanner();
    stage.pan.value = pan;
    stage.connect(output);
    return stage;
  };
  const banks = [-1, 1].map((s, i) => {
    const osc = ctx.createOscillator();
    const cos = new Float32Array(30),
      sin = new Float32Array(30);
    for (let k = 1; k < cos.length; k++) {
      const a =
        ((k === 2 ? 0.95 : 0.78) * Math.exp(-k * 0.14)) / (1 + 0.08 * k);
      const phase = k * (i * Math.PI + 0.11 * s) + 0.12 * Math.sin(k * 1.55);
      cos[k] = a * Math.cos(phase);
      sin[k] = a * Math.sin(phase);
    }
    osc.setPeriodicWave(ctx.createPeriodicWave(cos, sin));
    const pan = stereo(0.31 * s, cabin);
    osc.connect(pan);
    osc.start();
    return { osc, pan, side: s };
  });
  const low = ctx.createOscillator();
  const bass = volume(0.24, exhaust);
  low.connect(bass);
  low.start();
  const breathing = volume(0.3, master);
  const intake = filter("bandpass", 320, 0.88, breathing);
  hiss(intake);
  // The Supra's turbo rises under load and trails the engine speed
  // briefly on an upshift or when lifting off the throttle.
  const turbo = ctx.createOscillator(),
    spool = volume(0, master);
  turbo.connect(spool);
  turbo.start();
  const wind = volume(0, master);
  hiss(filter("lowpass", 1100, 0.44, wind));
  const rumble = volume(0, master);
  hiss(filter("bandpass", 112, 0.63, rumble));
  const passing = [-1, 1].map((side) => {
    const level = volume(0, stereo(side * 0.85, master));
    const air = filter("bandpass", 435, 0.64, level);
    hiss(air);
    return { air, level, side };
  });
  let lastGear = 1,
    wasPlaying = false,
    shutdown;
  function shift(t) {
    const pulse = ctx.createBufferSource();
    pulse.buffer = air;
    const envelope = volume(0.55, master);
    envelope.gain.setValueAtTime(0.47, t);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + 0.134);
    pulse.connect(filter("lowpass", 680, 1.36, envelope));
    pulse.start(t, 0, 0.142);
  }
  function update(state, gas, playing, cockpit = false, car = "porsche") {
    const { speed, rpm, cars, x, gear } = state;
    const t = ctx.currentTime;
    if (!playing) {
      if (wasPlaying) {
        master.gain.setTargetAtTime(0, t, 0.026);
        shutdown = setTimeout(() => ctx.suspend().catch(() => {}), 180);
      }
      wasPlaying = false;
      return;
    }
    const throttle = gas && state.shift < 0.06;
    const rev = rpm / 9000,
      pace = speed / 296;
    const idle = rpm === 900 ? 1 + 0.014 * Math.sin(17 * t) : 1;
    const set = (param, value, ramp = 0.045) =>
      param.setTargetAtTime(value, t, ramp);
    set(master.gain, cockpit ? 0.39 : 0.46);
    if (wasPlaying && gear > lastGear) shift(t);
    wasPlaying = true;
    lastGear = gear;
    const profile = profiles[car];
    for (const { osc, pan, side } of banks) {
      set(osc.frequency, ((rpm * profile.cylinders) / 240) * idle, 0.031);
      set(pan.pan, side * profile.spread);
    }
    set(cabin.frequency, profile.resonance);
    set(low.frequency, rpm / 60, 0.036);
    set(bass.gain, profile.bass);
    set(
      exhaust.frequency,
      360 + rev * (throttle ? profile.cutoff : profile.cutoff * 0.45),
    );
    set(engine.gain, throttle ? 0.66 + 0.14 * rev : 0.31, 0.028);
    set(intake.frequency, 250 + rev * profile.intake);
    set(turbo.frequency, 600 + rev * 1770, throttle ? 0.28 : 0.49);
    set(spool.gain, car === "supra" && throttle ? 0.034 * rev ** 2 : 0, 0.17);
    set(breathing.gain, (throttle ? 0.55 : 0.16) * (0.51 + rev * 0.57));
    set(wind.gain, pace ** 1.34 * (cockpit ? 0.41 : 0.81), 0.16);
    set(rumble.gain, Math.sqrt(pace) * 0.48);
    for (const { air, level, side } of passing) {
      let strength = 0,
        offset = 0;
      for (const car of cars) {
        const dx = (car.x - x) * side;
        if (dx < 0 || Math.abs(car.gap) > 22) continue;
        const amp = 1 / (1 + (dx - 2) ** 2 * 0.17 + car.gap ** 2 * 0.031);
        if (amp > strength) {
          strength = amp;
          offset = car.gap;
        }
      }
      set(
        level.gain,
        Math.min(1.4, pace * 2) * strength * (cockpit ? 0.67 : 1.1),
        0.042,
      );
      set(air.frequency, 540 + pace * 539 + 307 * Math.tanh(offset * 0.21));
    }
  }
  return {
    resume() {
      clearTimeout(shutdown);
      ctx.resume().catch(() => {});
    },
    update,
  };
}
