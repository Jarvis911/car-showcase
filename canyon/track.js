// Metres, +Y up. Progress increases toward world -Z.
export const { sin, cos, abs, max, min, PI, hypot, sqrt, exp } = Math;
export const sat = (x) => max(0, min(1, x)),
  mix = (a, b, f) => a + (b - a) * f;
export function smooth(a, b, x) {
  const k = sat((x - a) / (b - a));
  return k * k * (3 - 2 * k);
}
export function random(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function center(s) {
  return (
    18 * sin(s * 0.009) + 32 * sin(0.004 * s - 0.7) + 5 * sin(0.019 * s + 0.8)
  );
}
export function slope(s) {
  return (center(s + 1) - center(s - 1)) * 0.5;
}
export function width(s) {
  return (
    30 +
    8 * sin(s * 0.017) +
    10 * sin(s * 0.0064) +
    16 * cos(s * 0.016 - 0.24) ** 4 +
    12 * smooth(70, 0, abs(s - 1035))
  );
}
export function edge(s) {
  return max(
    10,
    min(
      19.5,
      width(s) * 0.67 - 1.6,
      19.5 - 4.8 * smooth(finish - 110, finish - 13, s),
    ),
  );
}
export const wet = (s) => smooth(950, 989, s) * smooth(1210, 1160, s);
function ramp(s, peak) {
  const t = s - peak;
  if (t <= -42 || t >= 21) return 0;
  return t < 0 ? 3 * ((42 + t) / 42) ** 2 : 3 * smooth(21, 0, t);
}
export function ground(x, s) {
  const dx = x - center(s),
    bank = max(0, abs(dx) - width(s) * 0.59);
  const dune =
    1.75 * sin(s * 0.026) +
    2.05 * cos(s * 0.0144) +
    0.38 * cos(s * 0.078) +
    0.21 * sin(0.18 * x + 0.09 * s) +
    0.15 * cos(0.28 * x - 0.1 * s);
  const grade =
    0.075 * sin(x * 0.53 + s * 0.27) + 0.033 * cos(x * 1.4 - s * 0.71);
  const y =
    mix(dune, -0.21 + 0.035 * sin(x * 0.53 + s * 0.21), wet(s)) + grade * 0.38;
  return (
    y +
    (0.25 + 0.085 * sin(s * 0.066 + x * 0.05)) * bank +
    max(0, bank - 5) * 0.24 +
    (ramp(s, 177) + ramp(s, 1455) + ramp(s, 1910)) * smooth(25, 6, abs(dx))
  );
}
export const duration = 48;
// Analytic paths keep a scrubbed shot and a real-time pass identical.
const burn = (t) =>
  t < 0
    ? 0
    : t < 2
      ? t * t * 0.25
      : t < 6
        ? t - 1
        : t < 8
          ? 5 + (t - 6) * (1 - (t - 6) * 0.25)
          : 6;
export function progress(t) {
  return 46 * t + 23 * burn(t - 33) + 2.75 * sin(t * 0.8);
}
export const finish = progress(duration);
const pass = [8.8, 16.4, 23.5, 30.4, 37.6];
const lanes = [-8.7, 6.6, 3.5, -4.8, 4.7];
export function opponent(t, i) {
  const lead = pass[i] - t,
    d =
      progress(t) +
      lead * (i === 4 ? 1.65 : 1.14) +
      15 * Math.tanh(lead * 0.38);
  const dx =
    lanes[i] + 0.9 * sin(t * 0.86 + i * 2) + 0.55 * cos(t * 0.53 + i * 0.7);
  return { d, x: center(d) + dx };
}
export function driver(t) {
  const d = progress(t),
    offset =
      2.7 * sin(t * 1.29) +
      1.65 * cos(t * 0.55) -
      1.65 * smooth(21, 23, t) * smooth(26, 24, t);
  return {
    d,
    x: center(d) + offset,
    brake: smooth(40.45, 40.62, t) * smooth(41.08, 40.92, t),
  };
}
export const stages = [
  [
    0,
    "How real can it get?",
    "Watch the desert change.",
    "This is the finish. Strip it back.",
  ],
  [
    2.95,
    "Base geometry",
    "Six cars. One empty valley.",
    "Same race. Why does it look like a toy?",
  ],
  [
    6.3,
    "Terrain noise",
    "Sand, gravel and wind-carved ridges",
    "First, break up the sand.",
  ],
  [
    9.1,
    "Normal maps",
    "Cracks catch the sun",
    "Let the cliffs catch the light.",
  ],
  [
    12,
    "GT Silver Metallic",
    "Clear coat over metallic paint",
    "Watch the canyon slide across the paint.",
  ],
  [
    15.1,
    "Contact shading",
    "Weight under every wheel",
    "Darken the gaps under the wheels.",
  ],
  [
    18,
    "Sun shadows",
    "The whole valley gets a direction",
    "Stretch the shadows across the valley.",
  ],
  [20.7, "Translucency", "Sunlight through torn fabric", "Backlight the flag."],
  [
    22.9,
    "Planar reflection",
    "A second canyon in the water",
    "Mirror the cliffs.",
  ],
  [
    25,
    "Caustics",
    "Light bends across the riverbed",
    "Bend light across the riverbed.",
  ],
  [
    27.35,
    "Fresnel light",
    "A hot edge on every curve",
    "Catch the edge of the roof.",
  ],
  [
    30,
    "Dust & haze",
    "The far cliffs fade into the air",
    "Push the cliffs back into the dust.",
  ],
  [33, "Nitro", "One more car to pass", "One more to pass. Hit it."],
  [
    35.4,
    "Bloom",
    "Light spills beyond the flame",
    "Let the exhaust light up the air.",
  ],
  [
    38.6,
    "Filmic color",
    "Keep detail in the highlights",
    "Roll off the highlights, and bring back the color.",
  ],
  [
    42,
    "Same race",
    "From blockout to golden hour",
    "Same race. From blockout to golden hour.",
  ],
  [45.5, "Your turn", "Take the wheel", "Your turn."],
];
export const stageAt = (t) => stages.findLastIndex((row) => t >= row[0]);
export function boostAt(t) {
  return smooth(32.95, 33.35, t) * smooth(40.55, 39.75, t);
}
export function pathSample(at, t) {
  const p = at(t),
    q = at(t + 0.025),
    r = at(t - 0.025);
  const yaw = -Math.atan2(q.x - r.x, q.d - r.d);
  // Find the ballistic envelope of the track behind each axle.
  let y = ground(p.x, p.d),
    pitch = 0;
  for (let j = 1; j <= 20; j++) {
    const dt = j * 0.033,
      a = at(t - dt),
      b = at(t - dt - 0.055);
    const h = ground(a.x, a.d),
      v = (h - ground(b.x, b.d)) / 0.055;
    const f = h + v * dt - 10 * dt * dt;
    if (f > y) {
      y = f;
      pitch = (v - 20 * dt) / max(20, (p.d - a.d) / dt);
    }
  }
  const base = ground(p.x, p.d);
  const tangent =
    (ground(p.x - 1.4 * sin(yaw), p.d + 1.4 * cos(yaw)) -
      ground(p.x + 1.4 * sin(yaw), p.d - 1.4 * cos(yaw))) /
    2.8;
  return {
    ...p,
    y,
    base,
    yaw,
    pitch: mix(tangent, pitch, smooth(0.04, 0.45, y - base)),
    speed: (q.d - r.d) / 0.05,
  };
}
// A wheel follows the length of the driving line, including its bends.
// Cache the integral so seeking in the breakdown gives the same tire phase
// as continuous playback, without accumulating any frame-to-frame drift.
const travelRate = 60;
const odometer = new Float64Array(duration * travelRate + 1);
for (let i = 1; i < odometer.length; i++) {
  const p = driver(i / travelRate),
    q = driver((i - 1) / travelRate);
  odometer[i] = odometer[i - 1] + hypot(p.d - q.d, p.x - q.x);
}
export function replay(t) {
  const pose = pathSample(driver, t);
  const before = driver(t - 0.05),
    after = driver(t + 0.05);
  const segment = hypot(after.d - before.d, after.x - before.x);
  const curvature =
    (2 *
      (Math.atan2(after.x - pose.x, after.d - pose.d) -
        Math.atan2(pose.x - before.x, pose.d - before.d))) /
    segment;
  const sample = max(0, min(t, duration)) * travelRate;
  const index = min(odometer.length - 2, Math.floor(sample));
  pose.travel = mix(odometer[index], odometer[index + 1], sample - index);
  pose.steer = max(-1, min(1, Math.atan(2.454 * curvature) / 0.246));
  return pose;
}
export function trial() {
  let speed = 0,
    x = 0,
    lateral = 0,
    d = 0,
    h = 0,
    vy = 0,
    clock = 0,
    charge = 1,
    boost = 0,
    steer = 0,
    accel = 0,
    braking = false,
    travel = 0,
    shake = 0,
    cool = 0;
  function reset() {
    speed = 39;
    x = center(0);
    lateral = slope(0) * speed;
    d = clock = vy = accel = steer = boost = shake = cool = 0;
    charge = 1;
    braking = false;
    travel = 0;
    h = ground(x, d);
  }
  function step(dt, input, rocks) {
    if (d >= finish) return;
    clock += dt;
    braking = !!input.brake;
    const side = input.side,
      old = speed;
    steer = mix(steer, side, 1 - exp(-dt * 8));
    const fire = input.fire && charge > 0.005 && !input.brake;
    boost = mix(boost, fire ? 1 : 0, 1 - exp(-dt * 7));
    charge = sat(charge + dt * (fire ? -0.31 : input.fire ? 0 : 0.115));
    const off = smooth(11, 20, abs(x - center(d)));
    speed +=
      dt *
      ((input.brake ? -38 : input.gas ? 22 : 14) +
        boost * 24 -
        speed * speed * 0.0059 -
        13 * off -
        3 * wet(d));
    speed = max(0, min(79, speed));
    lateral = mix(
      lateral,
      speed * (0.37 * steer + slope(d + 5)),
      1 - exp(-dt * 5.1),
    );
    travel += hypot(lateral, speed) * dt;
    x += lateral * dt;
    d += speed * dt;
    if (d >= finish) {
      clock -= (d - finish) / max(0.0001, speed);
      d = finish;
    }
    shake = max(0, shake - dt * 2.6);
    cool -= dt;
    const impact = (dx, amount) => {
      const sign = Math.sign(dx) || 1;
      x += amount * sign;
      lateral = sign * 5;
      if (cool < 0) {
        speed *= 0.71;
        shake = 1;
        cool = 0.46;
      }
    };
    const dx = x - center(d),
      limit = edge(d);
    if (abs(dx) > limit) impact(-dx, abs(dx) - limit);
    for (const b of rocks) {
      if (abs(b.d - d) > b.r + 1.6) continue;
      const pen = b.r + 1.02 - abs(x - b.x);
      if (pen > 0 && h - ground(b.x, b.d) < b.r * 1.55) impact(x - b.x, pen);
    }
    for (let i = 0; i < 5; i++) {
      const p = opponent(clock, i);
      if (
        abs(p.d - d) < 4.32 &&
        abs(p.x - x) < 2.56 &&
        h - ground(p.x, p.d) < 1.97
      )
        impact(x - p.x, 2.57 - abs(x - p.x));
    }
    x = max(center(d) - limit, min(center(d) + limit, x));
    const floor = ground(x, d);
    vy -= dt * 20;
    if (h + vy * dt < floor) {
      vy = min(9, (floor - h) / dt);
      h = floor;
    } else h += vy * dt;
    accel = mix(accel, (speed - old) / dt, 1 - exp(-dt * 5));
  }
  reset();
  return {
    step,
    reset,
    read() {
      let yaw =
        -Math.atan2(lateral, max(6, speed)) * 0.68 -
        0.32 * Math.atan(slope(d)) -
        0.075 * steer;
      const base = ground(x, d);
      const pitch = mix(
        (ground(x - 1.45 * sin(yaw), d + 1.45 * cos(yaw)) -
          ground(x + 1.45 * sin(yaw), d - 1.45 * cos(yaw))) /
          2.9,
        vy / max(25, speed),
        smooth(0.03, 0.5, h - base),
      );
      return {
        x,
        d,
        base,
        y: h,
        yaw,
        pitch: pitch + max(-0.077, min(0.056, accel * 0.0019)),
        speed,
        steer,
        charge,
        boost,
        clock,
        shake,
        travel,
        brake: braking ? 1 : 0,
      };
    },
  };
}
