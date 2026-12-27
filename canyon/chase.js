import { cos, sin, ground, slope, sat, max, mix } from "./track.js";

// Frame from the rear axle. A point closer to the wing than the car's
// center keeps the back end in view on a narrow phone, even under steer.
export function chase(lens, p, t, boost, turn) {
  const portrait = sat((1.38 - lens.aspect) / 0.91);
  const heading = -Math.atan(slope(p.d + 12));
  const lag = Math.atan(slope(p.d - 24)) - Math.atan(slope(p.d + 14));
  const yaw = heading * 0.83 + p.yaw * 0.17 + lag * 0.62;
  const dist =
    mix(6.32, 7.36, portrait) + max(0, 0.53 - lens.aspect) * 6.3 + boost * 0.45;
  const x = p.x + sin(yaw) * (dist - 1.24) + sin(p.yaw) * 1.24;
  const z = -p.d + cos(yaw) * (dist - 1.24) + cos(p.yaw) * 1.24;
  const lift = max(0, p.y - p.base);
  const chaseY = 0.5 * ground(x, -z) + 0.5 * p.base;
  const h = max(chaseY + mix(1.56, 2.16, portrait) + lift * 0.54, p.y + 1.36);
  const dip = sat(lift * 0.29);
  const shake = (p.shake ?? 0) * 0.15 + 0.011 + 0.018 * boost;
  lens.position.set(
    x + sin(t * 47.3) * shake,
    h + sin(t * 11.6) * 0.016 + cos(t * 30) * shake,
    z,
  );
  lens.fov = mix(45.5, 59, portrait) + boost * 4;
  lens.rotation.set(
    -0.115 + 0.001 * portrait + 0.04 * p.pitch - 0.035 * dip,
    yaw,
    0.016 * turn + shake * 0.017 * cos(t * 19),
    "YXZ",
  );
  lens.updateProjectionMatrix();
}
