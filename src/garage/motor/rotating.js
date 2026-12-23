import { sparkPlug } from "../../engine/ignition.js";
import {
  build,
  kit,
  pivot,
  sides,
  Z,
  front,
  back,
  annulus,
  radial,
  up,
  radians,
} from "./geometry.js";
import { position } from "./specs.js";

function flywheel(k, m, h) {
  k.cyl(m.iron, [0, 0, -h - 26], 139, 22, Z, 80);
  k.cyl(m.alloy, [0, 0, -h - 34], 118, 14, Z, 72);
  for (const r of [59, 99, 105, 128, 135])
    k.ring(m.steel, [0, 0, -h - 38], r, 2, front, 64);
  k.cyl(m.chrome, [0, 0, -h - 42], 53, 7, Z, 42);
  k.cyl(m.iron, [0, 0, -h - 46], 24, 4, Z, 30);
  radial(120, (c, s, a, i) => {
    k.box(m.zinc, [140 * c, 140 * s, -h - 28], [7, 4, 17], 0, [0, 0, a]);
    if (i % 10 === 0) {
      k.cyl(m.void, [81 * c, 81 * s, -h - 41], 11, 2, Z, 16);
      k.bolt([62 * c, 62 * s, -h - 42], back, 5);
      k.cyl(m.void, [119 * c, 119 * s, -h - 37], 4, 2, Z, 10);
    }
  });
}
function pistonPair(row, m, spec, c) {
  const { z, number } = c,
    r = spec.bore / 2 - 0.24,
    l = spec.rod;
  const piston = build(
    row,
    "Piston " + number,
    m,
    (k) => {
      k.cyl(m.alloy, [0, 0, 0], r - 0.6, 53, undefined, 40);
      k.cyl(m.zinc, [0, 20, 0], r, 19, undefined, 48);
      for (const y of [11, 17, 23]) {
        k.cyl(m.iron, [0, y, 0], r + 0.13, 3, undefined, 48);
        k.cyl(
          y === 11 ? m.bronze : m.chrome,
          [0, y, 0],
          r + 0.2,
          1.36,
          undefined,
          48,
        );
      }
      k.cyl(m.cast, [0, 30, 0], r - 1, 2, undefined, 48);
      k.cyl(m.steel, [0, 31, 0], r * 0.64, 1, undefined, 32);
      for (const s of sides) {
        k.cyl(m.chrome, [0, 0, s * (r - 2)], 12, 5, Z);
        k.cyl(m.iron, [0, 0, s * r], 9, 2, Z);
        k.ring(m.steel, [0, 0, s * (r + 1)], 10, 1, front, 20);
        for (const f of sides)
          k.cyl(m.alloy, [s * 19, 31, f * 17], 12, 1.4, undefined, 18);
      }
    },
    0,
    0,
    z,
  );
  const rod = build(
    row,
    "Connecting rod " + number,
    m,
    (k) => {
      k.plate(
        m.zinc,
        [
          [-21, 4],
          [-12, 34],
          [-9, l - 21],
          [-14, l],
          [14, l],
          [9, l - 21],
          [12, 34],
          [21, 4],
        ],
        [0, 0, 0],
        9,
        1,
      );
      for (const s of sides) {
        k.strut(m.steel, [17 * s, 13, 0], [9 * s, l - 5, 0], 4.5, 8);
        k.box(m.zinc, [s * 23, -1, 0], [10, 29, 18], 2);
        k.bolt([s * 23, -15, 0], [0, -1, 0], 5);
      }
      k.cyl(m.steel, [0, 0, 0], 28, 19, Z, 32);
      k.cyl(m.bronze, [0, 0, 0], 22, 20, Z, 30);
      k.cyl(m.iron, [0, 0, 0], 18, 21, Z, 28);
      k.cyl(m.bronze, [0, l, 0], 14, 17, Z);
    },
    0,
    0,
    z,
  );
  return (a) => {
    const p = position(spec, c, a);
    piston.position.y = p.height;
    rod.position.set(p.x, p.y, z);
    rod.rotation.z = p.swing;
  };
}
const base = 13,
  nose = 7,
  offset = 16,
  limit = Math.acos((base - nose) / offset);
function arc(cx, r, a, b, n) {
  return Array.from({ length: n + 1 }, (_, j) => [
    cx + (r - 0.35) * Math.cos(a + ((b - a) * j) / n),
    (r - 0.35) * Math.sin(a + ((b - a) * j) / n),
  ]);
}
const lobe = [
  ...arc(0, base, limit, 2 * Math.PI - limit, 21),
  ...arc(offset, nose, -limit, limit, 12),
];
function head(row, m, spec, cylinders, s) {
  const still = kit(row, m),
    moves = [];

  for (const side of sides) {
    const intake = side === -(s || 1),
      x = side * 24;
    const shaft = pivot(row, intake ? "Intake cam" : "Exhaust cam", x, 307, 0);
    const k = kit(shaft, m);
    k.cyl(m.steel, [0, 0, 0], 10, spec.length + 42, Z, 18);
    const hub = spec.half + 22;
    k.cyl(m.alloy, [0, 0, hub], 22.5, 19, Z, 40);
    k.ring(m.chrome, [0, 0, hub + 10], 20, 1.2, front);
    radial(6, (c, d) =>
      k.cyl(m.iron, [14 * c, 14 * d, hub + 10], 4, 1.8, Z, 10),
    );
    k.bolt([0, 0, hub + 10], front, 7);
    moves.push((a) => (shaft.rotation.z = -a / 2));
    for (const c of cylinders) {
      const maxLift = c.tdc + Math.PI * 2 + (intake ? 107 : -110) * radians;
      const phase = maxLift / 2 - Math.PI / 2;
      const lift = pivot(
        row,
        (intake ? "Intake " : "Exhaust ") + c.number,
        x,
        277,
        c.z,
      );
      const springs = pivot(row, "Return springs", x, 245, c.z);
      const valves = kit(lift, m),
        coil = kit(springs, m);
      for (const f of sides) {
        const z = f * 17;
        k.plate(m.chrome, lobe, [0, 0, c.z + z], 12, 0.35, [0, 0, phase]);
        valves.cyl(m.chrome, [0, -26, z], 3.7, 59, undefined, 10);
        valves.cyl(m.steel, [0, -52, z], 14.5, 3.5, undefined, 22);
        valves.cyl(m.steel, [0, 9, z], 11, 16, undefined, 18);
        valves.cyl(m.zinc, [0, 0, z], 12, 4, undefined, 16);
        const helix = Array.from({ length: 61 }, (_, j) => [
          8 * Math.cos((j * Math.PI) / 5),
          (32 * j) / 60,
          z + 8 * Math.sin((j * Math.PI) / 5),
        ]);
        coil.pipe(m.steel, 1.48, helix, 60, 5);
        still.cyl(m.brass, [x, 239, c.z + z], 7, 16, undefined, 10);
        still.cyl(m.iron, [x, 245, c.z + z], 11.5, 3, undefined, 16);
      }
      valves.finish();
      coil.finish();
      moves.push((a) => {
        const travel = Math.max(
          0,
          offset * Math.cos((a - maxLift) / 2) + nose - base,
        );
        lift.position.y = 277 - travel;
        springs.scale.y = 1 - travel / 32;
      });
    }
    k.finish();
  }
  for (let i = 0; i <= spec.n; i++) {
    const z = (i - spec.n / 2) * spec.gap;
    still.box(m.cast, [0, 290, z], [86, 12, 14], 3);
    for (const s of sides) {
      still.cyl(m.bronze, [24 * s, 307, z], 15, 13, Z, 20);
      still.box(m.alloy, [25 * s, 316, z], [50, 12, 14], 3);
      still.bolt([45 * s, 322, z], up, 4);
    }
  }
  still.finish();
  return (a) => moves.forEach((fn) => fn(a));
}
export function internals(root, m, spec) {
  const moves = [];
  const shaft = build(root, "Crankshaft", m, (k) => {
    for (let i = 0; i <= spec.n; i++)
      k.cyl(m.steel, [0, 0, i * spec.gap - spec.half], 25, 32, Z, 28);
    for (const { z, phase } of spec.pins) {
      const r = spec.stroke / 2,
        x = Math.sin(phase),
        y = Math.cos(phase);
      k.cyl(m.chrome, [r * x, r * y, z], 19, 63, Z, 24);
      for (const s of sides) {
        k.plate(
          m.alloy,
          [
            [-32, -55],
            [-43, -31],
            [-31, -11],
            [-22, 47],
            [-13, 58],
            [13, 58],
            [22, 47],
            [31, -11],
            [43, -31],
            [32, -55],
          ],
          [0, 0, z + s * 32],
          14,
          1,
          [0, 0, -phase],
        );
        k.cyl(m.steel, [-x * 34, -y * 34, z + s * 40], 15, 3, Z, 18);
        k.cyl(m.iron, [-x * 34, -y * 34, z + s * 42], 8, 2, Z, 14);
      }
    }
    k.cyl(m.steel, [0, 0, spec.half + 19], 18, 48, Z);
    flywheel(k, m, spec.half);
  });
  for (const s of spec.banks) {
    const row = pivot(root, "Bank " + s, 0, 0, 0, -s * spec.tilt);
    const cylinders = spec.cylinders.filter((c) => c.bank === s);
    for (const c of cylinders) moves.push(pistonPair(row, m, spec, c));
    build(row, "Spark plugs", m, (k) => {
      for (const c of cylinders) sparkPlug(k, m, 220, c.z);
    });
    moves.push(head(pivot(row, "Valve gear"), m, spec, cylinders, s));
  }
  return (a) => {
    shaft.rotation.z = -a;
    moves.forEach((fn) => fn(a));
  };
}
