import * as T from "three";
import { kit, tau, X, Z, front } from "./parts.js";

export const banks = [-1, 1],
  cylinders = [-1, 0, 1];
export const firingOrder = [1, 6, 2, 4, 3, 5];
export const cylinderNumber = (s, j) => (s < 0 ? 2 : 5) - j;
export const ignitionAngle = (s, j) =>
  (firingOrder.indexOf(cylinderNumber(s, j)) * tau) / 3;
export const boreZ = (s, j) => 138 * j + s * 31;
const throwRadius = 40.75,
  rodLength = 154;
export function internals(root, m) {
  const crank = new T.Group(),
    moving = [];
  crank.name = "Crankshaft and flywheel";
  root.add(crank);
  const k = kit(crank, m);
  // Interrupted main shaft. The webs carry the offset pins across each gap.
  for (let i = -1; i <= 1; i++) {
    k.cyl(m.steel, [0, 0, i * 138], 26, 22, Z, 40);
    for (const s of banks) {
      const z = boreZ(s, i),
        phase = -ignitionAngle(s, i) + (s < 0 ? Math.PI : 0);
      const x = Math.cos(phase) * throwRadius,
        y = Math.sin(phase) * throwRadius;
      k.cyl(m.chrome, [x, y, z], 23, 28, Z, 36);
      for (const f of banks) {
        k.plate(
          m.alloy,
          [
            [-72, -19],
            [-56, -48],
            [-30, -53],
            [-16, -42],
            [52, -24],
            [65, -12],
            [65, 12],
            [52, 24],
            [-16, 42],
            [-30, 53],
            [-56, 48],
            [-72, 19],
          ],
          [0, 0, z + f * 20],
          13,
          1.7,
          [0, 0, phase],
        );
        k.cyl(m.steel, [x, y, z + f * 26], 18, 3, Z);
        k.cyl(m.iron, [x, y, z + f * 28], 9, 1.2, Z);
      }
      const piston = new T.Group(),
        rod = new T.Group();
      piston.name = "piston" + cylinderNumber(s, i);
      rod.name = "Connecting rod " + cylinderNumber(s, i);
      piston.userData.travel = [s * 162, 0, 0];
      rod.userData.travel = [s * 68, 0, 0];
      root.add(piston, rod);
      const p = kit(piston, m),
        l = kit(rod, m);
      p.cyl(m.zinc, [0, 0, 0], 50.7, 58, X, 56);
      p.cyl(m.alloy, [-s * 10, 0, 0], 51, 32, X, 56);
      for (const a of [10, 17, 23]) {
        p.cyl(m.iron, [s * a, 0, 0], 51.25, 3.4, X, 56);
        p.cyl(m.chrome, [s * a, 0, 0], 51.6, 1.8, X, 56);
      }
      p.cyl(m.steel, [s * 30, 0, 0], 48, 3, X, 56);
      p.cyl(m.zinc, [s * 32, 0, 0], 38, 3, X, 56);
      for (const f of banks) {
        p.cyl(m.iron, [0, 0, f * 50], 13, 3, Z);
        p.ring(m.chrome, [0, 0, f * 51], 11, 1.2, front);
        p.cyl(m.void, [0, 0, f * 52], 8, 1, Z);
        for (const v of banks)
          p.cyl(m.alloy, [s * 33, f * 20, v * 22], 14, 1.4, X);
      }
      l.cyl(m.bronze, [0, 0, 0], 33, 23, Z, 40);
      l.cyl(m.steel, [0, 0, 0], 26, 24, Z, 40);
      l.plate(
        m.zinc,
        [
          [18, -22],
          [62, -12],
          [130, -10],
          [154, -16],
          [154, 16],
          [130, 10],
          [62, 12],
          [18, 22],
        ],
        [0, 0, 0],
        10,
        2,
      );
      for (const f of banks) {
        l.strut(m.steel, [19, 19 * f, 0], [140, 10 * f, 0], 5);
        l.box(m.zinc, [4, f * 30, 0], [23, 11, 22], 2);
        l.bolt([-7, f * 30, 0], [-1, 0, 0], 6);
        l.box(m.iron, [1, f * 33, 0], [1.3, 6, 22.3]);
      }
      l.cyl(m.bronze, [rodLength, 0, 0], 18, 24, Z);
      p.finish();
      l.finish();
      moving.push({ piston, rod, s, z, phase });
    }
  }
  for (const s of banks) {
    for (const i of [-1, 1])
      k.cyl(m.chrome, [0, 0, 69 * s + i * 138], 25, 28, Z, 40);
    k.cyl(m.steel, [0, 0, s * 253], 24, 92, Z, 40);
    k.cyl(m.alloy, [0, 0, s * 272], 39, 14, Z, 40);
    k.ring(m.brass, [0, 0, s * 280], 32, 3, front);
  }
  // Ring gear, friction face and flywheel fasteners
  k.cyl(m.iron, [0, 0, 289], 150, 21, Z, 96);
  k.cyl(m.alloy, [0, 0, 278], 132, 6, Z, 72);
  for (const r of [56, 87, 126]) k.ring(m.steel, [0, 0, 274], r, 2, front, 56);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      c = Math.cos(a),
      s = Math.sin(a);
    k.cyl(m.iron, [108 * c, 108 * s, 274], 12, 3, Z, 20);
    k.bolt([70 * c, 70 * s, 274], front, 5);
  }
  k.cyl(m.iron, [0, 0, -299], 18, 2, Z, 32);
  k.bolt([0, 0, -301], front, 12, m.steel);
  k.cyl(m.steel, [0, 0, 302], 142, 8, Z, 96);
  k.cyl(m.alloy, [0, 0, 307], 91, 5, Z, 80);
  k.cyl(m.iron, [0, 0, 310], 54, 4, Z, 48);
  k.cyl(m.zinc, [0, 0, 313], 24, 5, Z, 40);
  k.cyl(m.void, [0, 0, 316], 14, 2, Z);
  for (let i = 0; i < 108; i++) {
    const a = (i * tau) / 108,
      c = Math.cos(a),
      s = Math.sin(a);
    k.box(m.zinc, [151 * c, 151 * s, 291], [8, 4, 15], 0, [0, 0, a]);
    if (i % 12 === 0) {
      k.bolt([39 * c, 39 * s, 312], [0, 0, 1], 6);
      k.cyl(m.iron, [73 * c, 73 * s, 310], 12, 1, Z);
      k.cyl(m.iron, [134 * c, 134 * s, 306], 4, 2, Z, 12);
    }
  }
  k.finish();
  return (angle) => {
    crank.rotation.z = angle;
    for (const { piston, rod, s, z, phase } of moving) {
      const x = throwRadius * Math.cos(angle + phase),
        y = throwRadius * Math.sin(angle + phase);
      const reach = s * Math.sqrt(rodLength ** 2 - y ** 2);
      piston.position.set(x + reach, 0, z);
      rod.position.set(x, y, z);
      rod.rotation.z = Math.atan2(-y, reach);
    }
  };
}
