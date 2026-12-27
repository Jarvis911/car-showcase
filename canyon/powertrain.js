import { motors } from "../src/workshop/motors.js";
import { sin, sat, smooth } from "./track.js";

// Approximate in-game road speeds in m/s at the 9,000 rpm limiter. Use
// hysteresis and a short torque cut so the mixer doesn't hunt between gears.
const redline = [21.6, 34.4, 46.8, 58.7, 69.8, 79.7, 87.9];
const { limit, idle, cyl } = motors.porsche;

export function powertrain() {
  let gear = 0,
    last = -Infinity,
    shifted = -Infinity;
  return function sample({ speed, brake = 0 }, boost, t) {
    const seek = t < last || t - last > 0.55;
    if (seek) {
      gear = 0;
      shifted = -Infinity;
    }
    const previous = gear;
    while (gear < redline.length - 1 && speed > redline[gear] * 0.978) gear++;
    while (gear > 0 && speed < redline[gear - 1] * 0.84) gear--;
    if (!seek && previous !== gear) shifted = t;
    last = t;
    const load = (0.5 + 0.5 * boost) * (1 - sat(brake));
    const rpm = Math.min(
      limit,
      Math.max(idle, (speed * limit) / redline[gear]) +
        (41 * sin(t * 3.4) + 68 * boost) * sat(speed / 14),
    );
    return {
      gear: gear + 1,
      rpm,
      age: t + 1,
      throttle: load * smooth(0.043, 0.109, t - shifted),
      spool: 0,
      fire: (rpm * cyl) / 120,
    };
  };
}
