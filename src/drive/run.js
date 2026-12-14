// Physics uses metres along and across the centre line, independent of the
// camera. Substeps keep near misses and impacts consistent on long frames.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ticksPerSecond = 90;
const limits = [76, 124, 169, 209, 244, 275, 301];
export const laneWidth = 3.7;
export const trafficLoop = 420;
export const cityLength = 2304;
export function district(distance) {
  const z = distance % cityLength;
  return z < 768 ? "Brickell" : z < 1536 ? "Biscayne Bay" : "Downtown";
}

// Two overlapping arcs give a continuous tangent at the end of the loop.
// Subtract the player's position and tangent so the immediate road stays
// straight in car coordinates. This same frame drives the GPU and the radar.
const a = (Math.PI * 4) / cityLength;
const b = (Math.PI * 10) / cityLength;
export function roadFrame(distance) {
  const d = distance % cityLength;
  const u = a * d + 0.5,
    v = b * d - 1.1;
  const x = 26 * Math.sin(u) + 4.7 * Math.sin(v);
  const slope = 26 * a * Math.cos(u) + 4.7 * b * Math.cos(v);
  const offset = (gap) =>
    26 * Math.sin(u + gap * a) + 4.7 * Math.sin(v + gap * b) - x - slope * gap;
  return { u, v, x, slope, offset };
}

// Staggered groups leave two or more escape lanes open at any station.
// Their order shuffles between circuits without discontinuities near the car.
const packs = [
  [0, [10, -1], [24, 1]],
  [47, [9, 0], [15, -2], [20, 2]],
  [94, [0, -1], [12, 1], [18, -2]],
  [142, [0, 2], [10, 0], [18, 1]],
  [186, [0, -2], [14, 0], [20, -1]],
  [235, [1, 1], [10, -1], [18, 2]],
  [278, [0, 2], [10, 0], [16, -2]],
  [326, [1, -2], [8, 1], [16, 0]],
  [371, [1, 1], [13, -1], [21, -2]],
];
export function newRun() {
  const cars = [];
  for (const [start, ...pack] of packs) {
    for (const [delta, lane] of pack) {
      const phase = cars.length * 2.4;
      cars.push({
        x: lane * laneWidth,
        priorX: lane * laneWidth,
        lane,
        gap: start + delta,
        phase,
        drift: 2.5 * Math.sin(phase),
        lap: 0,
        passed: false,
        clearance: Infinity,
      });
    }
  }
  return {
    cars,
    speed: 0,
    distance: 0,
    time: 0,
    tickFraction: 0,
    x: 0,
    vx: 0,
    target: 0,
    gear: 1,
    rpm: 900,
    shift: 0,
    passed: 0,
    near: 0,
    flash: 0,
    bonus: 0,
    score: 0,
    chain: 0,
    remaining: 0,
    reward: 0,
    crashed: false,
  };
}
export function advance(s, input, elapsed) {
  if (s.crashed) return;
  // A tap selects one lane, even if the key was released between frames.
  if (input.tap && s.speed > 2)
    s.target = clamp(Math.round(s.x / laneWidth) + input.tap, -2, 2);
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const gas = input.gas && !input.brake;
  // Carry fractional ticks between frames. A final variable-length step
  // would give the same near miss different results on 60 and 120 Hz panels.
  const ticks = s.tickFraction + elapsed * ticksPerSecond;
  const count = Math.floor(ticks + 1e-8);
  s.tickFraction = Math.max(0, ticks - count);
  const dt = 1 / ticksPerSecond;
  for (let step = 0; step < count && !s.crashed; step++) {
    s.time += dt;
    s.shift = Math.max(0, s.shift - dt);
    const acc = input.brake
      ? -14
      : gas
        ? (9.6 - 6.8 * (s.speed / 296) ** 1.3) * (s.shift > 0.055 ? 0.3 : 1)
        : -1.25 - 0.000026 * s.speed * s.speed;
    s.speed = clamp(s.speed + acc * 3.6 * dt, 0, 296);
    const travel = (s.speed * dt) / 3.6;
    s.distance += travel;
    const maxV = Math.min(9.1, s.speed * 0.14);
    if (steer && steer * (s.x / laneWidth - s.target) > 0.37)
      s.target = clamp(Math.round((s.x + s.vx * 0.082) / laneWidth), -2, 2);
    const center = laneWidth * s.target;
    const aim = steer ? steer * maxV : clamp((center - s.x) * 4.5, -maxV, maxV);
    s.vx += (aim - s.vx) * (1 - Math.exp(-12 * dt));
    s.x = clamp(s.x + s.vx * dt, -8.1, 8.1);
    if (Math.abs(s.x) >= 8.1) s.vx = 0;
    if (s.gear < 7 && s.speed > limits[s.gear - 1]) {
      s.gear++;
      s.shift = 0.115;
    }
    if (s.gear > 1 && s.speed < limits[s.gear - 2] - 9) s.gear--;
    s.rpm = Math.max(gas ? 2900 : 900, (9000 * s.speed) / limits[s.gear - 1]);
    s.flash = Math.max(0, s.flash - dt);
    s.remaining = Math.max(0, s.remaining - dt);
    if (!s.remaining) s.chain = 0;
    // A shared, slowed stream at low speed prevents rear-ending a stationary
    // player. Each driver varies their pace within a bounded following gap.
    const relative = closingDistance(travel, dt);
    for (const c of s.cars) {
      const drift = driverPace(s.distance, c.phase);
      c.gap += drift - c.drift - relative;
      c.drift = drift;
      if (c.gap < -16) {
        c.gap += trafficLoop;
        c.lap++;
        c.passed = false;
        c.clearance = Infinity;
        c.priorX = c.x;
        c.x = (((c.lane + 2 + c.lap * 3) % 5) - 2) * laneWidth;
      }
      if (Math.abs(c.gap) < 4.29) {
        const dx = Math.abs(c.x - s.x);
        c.clearance = Math.min(c.clearance, dx);
        if (dx < 1.84) {
          s.crashed = true;
          break;
        }
      }
      if (!c.passed && c.gap < -4.3) {
        c.passed = true;
        s.passed++;
        s.bonus += 25;
        if (c.clearance < 3.02) {
          s.near++;
          s.chain = Math.min(s.chain + 1, 5);
          s.remaining = 3.5;
          s.reward = Math.round(60 + s.speed * 0.7) * s.chain;
          s.bonus += s.reward;
          s.flash = 1.05;
        }
      }
    }
    s.score = Math.floor(s.distance) + s.bonus;
  }
}

const closingDistance = (travel, dt) =>
  Math.max(travel * 0.16, travel - dt * 15);
const driverPace = (distance, phase) =>
  2.5 * Math.sin(distance * 0.017 + phase);

// Project only the moving scenery and cars up to the display timestamp.
// Scores, gear changes and collision decisions stay on the physics clock.
// Reuse the scratch fleet so high refresh rates don't create more garbage.
export function sampleRun(s, view) {
  if (s.crashed || s.tickFraction < 1e-8) return s;
  const cars = view.cars;
  Object.assign(view, s);
  view.cars = cars;
  const dt = s.tickFraction / ticksPerSecond;
  const travel = (s.speed * dt) / 3.6;
  const relative = closingDistance(travel, dt);
  view.time += dt;
  view.distance += travel;
  view.x = clamp(s.x + s.vx * dt, -8.1, 8.1);
  for (let i = 0; i < s.cars.length; i++) {
    const car = s.cars[i],
      at = cars[i];
    at.x = car.x;
    at.priorX = car.priorX;
    at.gap =
      car.gap + driverPace(view.distance, car.phase) - car.drift - relative;
  }
  return view;
}
