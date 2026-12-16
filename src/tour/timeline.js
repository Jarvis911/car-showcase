import { frameAt, routes, vehicleList } from "./palettes.js";
import { mod, size, tau } from "./kit.js";

export const length = 15;
export const lenses = {
  auto: "Director’s cut",
  chase: "Chase",
  track: "Tracking",
  front: "Front",
  crane: "Crane",
  wheel: "Wheel cam",
  cockpit: "Cockpit",
};
const { sin, cos, min, max } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
const ease = (t) => t * t * (3 - 2 * t);
// Each edit lands on a beat of a 96 BPM track. Stations are in metres,
// measured on the road centreline. Cuts skip the travel between locations.
export const marks = [0, 3.75, 6.25, 8.75, 11.875, 15];
const cuts = {
  miami: [
    [527, 594, "chase", 1],
    [143, 216, "track", -1],
    [235, 297, "front", 1],
    [329, 431, "crane", -1],
    [459, 527, "low", 1],
  ],
  cyberpunk: [
    [0, 84, "chase", 1],
    [195, 269, "front", -1],
    [285, 357, "crane", 1],
    [389, 476, "track", 1],
    [496, 576, "low", -1],
  ],
  china: [
    [0, 71, "chase", -1],
    [99, 168, "track", 1],
    [192, 253, "crane", -1],
    [279, 354, "front", 1],
    [502, 576, "low", -1],
  ],
  japan: [
    [7, 72, "chase", -1],
    [153, 201, "front", 1],
    [231, 293, "track", 1],
    [319, 396, "crane", -1],
    [511, 583, "low", 1],
  ],
};
// Distance and suspension are analytic functions of time. There is no
// dependence on requestAnimationFrame or previous frames during a seek.
export function take(id, car, lens, time) {
  const f = clamp(time / length),
    t = f * tau;
  const board = cuts[id];
  let i = 0;
  while (i < board.length - 1 && time >= marks[i + 1]) i++;
  const [a, b, style, side] = board[i];
  const duration = marks[i + 1] - marks[i],
    p = clamp((time - marks[i]) / duration);
  const cut = lens === "auto";
  const shot = cut ? style : lens;
  const ramp = cos(p * tau);
  let distance = cut
    ? a + (b - a) * (p - (0.109 * sin(p * tau)) / tau)
    : board[0][0] +
      size * (f - (0.108 * sin(t)) / tau - (0.057 * sin(3 * t)) / (tau * 3));
  let pace = cut
    ? ((b - a) / duration) * (1 - 0.109 * ramp)
    : (size / length) * (1 - 0.108 * cos(t) - 0.057 * cos(3 * t));
  // The last take feeds directly into the first one. This cubic changes
  // only the end slope. Distance, speed, steering and camera all meet at 15 s.
  if (cut && i === board.length - 1) {
    const entryVelocity = ((board[0][1] - board[0][0]) / marks[1]) * 0.891;
    const difference = entryVelocity - ((b - a) / duration) * 0.891;
    distance += duration * difference * p * p * (p - 1);
    pace += difference * p * (3 * p - 2);
  }
  const station = mod(distance, size);
  const bend = frameAt(routes[id], station).curvature;
  const speed = pace * 3.6;
  const bias = id === "japan" ? -1.54 : id === "china" ? 0.04 : 0;
  const x = bias + 0.41 * sin(2 * t + 0.36) + 0.14 * cos(t * 4);
  const vx = ((0.82 * cos(2 * t + 0.36) - 0.56 * sin(4 * t)) * tau) / length;
  const yaw = -Math.atan(vx / pace);
  const brake = cut && p > 0.67 && p < 0.854;
  const gear = speed < 84 ? 2 : speed < 122 ? 3 : 4;
  const rpm = Math.round(900 + speed * [0, 0, 78, 56, 41][gear]);
  return {
    car,
    id,
    shot,
    lens,
    time,
    distance: station,
    rollDistance: distance,
    x,
    vx,
    speed,
    yaw,
    brake,
    rpm,
    gear,
    bend,
    shift: 0,
    cars: [],
    progress: cut ? p : f,
    side: cut ? side : 1,
    cutIndex: i,
  };
}

// Compose in camera space for the actual output aspect. The camera always
// stays on the road side of the guardrails. On a narrow screen, dolly back
// for a three-quarter shot rather than cropping the nose or the rear wing.
export function direct(camera, state, aspect) {
  const {
    id,
    car,
    shot,
    lens,
    side: s,
    progress: p,
    distance: d,
    x,
    bend,
    yaw,
  } = state;
  const profile = vehicleList[car];
  const height = profile.height;
  const portrait = clamp((1.31 - aspect) / 0.75);
  const narrow = max(0.5625 / aspect, 1);
  const v = portrait,
    push = p * 0.56 + ease(p) * 0.44;
  const u = lens === "auto" ? push : 0.5 - 0.5 * cos(tau * p);
  const swing = lens === "auto" ? 1 - 2 * push : cos(tau * p);
  const roll = clamp(bend * 3.7, -0.018, 0.018);
  let dx,
    dy,
    dz,
    field,
    framing,
    lean = 0,
    aimX = 0;
  const aim = { miami: 0.185, china: 0.118, japan: 0.43, cyberpunk: 0 }[id];
  // In a wide frame pull enough sky into the establishing shot for
  // the summit, the tower and the observation wheel to clear the top.
  const wide = ease(clamp((aspect - 0.62) / 0.72));
  const vistas = {
    miami: [0.044, 0.047],
    cyberpunk: [0.022, 0.031],
    china: [0.09, 0.089],
    japan: [0.099, 0.114],
  }[id];
  const chaseField = mix(0.343, 0.497, v) + wide * vistas[0];
  const chaseFraming = mix(0.086, 0.165, v) + wide * vistas[1];
  switch (shot) {
    case "wheel": {
      // An outboard rig tracks the flank from just behind the rear axle.
      // Only this detail lens intentionally crops the car.
      const hub = profile.axles[1];
      const side = id === "japan" ? 1 : -1;
      const drift = 0.5 - 0.5 * cos(tau * p);
      const dist = mix(1.56, 2.09, v);
      camera.position.set(
        x + side * (dist + 0.34 * drift),
        0.41 + 0.24 * drift,
        -hub[1] + 1.17 + 0.31 * drift,
      );
      camera.lookAt(
        x + side * 0.75,
        hub[0] + 0.25 + 0.095 * v,
        -hub[1] - 0.36 - 0.43 * drift,
      );
      camera.rotateZ(roll * 0.38);
      camera.fov = (Math.atan(mix(0.338, 0.503, v) * narrow) * 360) / Math.PI;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      return;
    }
    case "cockpit": {
      camera.position.set(
        x - 0.3438 * cos(yaw) - 0.025 * sin(yaw),
        1.032,
        0.3438 * sin(yaw) + 0.025 * cos(yaw),
      );
      camera.rotation.set(
        -mix(0.137, 0.088, v),
        yaw * 0.54 - bend * 7.1,
        roll * 0.54,
        "YXZ",
      );
      camera.fov = mix(69, 84, v);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      return;
    }
    case "track":
      dx = s * mix(3.98, 2.11, u);
      dy = mix(0.69, 1.37, u);
      dz = mix(4.34 + 4.14 * v, 5.16 + 2.13 * v, u);
      field = mix(0.338, 0.526, v);
      framing = mix(0.081, 0.128, v);
      aimX = -dx * 0.042;
      lean = -s * 0.018 * swing;
      break;
    case "front":
      dx = s * mix(2.96, -1.63, u);
      dy = mix(1.27, 0.69, u);
      dz = -mix(6.09 + 2.21 * v, 5.33 + 1.75 * v, u);
      field = mix(0.347, 0.467, v);
      framing = mix(0.073, 0.154, v);
      lean = s * 0.012 * swing;
      // Bias the composition towards the nearer end of the bumper.
      aimX = -dx * mix(0.038, 0.122, v);
      break;
    case "crane": {
      dx = s * mix(0.18, 3.63, u);
      dy = mix(2.12, 5.98, u);
      dz = mix(7.33, 6.41, u) + v * 1.13;
      field = mix(0.395, 0.512, v);
      framing = mix(0.071, 0.129, v);
      lean = -s * 0.025 * sin(Math.PI * u);
      if (lens === "auto" && id === "cyberpunk") {
        const rise = ease(clamp((p - 0.467) * 1.877));
        dx = mix(0.58, -2.93, u);
        dy = mix(1.68, 4.16, rise);
        field = mix(0.462, 0.512, v);
        framing += mix(0.128, 0.062, v) * (1 - rise);
      }
      break;
    }
    case "low":
      dx = s * mix(1.86, 0.146, u);
      dy = mix(0.707, 1.69, u);
      dz = mix(5.07 + 2.14 * v, 6.96 + 0.81 * v, u);
      field = mix(0.35, 0.484, v);
      framing = mix(0.075, 0.158, v);
      {
        const join = ease(clamp((p - 0.38) / 0.62));
        dx = mix(dx, cuts[id][0][3] * 0.22, join);
        dy = mix(dy, 1.53, join);
        dz = mix(dz, 7.12 + 0.62 * v, join);
        field = mix(field, chaseField, join);
        framing = mix(framing, chaseFraming, join);
        aimX = mix(-dx * 0.074 * v, aim, join);
      }
      break;
    default:
      dx = s * (lens === "auto" ? 0.22 - 0.56 * u : 0.91 * sin(tau * p));
      dy = mix(1.53, 1.92, u);
      dz = mix(7.12 + 0.62 * v, 6.78 - 0.07 * v, u);
      field = chaseField;
      framing = chaseFraming;
      // Give the Ferris wheel, the pagoda and Fuji a little headroom.
      aimX = aim * (1 - u) - (lens === "auto" ? 0 : dx * 0.11 * v);
  }
  const edge = routes[id].width - 0.52;
  dx = clamp(x + dx, -edge, edge) - x;
  const y = height * 0.482;
  const r = Math.hypot(dx, dz, dy - y);
  const a = 2 * framing * field * r;
  const tilt = Math.atan2(y - dy, Math.hypot(dx, dz)) + Math.atan(a / r);
  const targetY = dy + Math.tan(tilt) * Math.hypot(dx, dz);
  // Very low-amplitude chassis vibration, too little to fight stabilization.
  camera.position.set(x + dx, dy + 0.0031 * sin((d * tau) / 3), dz);
  camera.lookAt(x + aimX, targetY, 0);
  camera.rotateZ(roll + lean);
  camera.fov = (Math.atan(field * narrow) * 360) / Math.PI;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}
