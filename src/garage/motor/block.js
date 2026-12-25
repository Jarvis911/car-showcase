import { lead } from "../../engine/foundry.js";
import {
  kit,
  build,
  sides,
  Z,
  X,
  up,
  front,
  back,
  radial,
  plug,
  hose,
  nipple,
} from "./geometry.js";
import {
  cylinderDeck,
  gasket,
  castDetails,
  gallery,
} from "../../engine/castings.js";
import { accessoryDrive } from "../../engine/drive.js";

export function block(root, m, spec) {
  const { half: h, length: L, inline, p1, ferrari, tilt } = spec;
  const k = kit(root, m);
  k.plate(
    m.alloy,
    [
      [-115, 81],
      [115, 81],
      [122, 12],
      [109, -73],
      [77, -94],
      [-77, -94],
      [-109, -73],
      [-122, 12],
    ],
    [0, 0, 0],
    L + 4,
    5,
  );
  castDetails(k, m, spec);
  const sump = kit(
    build(root, "Oil pan", m, () => {}),
    m,
  );
  // Two-piece sump, flange and drain.
  sump.box(m.iron, [0, -87, 0], [216, 9, L + 6], 4);
  sump.box(m.cast, [0, -95, 0], [214, 9, L], 4);
  sump.box(m.alloy, [0, -114, 12], [180, 38, L - 48], 12);
  sump.box(m.iron, [0, -130, -h * 0.38], [165, 37, L * 0.5], 10);
  for (let j = -5; j <= 5; j++) {
    sump.box(m.cast, [j * 14, -131, h * 0.46], [5, 9, h * 0.85], 2);
    sump.box(m.alloy, [j * 14, -148, -h * 0.38], [6, 11, L * 0.44], 2);
  }
  sump.bolt([48, -149, -h * 0.71], [0, -1, 0], 10);
  sump.finish();
  for (const s of sides) {
    for (let j = -5; j <= 5; j++) {
      k.bolt([s * 99, -99, j * h * 0.175], [0, -1, 0], 5);
      k.box(m.cast, [s * 113, -8, j * h * 0.18], [16, 132, 9], 2, [
        0,
        0,
        -s * 0.087,
      ]);
    }
    for (const f of sides) {
      k.cyl(m.cast, [s * 103, -28, f * (h - 82)], 22, 97, [0, 0, Math.PI / 2]);
      k.bolt([s * 152, -28, f * (h - 82)], [s, 0, 0], 12);
    }
  }
  for (const s of spec.banks) {
    const dir = s || 1;
    build(
      root,
      "Cylinder liners",
      m,
      (t) => cylinderDeck(t, m, spec, s),
      0,
      0,
      0,
      -s * tilt,
    );
    gasket(
      root,
      m,
      spec.cylinders.filter((c) => c.bank === s).map((c) => c.z),
      spec.bore,
      217,
      spec.length + 20,
      -s * tilt,
      s === -1 ? "L" : s ? "R" : "",
    );
    build(
      root,
      "Cylinder head",
      m,
      (t) => {
        gallery(t, m, spec, s);

        for (const y of [221, 233, 286, 300, 317])
          t.box(
            y === 217 || y === 317 ? m.iron : m.zinc,
            [0, y, 0],
            [182, 5, L + 8],
            2,
          );
        t.box(m.cast, [0, 267, 0], [176, 95, L + 2], 6);
        for (let j = 0; j <= spec.n; j++) {
          const z = j * spec.gap - h;
          for (const a of sides) {
            t.box(m.alloy, [a * 74, 133, z], [12, 151, 8], 2);
            t.cyl(m.zinc, [a * 78, 248, z], 13, 82, undefined, 14);
            t.bolt([a * 78, 290, z], up, 6);
            t.strut(
              m.alloy,
              [a * 75, 65, z],
              [a * 77, 171, z - Math.sign(z || 1) * 42],
              5,
              7,
            );
          }
        }
        for (const f of sides) {
          const axis = [0, 0, f],
            z = f * h;
          t.plate(
            m.alloy,
            [
              [-75, 30],
              [-83, 224],
              [-89, 247],
              [-76, 303],
              [-49, 330],
              [49, 330],
              [76, 303],
              [89, 247],
              [83, 224],
              [75, 30],
            ],
            [0, 0, z + f * 7],
            12,
            3,
          );
          for (const a of sides) {
            for (const y of [67, 138, 201, 261]) {
              t.cyl(m.cast, [a * 64, y, z + f * 13], 12, 9, Z, 16);
              t.bolt([a * 64, y, z + f * 18], axis, 6);
              t.strut(
                m.cast,
                [a * 64, y, z + f * 14],
                [0, y + 34, z + f * 14],
                4,
                8,
              );
              t.strut(
                m.cast,
                [a * 64, y, z + f * 14],
                [a * 64, y + 44, z + f * 14],
                4,
                8,
              );
            }
            t.cyl(m.alloy, [a * 24, 307, z + f * 19], 24, 23, Z, 36);
            t.cyl(m.steel, [a * 24, 307, z + f * 32], 21, 5, Z, 36);
            t.cyl(m.iron, [a * 24, 307, z + f * 35], 17, 3, Z, 30);
            t.bolt([a * 24, 307, z + f * 37], axis, 7);
          }
          t.cyl(m.cast, [0, 165, z + f * 15], 31, 24, Z, 32);
          t.cyl(m.iron, [0, 165, z + f * 28], 24, 4, Z, 28);
          t.bolt([0, 165, z + f * 31], axis, 13);
        }
      },
      0,
      0,
      0,
      -s * tilt,
    );
    const rail = dir * 89;
    build(
      root,
      "Injection and ignition harness",
      m,
      (t) => {
        t.cyl(m.alloy, [rail, 319, 0], 11, L - 9, Z, 16);
        for (const a of sides)
          nipple(t, m, [rail, 319, a * (h - 11)], 10, [0, 0, a]);
        for (const { z } of spec.cylinders.filter((c) => c.bank === s)) {
          t.cyl(m.brass, [rail, 299, z], 8, 36, undefined, 12);
          t.cyl(m.iron, [rail, 287, z], 11, 10, undefined, 12);
          t.cyl(m.chrome, [rail, 309, z], 10, 6);
          t.box(m.black, [rail + dir * 7, 297, z], [16, 19, 16], 3);
          for (const f of [-1, 1]) {
            t.cyl(m.teal, [rail + dir * 15, 297, z + 3 * f], 2.78, 6, X, 10);
            t.box(
              m.polymer,
              [rail + dir * 9, 297 + f * 6, z],
              [15, 2, 17],
              0.6,
            );
          }
          t.box(m.red, [rail + dir * 8, 307, z], [10, 2, 9], 0.6);
          for (const a of sides)
            t.pipe(
              a < 0 ? m.teal : m.rubber,
              1.8,
              [
                [rail + dir * 12, 297, z + a * 3],
                [dir * 118, 307, z + a * 4],
                [dir * 119, 324, z - 11 + a * 2],
                [dir * 105, 340, z - 18],
              ],
              10,
              7,
            );
        }
        hose(
          t,
          m,
          m.rubber,
          8,
          [
            [dir * 101, 320, h - 4],
            [dir * 105, 340, h - 31],
            [dir * 105, 340, 0],
            [dir * 105, 340, -h + 20],
            [dir * 91, 324, -h - 2],
          ],
          { ribs: 52, clamps: [0.08, 0.32, 0.59, 0.88] },
        );
        hose(t, m, m.steel, 5, [
          [rail, 319, h],
          [dir * 98, 311, h + 15],
          [dir * 122, 288, h - 2],
          [dir * 114, 207, h - 38],
          [dir * 69, 144, h - 54],
        ]);
      },
      0,
      0,
      0,
      -s * tilt,
    );
  }
  const z = -h + 54;
  for (let i = 0; i < 10; i++)
    k.box(i % 2 ? m.cast : m.iron, [-142 + i * 4, 37, z], [4, 87, 106], 1);
  k.cyl(m.black, [-167, 37, z], 39, 74, [0, 0, Math.PI / 2], 42);
  k.cyl(m.iron, [-205, 37, z], 35, 7, [0, 0, Math.PI / 2], 16);
  k.bolt([-210, 37, z], [-1, 0, 0], 11);
  k.finish();
}
export function covers(root, m, spec) {
  const { length: L, half: h, inline, tilt, ferrari, p1 } = spec;
  for (const s of spec.banks) {
    const dir = s || 1;
    build(
      root,
      "Cam and coil covers",
      m,
      (k) => {
        const color = ferrari ? m.red : inline ? m.alloy : m.black;
        k.box(color, [0, 331, 0], [176, 26, L + 4], 11);
        for (const a of sides) {
          k.box(color, [a * 48, 353, 0], [71, 43, L - 4], 16);
          for (const z of [-h + 58, h - 66])
            k.box(color, [a * 47, 352, z], [74, 48, 12], 6);
          for (let j = 0; j < 3; j++)
            k.box(
              inline ? m.steel : ferrari ? m.zinc : m.polymer,
              [a * (39 + 8 * j), 374, 0],
              [3, 4, L - 72],
              1.4,
            );
          for (let j = 0; j <= spec.n; j++) {
            const z = ((j - spec.n / 2) * (L - 28)) / spec.n;
            k.cyl(m.iron, [a * 80, 345, z], 9, 12, undefined, 14);
            k.bolt([a * 80, 351, z], up, 5);
          }
        }
        for (const { z } of spec.cylinders.filter((c) => c.bank === s)) {
          k.cyl(m.iron, [0, 345, z], 14, 21);
          k.box(m.black, [0, 357, z], [30, 18, 41], 5);
          k.bolt([0, 367, z + 13], up, 4);
          plug(k, m, 0, 371, z - 8, dir);
          const slack = 4 * Math.sin(0.013 * z + dir);
          lead(
            k,
            m,
            [
              [dir * 47, 365, z - 25],
              [dir * 56, 380, z - 32],
              [dir * 71, 386 + slack, z - 35],
              [dir * (91 + slack), 370, z - 37],
              [dir * 105, 340, z - 18],
            ],
            4.6,
            inline ? m.zinc : p1 ? m.orange : ferrari ? m.wire : m.brass,
          );
          k.box(m.polymer, [dir * 73, 376, z - 33], [8, 17, 8], 2);
          k.box(m.black, [dir * 73, 384, z - 33], [10, 3, 15], 1);
        }
        if (s <= 0) {
          const x = -dir * 47,
            z = h - 101;
          k.cyl(m.black, [x, 381, z], 27, 14);
          k.cyl(m.polymer, [x, 389, z], 25, 7, undefined, 16);
          k.ring(m.gold, [x, 393, z], 18, 1.3, up, 28);
          k.box(m.iron, [x, 395, z], [32, 7, 6], 2);
          radial(18, (c, d) =>
            k.cyl(m.iron, [x + c * 26, 386, z + d * 26], 2, 13, undefined, 6),
          );
        }
      },
      0,
      0,
      0,
      -s * tilt,
    );
  }
}
export function drive(root, m, spec) {
  // Mirror the accessory frame onto the positive Z end, keep the belt's
  // direction of rotation consistent with the crank viewed from that end.
  const p = build(
    root,
    "Accessory mounting plate",
    m,
    (k) => {
      for (const s of sides) {
        k.strut(m.cast, [s * 50, -54, -254], [s * 192, 14, -258], 17, 10);
        k.strut(m.cast, [s * 66, 101, -254], [s * 192, 14, -258], 16, 10);
        k.cyl(m.cast, [s * 172, 10, -245], 37, 81, Z, 20);
      }
      k.cyl(m.iron, [0, 0, -239], 45, 58, Z, 32);
    },
    0,
    0,
    spec.half - 236,
  );
  p.rotation.y = Math.PI;
  const k = kit(p, m),
    update = accessoryDrive(p, k, m, spec.id);
  k.finish();
  return update;
}
