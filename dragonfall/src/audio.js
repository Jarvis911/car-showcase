let context, master, osc, filter, rpm, wind, hiss, airGain, rumble;
let enabled = false;
let splash, wash, thump, throat, breathing;
function layer(frequency, q) {
  const source = context.createBufferSource(),
    band = context.createBiquadFilter(),
    gain = context.createGain();
  source.buffer = wind.buffer;
  source.loop = true;
  band.type = "bandpass";
  band.frequency.value = frequency;
  band.Q.value = q;
  gain.gain.value = 0;
  source.connect(band).connect(gain).connect(master);
  source.start(0, frequency / 1300);
  return { band, gain: gain.gain };
}
export function sound(active) {
  enabled = active;
  if (!context && active) {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    osc = context.createOscillator();
    filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 450;
    rpm = context.createGain();
    rpm.gain.value = 0;
    osc.type = "sawtooth";
    osc.connect(filter).connect(rpm).connect(master);
    osc.start();
    const data = context.createBuffer(
      1,
      context.sampleRate * 3,
      context.sampleRate,
    );
    const d = data.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = 2 * Math.random() - 1;
    wind = context.createBufferSource();
    wind.buffer = data;
    wind.loop = true;
    hiss = context.createBiquadFilter();
    hiss.frequency.value = 430;
    const gain = (airGain = context.createGain());
    gain.gain.value = 0.19;
    wind.connect(hiss).connect(gain).connect(master);
    wind.start();
    splash = layer(2450, 0.68);
    wash = layer(390, 0.71);
    thump = layer(76, 1.6);
    throat = layer(124, 3.1);
    breathing = layer(780, 1.5);
  }
  if (context) {
    if (enabled) context.resume();
    master.gain.setTargetAtTime(enabled ? 0.72 : 0, context.currentTime, 0.08);
  }
}
export function hit(start = 115, end = 40, vol = 0.28, len = 0.53) {
  if (!enabled) return;
  let o = context.createOscillator(),
    g = context.createGain(),
    t = context.currentTime;
  o.type = "triangle";
  o.frequency.setValueAtTime(start, t);
  o.frequency.exponentialRampToValueAtTime(end, t + len);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(master);
  o.start();
  o.stop(t + len + 0.03);
}
export function thunder(side = 0) {
  if (!enabled) return;
  const t = context.currentTime;
  const noise = context.createBufferSource();
  noise.buffer = wind.buffer;
  const low = context.createBiquadFilter(),
    amp = context.createGain();
  // Near strikes crack on the leading side before the low echo fills the gorge.
  if (side) {
    const pan = context.createStereoPanner();
    pan.pan.setValueAtTime(side * 0.74, t);
    pan.pan.linearRampToValueAtTime(-side * 0.23, t + 0.21);
    pan.pan.linearRampToValueAtTime(0, t + 0.63);
    amp.connect(pan).connect(master);
  } else amp.connect(master);
  low.frequency.setValueAtTime(side ? 4800 : 630, t);
  if (side) low.frequency.exponentialRampToValueAtTime(620, t + 0.095);
  low.frequency.exponentialRampToValueAtTime(76, t + 1.57);
  amp.gain.setValueAtTime(0, t);
  if (side) amp.gain.linearRampToValueAtTime(0.87, t + 0.004);
  amp.gain.linearRampToValueAtTime(3.1, t + (side ? 0.115 : 0.052));
  amp.gain.exponentialRampToValueAtTime(0.84, t + 0.33);
  amp.gain.linearRampToValueAtTime(1.79, t + 0.51);
  amp.gain.exponentialRampToValueAtTime(0.001, t + 2.84);
  noise.connect(low).connect(amp);
  rumble = noise;
  noise.start();
  noise.stop(t + 2.97);
}
export function mix(stage, speed, flare, storm = 0, wing = 0, water = 0) {
  if (!enabled) return;
  const t = context.currentTime;
  const drive = stage === "drive";
  const quiet = stage === "pause" || stage === "home";
  if (quiet && rumble) {
    rumble.stop();
    rumble = null;
  }
  const breath = !drive && !quiet && flare;
  splash.gain.setTargetAtTime(
    quiet ? 0 : 0.34 * water,
    t,
    water ? 0.046 : 0.17,
  );
  splash.band.frequency.setTargetAtTime(
    1390 + speed * 4.7 + 216 * Math.sin(t * 8.2),
    t,
    0.052,
  );
  const beat = quiet ? 0 : wing * wing;
  wash.gain.setTargetAtTime(0.55 * beat, t, 0.108);
  wash.band.frequency.setTargetAtTime(686 - 432 * wing, t, 0.08);
  thump.gain.setTargetAtTime(1.25 * beat, t, 0.047);
  throat.gain.setTargetAtTime(breath ? 1.21 : 0, t, 0.063);
  throat.band.frequency.setTargetAtTime(
    115 + 17 * Math.sin(t * 13) + 9 * Math.sin(t * 33),
    t,
    0.037,
  );
  breathing.gain.setTargetAtTime(breath ? 0.45 : 0, t, 0.087);
  airGain.gain.setTargetAtTime(
    quiet ? 0 : 0.12 + wing * 0.21 + storm * 0.26,
    t,
    0.078,
  );
  osc.frequency.setTargetAtTime(drive ? 61 + speed * 0.41 : 42, t, 0.045);
  filter.frequency.setTargetAtTime(190 + speed * 2, t, 0.08);
  rpm.gain.setTargetAtTime(drive ? 0.12 : breath ? 0.07 : 0, t, 0.095);
  hiss.frequency.setTargetAtTime(
    flare ? 3200 : 231 + speed * 3.5 + storm * 970 - wing * 152,
    t,
    0.15,
  );
}
