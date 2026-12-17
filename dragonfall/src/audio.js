let context, master, osc, filter, rpm, wind, hiss;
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
    const gain = context.createGain();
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
export function mix(stage, speed, flare) {
  if (!enabled) return;
  const t = context.currentTime;
  const drive = stage === "drive";
  osc.frequency.setTargetAtTime(drive ? 61 + speed * 0.41 : 42, t, 0.045);
  filter.frequency.setTargetAtTime(190 + speed * 2, t, 0.08);
  rpm.gain.setTargetAtTime(drive ? 0.12 : flare ? 0.18 : 0.002, t, 0.095);
  hiss.frequency.setTargetAtTime(flare ? 3800 : 200 + speed * 3.5, t, 0.15);
}
