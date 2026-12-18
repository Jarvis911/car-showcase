// The dragon spirals around its original path. Steer and climb continue
// to affect the path during a roll. Leave the camera horizon nearly level.
import { ease } from "./route";
import { tau } from "./forge";
export function rollControl() {
  let time = 0,
    duration = 0,
    sign = 0;
  const pose = { x: 0, y: 0, roll: 0, pitch: 0, tuck: 0, rate: 0 };
  function reset() {
    sign = 0;
    time = 0;
    for (const k in pose) pose[k] = 0;
  }
  function begin(side, speed) {
    if (sign !== 0) return false;
    sign = Math.sign(side);
    duration = 1.64 - 0.28 * ease(32, 60, speed);
    time = 0;
    return true;
  }
  function step(dt, altitude, lift, room) {
    if (!sign) return pose;
    time += dt;
    if (time >= duration) {
      reset();
      return pose;
    }
    const u = time / duration;
    // The elbows fold before the rapid part of the roll and open to brake.
    const envelope = ease(0.015, 0.29, u) * (1 - ease(0.69, 1, u));
    const theta = tau * ease(0.077, 0.947, u);
    const low = 1 - ease(8, 24, altitude);
    const radius = (1.99 + 1.59 * low) * (1 - 0.39 * Math.max(0, lift));
    // Ease into an axial roll when the rider is already at a boundary.
    const ceiling = 1 - 0.92 * ease(0.61, 1, lift);
    pose.y = ceiling * (radius * (1 - Math.cos(theta)) + 0.91 * envelope);
    pose.x = -sign * radius * 0.88 * Math.sin(theta) * ease(0, 4.6, room);
    pose.roll = -sign * theta;
    pose.pitch = 0.217 * Math.sin(theta);
    pose.tuck = (0.49 + 0.21 * low) * envelope;
    pose.rate = sign * envelope;
    return pose;
  }
  return { begin, step, reset };
}
