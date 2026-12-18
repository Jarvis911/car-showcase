let context, master, osc, filter, rpm, wind, hiss, airGain, rumble;
let enabled = false;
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
export function thunder() {
  if (!enabled) return;
  const t = context.currentTime;
  const noise = context.createBufferSource();
  noise.buffer = wind.buffer;
  const low = context.createBiquadFilter(),
    amp = context.createGain();
  low.frequency.setValueAtTime(630, t);
  low.frequency.exponentialRampToValueAtTime(76, t + 1.57);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(3.1, t + 0.052);
  amp.gain.exponentialRampToValueAtTime(0.84, t + 0.33);
  amp.gain.linearRampToValueAtTime(1.79, t + 0.51);
  amp.gain.exponentialRampToValueAtTime(0.001, t + 2.84);
  noise.connect(low).connect(amp).connect(master);
  rumble = noise;
  noise.start();
  noise.stop(t + 2.97);
}
export function mix(stage, speed, flare, storm = 0, wing = 0) {
  if (!enabled) return;
  const t = context.currentTime;
  const drive = stage === "drive";
  const quiet = stage === "pause" || stage === "home";
  if (quiet && rumble) {
    rumble.stop();
    rumble = null;
  }
  airGain.gain.setTargetAtTime(
    quiet ? 0 : 0.15 + wing * 0.38 + storm * 0.26,
    t,
    0.078,
  );
  osc.frequency.setTargetAtTime(drive ? 61 + speed * 0.41 : 42, t, 0.045);
  filter.frequency.setTargetAtTime(190 + speed * 2, t, 0.08);
  rpm.gain.setTargetAtTime(drive ? 0.12 : flare ? 0.18 : 0.002, t, 0.095);
  hiss.frequency.setTargetAtTime(
    flare ? 3800 : 200 + speed * 3.5 + storm * 970 - wing * 205,
    t,
    0.15,
  );
}
