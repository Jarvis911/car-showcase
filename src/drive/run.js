// The player and traffic share the same road coordinates, independent of camera
// angle and world curvature. Substeps avoid skipping collisions on long frames.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const limits = [76, 124, 169, 209, 244, 275, 301];
export const laneWidth = 3.7;
export function newRun() {
  const cars = [];
  // Offset the two cars in each pack and always leave at least three lanes open.
  for (let i = 0; i < 9; i++) {
    const lane = ((i * 2) % 5) - 2,
      second = ((i * 2 + 3 + (i % 2)) % 5) - 2;
    for (const [k, l] of [lane, second].entries())
      cars.push({ x: l * laneWidth, gap: 16 + i * 47 + 13 * k, passed: false });
  }
  return {
    cars,
    speed: 0,
    distance: 0,
    x: 0,
    vx: 0,
    target: 0,
    gear: 1,
    rpm: 900,
    passed: 0,
    near: 0,
    flash: 0,
    crashed: false,
  };
}
export function advance(s, input, elapsed) {
  // A quick tap commits to an adjacent lane. Holding continues past it.
  if (input.tap && s.speed > 2)
    s.target = clamp(Math.round(s.x / laneWidth) + input.tap, -2, 2);
  while (elapsed > 0 && !s.crashed) {
    const dt = Math.min(elapsed, 1 / 90);
    elapsed -= dt;
    const gas = input.gas && !input.brake;
    const acc = input.brake
      ? -14
      : gas
        ? 11 - 7.25 * (s.speed / 296) ** 1.3
        : -1.25 - 0.000026 * s.speed * s.speed;
    s.speed = clamp(s.speed + acc * 3.6 * dt, 0, 296);
    const travel = (s.speed * dt) / 3.6;
    s.distance += travel;
    const steer = Number(input.right) - Number(input.left);
    const maxV = Math.min(8.8, s.speed * 0.14);
    if (steer && steer * (s.x / laneWidth - s.target) > 0.45)
      s.target = Math.round(s.x / laneWidth);
    const center = laneWidth * s.target;
    const aim = steer ? steer * maxV : clamp((center - s.x) * 3.5, -maxV, maxV);
    s.vx += (aim - s.vx) * (1 - Math.exp(-12 * dt));
    s.x = clamp(s.x + s.vx * dt, -8.1, 8.1);
    if (Math.abs(s.x) >= 8.1) s.vx = 0;
    if (s.gear < 7 && s.speed > limits[s.gear - 1]) s.gear++;
    if (s.gear > 1 && s.speed < limits[s.gear - 2] - 9) s.gear--;
    s.rpm = Math.max(gas ? 2900 : 900, (9000 * s.speed) / limits[s.gear - 1]);
    s.flash = Math.max(0, s.flash - dt);

    for (const [i, c] of s.cars.entries()) {
      // Stream cars through a ring. The traffic eases down at low player
      // speed, so a vehicle behind cannot hit a stationary player.
      c.gap -= Math.max(travel * 0.14, travel - dt * 15);
      if (c.gap < -16) {
        c.gap += 423;
        c.passed = false;
        const peer = s.cars[i ^ 1];
        const other = Math.round(peer.x / laneWidth) + 2;
        let next = Math.floor(Math.random() * 4);
        if (next >= other) next++;
        c.x = (next - 2) * laneWidth;
      }
      const dx = Math.abs(c.x - s.x);
      if (Math.abs(c.gap) < 4.28 && dx < 1.83) {
        s.crashed = true;
        break;
      }
      if (!c.passed && c.gap < -4.3) {
        c.passed = true;
        s.passed++;
        if (dx < 2.98) {
          s.near++;
          s.flash = 1;
        }
      }
    }
  }
}
