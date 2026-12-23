import { casting } from "../../engine/foundry.js";
import { toyota, bankServices } from "./services.js";
import * as T from "three";
import {
  pivot,
  kit,
  build,
  sides,
  X,
  Z,
  up,
  front,
  back,
  annulus,
  radial,
  plug,
  hose,
  nipple,
} from "./geometry.js";

// Ring sections follow the changing radius of the compressor scroll.
function volute(k, m, center) {
  const pos = [],
    indices = [],
    slices = 50,
    segments = 18;
  for (let j = 0; j <= slices; j++) {
    const f = j / slices,
      a = Math.PI * 2 * f,
      tube = 10 + f * 15;
    for (let i = 0; i < segments; i++) {
      const b = (2 * Math.PI * i) / segments,
        r = 42 + f * 14 + tube * Math.cos(b);
      pos.push(Math.cos(a) * r, Math.sin(a) * r, tube * Math.sin(b));
      if (j) {
        const u = (j - 1) * segments + i,
          v = (j - 1) * segments + ((i + 1) % segments);
        indices.push(u, u + segments, v, v, u + segments, v + segments);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  k.add(m.cast, g, center);
}
function turbo(root, m, x, y, z, s, inline) {
  const k = kit(root, m);
  volute(k, m, [x, y, z]);
  annulus(
    k,
    m.zinc,
    [x, y, z],
    [
      [35, -12],
      [35, 39],
      [38, 46],
      [44, 46],
      [44, 40],
      [42, 39],
      [42, 20],
      [55, 7],
      [55, -15],
    ],
  );
  k.ring(m.chrome, [x, y, z + 45], 41, 2, front, 48);
  // Split retaining flange, heat shield and V-band clamp.
  k.ring(m.steel, [x, y, z + 16], 52, 3, front, 56);
  k.ring(m.alloy, [x, y, z - 24], 49, 3.5, front, 48);
  k.ring(m.bronze, [x, y, z - 43], 42, 2, front, 48);
  radial(inline ? 6 : 8, (a, b) => {
    const cx = x + 52 * a,
      cy = y + 52 * b;
    k.cyl(m.cast, [cx, cy, z + 13], 7.5, 19, Z, 16);
    k.bolt([cx, cy, z + 23], front, 4.4);
    k.cyl(m.alloy, [x + 47 * a, y + 47 * b, z - 24], 7, 10, Z, 12);
    k.bolt([x + 47 * a, y + 47 * b, z - 29], back, 4);
  });
  k.box(m.alloy, [x, y - 54, z + 17], [20, 9, 10], 2);
  k.cyl(m.chrome, [x, y - 55, z + 18], 3, 29, X, 10);
  k.bolt([x + 14, y - 55, z + 18], [1, 0, 0], 4);
  for (const f of sides) {
    k.ring(m.chrome, [x + s * 69, y - 24, z - 56 + f * 24], 21, 1.7, front, 24);
    k.cyl(m.steel, [x + s * 69, y - 24, z - 56 + f * 31], 18, 5, Z, 32);
  }
  // Copper feed and a separate oil return below the bearing housing.
  const end = [x - s * 143, y, z - 70];
  k.cyl(m.steel, end, 9, 14, X, 6);
  k.cyl(m.brass, [end[0] - s * 8, y, z - 70], 7, 9, X, 12);
  k.cyl(m.iron, [end[0] - s * 13, y, z - 70], 5, 2, X, 12);
  k.box(m.cast, [x, y - 28, z - 39], [36, 9, 24], 3);
  for (const f of sides) k.bolt([x + 13 * f, y - 33, z - 39], [0, -1, 0], 4);
  hose(
    k,
    m,
    m.rubber,
    7,
    [
      [x, y - 30, z - 39],
      [x, y - 66, z - 39],
      [x - s * 30, y - 88, z - 46],
      [x - s * 82, y - 98, z - 56],
      [x - s * 138, y - 105, z - 54],
    ],
    { ribs: 10, clamps: [0.11, 0.85] },
  );
  k.cyl(m.steel, [x - s * 135, y - 105, z - 54], 10, 12, X, 6);
  k.cyl(m.void, [x, y, z - 8], 39, 5, Z, 40);
  k.cyl(m.alloy, [x, y, z - 38], 28, 50, Z, 26);
  k.ring(m.exhaust, [x, y, z - 68], 45, 24, front, 36);
  k.cyl(m.weld, [x, y, z - 70], 44, 50, Z);
  for (const dz of [-95, -54, -30])
    k.ring(m.steel, [x, y, z + dz], 37, 3, front);
  annulus(
    k,
    m.exhaust,
    [x, y, z - 97],
    [
      [29, -25],
      [34, -25],
      [37, -4],
      [41, 0],
      [41, 5],
      [29, 5],
    ],
  );
  k.cyl(m.zinc, [x + s * 69, y - 24, z - 56], 21, 64, Z, 28);
  k.cyl(m.steel, [x + s * 69, y - 24, z - 100], 4, 44, Z);
  k.strut(
    m.alloy,
    [x + s * 69, y - 24, z - 122],
    [x + s * 40, y - 26, z - 76],
    4,
  );
  k.pipe(m.steel, 4, [
    [x + s * 69, y - 24, z - 24],
    [x + s * 92, y - 1, z - 26],
    [x + s * 82, y + 44, z - 36],
    [x, y + 37, z - 40],
  ]);
  nipple(k, m, [x, y + 29, z - 39], 9);
  hose(k, m, m.bronze, 4, [
    [x, y + 43, z - 39],
    [x - s * 28, y + 70, z - 33],
    [x - s * 97, y + 50, z - 38],
    [x - s * 143, y, z - 70],
  ]);
  k.finish();
  const wheel = build(
    root,
    "Compressor impeller",
    m,
    (t) => {
      t.cyl(m.chrome, [0, 0, 10], 14, 37, Z, 30, 6);
      t.bolt([0, 0, 29], front, 5);
      radial(inline ? 12 : 14, (c, d, a, i) => {
        const pts = [],
          ix = [];
        for (let j = 0; j <= 9; j++) {
          const u = j / 9;
          for (const v of [0, 1]) {
            const theta = a + 0.47 * u - 0.23 * v,
              r = 10 + u * 23;
            pts.push(
              r * Math.cos(theta),
              r * Math.sin(theta),
              v * (i % 2 ? 17 : 29) * (1 - 0.74 * u) - 4 * u,
            );
          }
          if (j) {
            const b = j * 2;
            ix.push(b - 2, b, b - 1, b - 1, b, b + 1);
          }
        }
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
        g.setIndex(ix);
        g.computeVertexNormals();
        t.add(m.chrome, g, [0, 0, 0]);
      });
    },
    x,
    y,
    z,
  );
  return (a) => (wheel.rotation.z = a * 9);
}

export function exhaust(root, m, spec) {
  const { half: h, inline, p1 } = spec,
    rotors = [];
  const k = kit(root, m);
  for (const bank of spec.banks) {
    const s = bank || 1,
      alpha = bank * spec.tilt;
    const xs = 92 * s * Math.cos(alpha) + 253 * Math.sin(alpha),
      ys = 253 * Math.cos(alpha) - 92 * s * Math.sin(alpha);
    for (const c of spec.cylinders.filter((c) => c.bank === bank)) {
      const z = c.z,
        channel = c.j % 3,
        port = p1 ? 280 : inline ? 244 : 261;
      const out = p1
        ? -166
        : inline
          ? c.j < 3
            ? 127
            : -147
          : c.j < 3
            ? 44
            : -168;
      const tx = inline
        ? port + 18 * channel
        : p1
          ? port + 19 * (c.j % 2)
          : port + 29 * (channel - 1);
      const tube = k.pipe(
        p1 || inline ? m.alloy : m.exhaust,
        19,
        [
          [xs - s * 13, ys + 6, z],
          [xs + s * 34, ys - 14, z],
          [xs + s * (74 + channel * 16), ys - 47, z - 12],
          [s * (tx + 48), ys - 86, z * 0.8 + 0.2 * out],
          [s * tx, inline ? 109 : 39, z * 0.37 + 0.63 * out],
          [s * port, inline ? 95 : p1 ? 35 : -37, out],
        ],
        37,
        15,
      );
      for (const t of [0.048, 0.089, 0.43, 0.86])
        k.band(
          t === 0.048 ? m.cast : m.weld,
          tube,
          t,
          t === 0.048 ? 27 : 20,
          t === 0.048 ? 12 : 2.9,
          20,
        );
      for (const f of sides) k.bolt([xs, ys, z + 24 * f], [s, 0, 0], 4);
    }
    if (!inline && !p1) {
      for (const a of sides) {
        const z = a === 1 ? 44 : -168;
        k.cyl(m.weld, [s * 261, -36, z], 39, 60, Z, 32);
        k.pipe(
          m.exhaust,
          31,
          [
            [s * 261, -36, z + 16],
            [s * 261, -38, z - 46],
            [s * (235 + a * 38), -74, z - 98],
            [s * (231 + a * 37), -68, -h - 15],
          ],
          25,
          22,
        );
        k.ring(m.steel, [s * 261, -36, z - 30], 36, 3, front);
        annulus(
          k,
          m.zinc,
          [s * (231 + a * 37), -68, -h - 17],
          [
            [27, -7],
            [42, -7],
            [42, 6],
            [27, 6],
          ],
        );
      }
      nipple(k, m, [s * 299, -36, 44], 9, [s, 0, 0]);
      hose(
        k,
        m,
        m.rubber,
        3,
        [
          [s * 315, -36, 44],
          [s * 343, -28, 24],
          [s * 351, 61, -43],
          [s * 331, 127, -133],
          [s * 244, 202, -193],
        ],
        { ribs: 16 },
      );
    }
  }
  if (inline || p1) {
    for (const side of sides) {
      const s = inline ? 1 : side,
        x = inline ? 245 : s * 309,
        y = inline ? 155 : 95,
        z = inline ? side * 137 + 46 : -97;
      const unit = pivot(root, "Turbocharger");
      rotors.push(turbo(unit, m, x, y, z, s, inline));
      const end = inline ? [161, 327, z + 14] : [s * 101, 357, 185];
      const elbow = inline
        ? [
            [x + 56, 272, z],
            [x + 19, 327, z + 10],
            [194, 327, z + 12],
          ]
        : [
            [x + 38, 238, z + 17],
            [s * 278, 302, z + 94],
            [s * 178, 335, z + 183],
          ];
      hose(
        k,
        m,
        m.zinc,
        24,
        [[x + 56, y, z], [x + 56, y + 46, z], ...elbow, end],
        { clamps: [0.13, 0.19, 0.78, 0.84], bands: [0.17, 0.81] },
      );
    }
  }
  k.finish();
  return (a) => rotors.forEach((fn) => fn(a));
}

function supra(k, m) {
  toyota(k, m);
  // Longitudinal cylinder head, timing case and six individual intake runners.
  k.box(m.black, [0, 387, 0], [62, 29, 502], 11);
  k.box(m.polymer, [0, 347, 296], [188, 109, 63], 27);
  k.box(m.black, [0, 343, 316], [174, 97, 31], 15);
  for (const s of sides) {
    k.cyl(m.iron, [43 * s, 344, 330], 38, 7, Z, 48);
    k.ring(m.alloy, [43 * s, 344, 335], 33, 2, front);
    k.bolt([43 * s, 344, 335], front, 11);
  }
  for (let i = 0; i < 6; i++) {
    const z = (i - 2.5) * 100;
    const tube = k.pipe(
      m.cast,
      25,
      [
        [-77, 266, z],
        [-133, 259, z],
        [-161, 229, z],
        [-194, 211, z],
        [-228, 242, z * 0.92],
        [-215, 299, z * 0.89],
      ],
      27,
      18,
    );
    for (const t of [0.086, 0.16, 0.84]) k.band(m.zinc, tube, t, 29, 8);
  }
  casting(k, m, "supra", m.cast, [-210, 315, -35], 117, 97, 463);
  k.box(m.zinc, [-210, 287, -35], [118, 7, 451], 3);
  k.box(m.alloy, [-210, 364, -61], [48, 5, 318], 2);
  for (const s of sides) {
    k.cyl(m.cast, [-210, 315, 222], 49, 76, Z);
    k.box(m.alloy, [-210, 315, 220 + s * 27], [109, 104, 8], 4);
    for (const f of sides) k.bolt([-210 + 42 * s, 315 + 40 * f, 253], front, 5);
    k.cyl(m.iron, [-210 + s * 57, 315, 221], 19, 39, X, 22);
  }
  hose(
    k,
    m,
    m.alloy,
    39,
    [
      [-210, 315, 231],
      [-210, 315, 285],
      [-210, 312, 357],
      [-241, 274, 407],
      [-327, 210, 409],
    ],
    { clamps: [0.11, 0.29, 0.81, 0.95] },
  );
  k.cyl(m.blue, [-210, 315, 297], 42, 62, Z, 40);
  for (const z of [272, 318]) k.ring(m.chrome, [-210, 315, z], 42, 3.6, front);
  annulus(
    k,
    m.blue,
    [-320, 215, 409],
    [
      [32, -22],
      [42, -22],
      [42, 20],
      [32, 20],
    ],
    40,
    X,
  );
  for (const x of [-338, -306])
    k.ring(m.chrome, [x, 215, 409], 42, 3.7, [1, 0, 0]);
  k.cyl(m.void, [-298, 215, 409], 33, 4, X, 28);
  k.cyl(m.steel, [161, 327, 10], 31, 414, Z, 32);
  for (const z of [-125, 176]) k.ring(m.iron, [161, 327, z], 31, 4, front);
  hose(
    k,
    m,
    m.rubber,
    30,
    [
      [161, 327, 213],
      [161, 316, 265],
      [235, 300, 316],
      [299, 212, 327],
      [305, 112, 328],
    ],
    { ribs: 22 },
  );
  k.cyl(m.zinc, [300, 188, 324], 34, 28);
  k.cyl(m.brass, [-210, 374, 81], 12, 18, undefined, 6);
  k.pipe(m.rubber, 6, [
    [-210, 382, 81],
    [-245, 381, 91],
    [-258, 353, 26],
    [-243, 351, -99],
    [-141, 335, -237],
  ]);
}
export function induction(root, m, spec) {
  const { inline, half: h, length: L, p1, ferrari, lambo } = spec;
  const k = kit(root, m);
  if (inline) supra(k, m);
  else
    for (const s of sides) {
      const x = s * (p1 ? 88 : 92),
        y = p1 ? 360 : ferrari ? 411 : 417;
      for (const { z } of spec.cylinders.filter((c) => c.bank === s)) {
        const runner = k.pipe(
          lambo ? m.alloy : m.iron,
          22,
          [
            [s * 69, 241, z],
            [s * 34, 291, z],
            [s * 73, y - 77, z],
            [x, y - 24, z],
          ],
          20,
          16,
        );
        k.band(m.zinc, runner, 0.16, 25, 9);
        k.band(m.steel, runner, 0.72, 24, 12);
      }
      bankServices(k, m, s, x, y, spec);
      const shell = ferrari ? m.red : lambo ? m.polymer : m.carbon;
      casting(k, m, spec.id, shell, [x, y, 0], 158, 99, L - 10);
      k.box(m.iron, [x, y - 9, 0], [161, 6, L - 21], 3);
      k.box(shell, [x, y + 38, 0], [124, 39, L - 60], 18);
      k.box(ferrari ? m.red : m.black, [x, y + 56, 0], [81, 7, L - 97], 3);
      for (const a of sides) {
        k.box(
          ferrari ? m.zinc : lambo ? m.brass : m.orange,
          [x + a * 44, y + 57, 0],
          [3, 3, L - 111],
          1,
        );
        for (let j = 0; j < spec.n; j++) {
          const z = (j - (spec.n - 1) / 2) * spec.gap;
          k.cyl(m.iron, [x + a * 78, y, z], 7, 25, undefined, 12);
          k.bolt([x + a * 78, y + 13, z], up, 4);
        }
      }
      if (p1) {
        for (let j = 0; j < 3; j++)
          k.box(m.iron, [x, y + 58, -121 + j * 14], [105, 7, 6], 2);
        continue;
      }
      // Cast throttle bodies with a recessed bore and brass butterfly plates.
      const inlets = lambo ? [-1, 1] : [1];
      for (const d of inlets) {
        const z = d * (h + 49),
          axis = [0, 0, d];
        k.cyl(m.iron, [x, y, d * (h - 18)], 48, 55, Z, 40);
        k.cyl(m.steel, [x, y, d * (h + 7)], 51, 9, Z, 40);
        annulus(
          k,
          m.zinc,
          [x, y, z],
          [
            [41, -43],
            [41, 43],
            [44, 46],
            [50, 46],
            [50, 41],
            [48, 41],
            [48, -43],
          ],
        );
        for (const i of [-34, -20, 18, 31])
          k.ring(m.alloy, [x, y, z + i], 48, 2, front, 40);
        k.cyl(m.bronze, [x, y, z + d * 17], 40, 2, [Math.PI * 0.36, 0, 0], 40);
        k.cyl(m.chrome, [x, y, z + d * 18], 4, 115, X);
        k.box(m.black, [x + s * 61, y, z], [31, 48, 59], 7);
        for (const f of sides)
          k.bolt([x + s * 61, y + f * 15, z + 30 * d], axis, 4);
        hose(
          k,
          m,
          m.rubber,
          5,
          [
            [x + s * 68, y, z],
            [s * 174, y - 13, z],
            [s * 191, y - 57, d * (h + 19)],
            [s * 184, 312, d * (h - 16)],
          ],
          { ribs: 16 },
        );
      }
    }
  k.finish();
}
export function electrics(root, m, spec) {
  const k = kit(root, m),
    h = spec.half;
  if (spec.p1 || spec.ferrari) {
    const s = spec.p1 ? -1 : 1,
      x = s * (spec.p1 ? 211 : 220),
      z = -h + 41;
    // External high-voltage junction, insulated boots and three phase leads.
    k.box(m.cast, [x, 121, z], [145, 147, 122], 18);
    for (let i = 0; i < 11; i++)
      k.box(m.zinc, [x + s * 72, 71 + i * 10, z], [12, 5, 117], 2);
    k.box(m.iron, [x, 196, z], [146, 9, 123], 4);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 37;
      k.cyl(m.orange, [u, 210, z], 15, 25, undefined, 12);
      k.cyl(m.black, [u, 225, z], 13, 14, undefined, 16);
      const path = hose(
        k,
        m,
        m.orange,
        8,
        [
          [u, 231, z],
          [u, 258, z + 4],
          [u + s * 41, 286 + j * 17, z + 12],
          [s * (299 + j * 18), 275, z + 11],
          [s * (332 + j * 17), 226, -h + 3],
          [s * (326 + j * 17), 162, -h - 57],
          [s * (249 + j * 21), 78, -h - 62],
          [s * (218 + j * 21), 60, -h - 58],
        ],
        { clamps: [0.09, 0.46, 0.74, 0.92] },
      );
      for (let i = 0; i < 4; i++)
        k.band(m.black, path, 0.942 + i * 0.015, 10, 3, 12);
      k.cyl(m.orange, [s * (218 + j * 21), 60, -h - 58], 11, 22, undefined, 10);
    }
    k.cyl(m.alloy, [s * 218, 0, -h - 30], 68, 97, Z, 48);
    k.cyl(m.iron, [s * 218, 0, -h - 79], 60, 11, Z, 48);
    k.cyl(m.zinc, [s * 218, 0, -h - 86], 38, 7, Z, 36);
    radial(8, (a, b) => k.bolt([s * 218 + 48 * a, 48 * b, -h - 85], back, 5));
  }
  // Service connections, drain ports and heat exchanger across the back.
  for (const s of sides) {
    k.box(m.alloy, [s * 102, 164, -h - 33], [111, 84, 56], 8);
    for (let i = 0; i < 8; i++)
      k.box(m.zinc, [s * 102, 133 + i * 9, -h - 34], [115, 5, 64], 1);
    for (const a of sides) {
      const u = s * 102 + a * 34;
      nipple(k, m, [u, 204, -h - 36], 11);
      hose(
        k,
        m,
        m.rubber,
        7,
        [
          [u, 217, -h - 36],
          [u, 246, -h - 48],
          [u + s * 42, 260, -h - 53],
          [u + s * 68, 222, -h - 32],
          [s * 173, 189, -h + 26],
        ],
        { clamps: [0.08, 0.84], bands: [0.54] },
      );
    }
  }
  k.finish();
}
