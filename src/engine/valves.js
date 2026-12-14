import * as T from "three";
import { kit, X, Z, tau } from "./parts.js";
import {
  banks,
  boreZ,
  cylinders,
  cylinderNumber,
  ignitionAngle,
} from "./rotating.js";

// Two overhead cams per bank. The paired lobes share one follower motion.
// Positions are relative to the crank centre, valve lift is in millimetres.
const baseRadius = 16,
  noseRadius = 9.2,
  eccentricity = 14.8;
// The straight flanks join both radii at their common tangent points.
const tangent = Math.acos((baseRadius - noseRadius) / eccentricity);
function arc(cx, r, start, end, n) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = start + ((end - start) * i) / n;
    return [cx + (r - 0.35) * Math.cos(a), (r - 0.35) * Math.sin(a)];
  });
}
const profile = [
  ...arc(0, baseRadius, tangent, tau - tangent, 26),
  ...arc(eccentricity, noseRadius, -tangent, tangent, 14),
];
export function valveTrain(core, m) {
  const journals = kit(core, m),
    shafts = [],
    followers = [];
  for (const s of banks) {
    for (const row of banks) {
      const y = row * 24;
      const shaft = new T.Group();
      core.add(shaft);
      shaft.position.set(s * 362, y, s * 31);
      const cam = kit(shaft, m);
      cam.cyl(m.steel, [0, 0, 0], 10, 459, Z);
      for (const j of cylinders) {
        const z = boreZ(s, j);
        // Overlap is a full crank revolution after compression TDC.
        // The upper intake pair peaks after overlap, the exhaust pair before.
        const phase = Math.PI - ignitionAngle(s, j) / 2 - row * 0.89;
        const lobe = s < 0 ? phase : phase + Math.PI;
        const lift = new T.Group(),
          spring = new T.Group();
        lift.name = (row > 0 ? "intake" : "exhaust") + cylinderNumber(s, j);
        core.add(lift, spring);
        spring.position.set(s * 268, y, z);
        lift.position.set(s * 330, y, z);
        const valves = kit(lift, m),
          coils = kit(spring, m);
        for (const f of banks) {
          const dz = f * 23;
          cam.plate(m.chrome, profile, [0, 0, j * 138 + dz], 16, 0.35, [
            0,
            0,
            lobe,
          ]);
          valves.cyl(m.chrome, [-s * 42, 0, dz], 4.2, 92, X, 12);
          valves.cyl(m.alloy, [-s * 86, 0, dz], 17, 5, X, 24);
          valves.cyl(m.zinc, [s * 7, 0, dz], 12, 18, X);
          valves.cyl(m.steel, [-s * 6, 0, dz], 15, 4, X);
          journals.cyl(m.brass, [s * 261, y, z + dz], 9, 17, X, 18);
          journals.cyl(m.iron, [s * 268, y, z + dz], 15, 5, X, 20);
          const turns = 6,
            steps = turns * 12;
          const helix = Array.from({ length: steps + 1 }, (_, i) => [
            (s * 56 * i) / steps,
            11 * Math.cos((i * tau) / 12),
            dz + 11 * Math.sin((i * tau) / 12),
          ]);
          coils.pipe(m.steel, 2.5, helix, steps, 6);
        }
        coils.finish();
        valves.finish();
        followers.push({ phase, s, lift, spring });
      }
      for (const f of banks) {
        cam.cyl(m.brass, [0, 0, f * 222], 15, 7, Z);
        cam.cyl(m.alloy, [0, 0, f * 231], 17, 11, Z);
        cam.bolt([0, 0, f * 237], [0, 0, f], 8);
      }
      cam.finish();
      shafts.push(shaft);
    }
    for (let i = -1.5; i <= 1.5; i++) {
      const z = i * 138 + s * 31;
      journals.box(m.cast, [s * 355, -27, z], [53, 132, 16], 6);
      journals.box(m.zinc, [s * 351, -86, z], [68, 23, 32], 4);
      for (const row of banks) {
        journals.cyl(m.alloy, [s * 362, row * 24, z], 21, 16, Z);
        journals.cyl(m.brass, [s * 362, row * 24, z], 14, 19, Z);
      }
      journals.box(m.zinc, [s * 377, 0, z], [14, 105, 19], 4);
      for (const y of [-41, 0, 41])
        journals.bolt([s * 384, y, z], [s, 0, 0], 5);
    }
    journals.box(m.cast, [s * 353, -96, s * 31], [57, 26, 450], 7);
    journals.box(m.alloy, [s * 383, -94, s * 31], [6, 14, 441], 2);
  }
  for (const z of [-238, 238]) {
    journals.cyl(m.cast, [0, 0, z], 47, 20, Z, 40);
    journals.cyl(m.iron, [0, 0, z], 36, 26, Z, 40);
    journals.cyl(m.brass, [0, 0, z], 28, 28, Z, 40);
    journals.box(m.cast, [0, -72, z], [109, 92, 25], 6);
    for (const f of banks) {
      journals.strut(m.zinc, [f * 34, -23, z], [f * 91, -114, z], 9);
      journals.bolt(
        [f * 39, -65, z + 15 * Math.sign(z)],
        [0, 0, Math.sign(z)],
        7,
      );
    }
  }
  journals.finish();
  return (angle) => {
    for (const shaft of shafts) shaft.rotation.z = angle / 2;
    for (const { phase, s, lift, spring } of followers) {
      const travel = Math.max(
        0,
        eccentricity * Math.cos(angle / 2 + phase) + noseRadius - baseRadius,
      );
      lift.position.x = s * (330 - travel);
      spring.scale.x = 1 - travel / 56;
    }
  };
}
