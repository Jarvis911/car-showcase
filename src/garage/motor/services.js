import { X, Z, up, radial, sides, hose, plug } from "./geometry.js";

// Cable quadrant and torsion spring on the intake side of the 2JZ.
export function toyota(k, m) {
  const x = -132,
    y = 315,
    z = 221;
  k.cyl(m.steel, [x, y, z], 6, 75, X);
  for (const d of [-10, 3]) {
    k.cyl(m.alloy, [x + d, y, z], 25, 4, X, 40);
    k.ring(m.chrome, [x + d, y, z], 24, 1.2, [1, 0, 0]);
  }
  k.cyl(m.black, [x - 4, y, z], 20, 12, X, 36);
  k.cyl(m.zinc, [x + 12, y, z], 10, 20, X, 24);
  k.bolt([x + 22, y, z], [1, 0, 0], 7);
  const spring = Array.from({ length: 97 }, (_, i) => [
    x + 6 + i * 0.155,
    y + 14 * Math.cos((i * Math.PI) / 8),
    z + 14 * Math.sin((i * Math.PI) / 8),
  ]);
  k.pipe(m.bronze, 1.16, spring, 96, 6);
  k.strut(m.bronze, [x + 21, y + 14, z], [x + 21, y + 26, z - 32], 1.4);
  k.box(m.zinc, [-143, 346, 155], [55, 17, 5], 2);
  for (let j = 0; j < 2; j++) {
    const u = x - 8 + j * 8;
    k.strut(m.chrome, [u, y + 21, z], [u, 346, 147], 1.3);
    k.cyl(m.steel, [u, 346, 151], 4, 22, Z, 8);
    k.cyl(m.brass, [u, 346, 159], 4.6, 4, Z, 6);
    hose(
      k,
      m,
      m.black,
      3.1,
      [
        [u, 346, 143],
        [u, 352, 46],
        [u - 4, 363, -57],
        [u - 44, 366, -167],
        [-232, 352, -186],
      ],
      { clamps: [0.08, 0.4, 0.85] },
    );
  }
  // Throttle position sensor, auxiliary air gallery and return connector.
  k.cyl(m.black, [-281, y, z], 23, 22, X, 28);
  k.box(m.polymer, [-286, y + 13, z - 13], [31, 29, 40], 6);
  plug(k, m, -281, 343, 207, -1);
  hose(
    k,
    m,
    m.rubber,
    5,
    [
      [-328, 337, 190],
      [-335, 325, 172],
      [-328, 306, 123],
      [-277, 307, 47],
      [-244, 313, -92],
    ],
    { ribs: 24 },
  );
  k.box(m.cast, [-210, 356, 140], [60, 31, 48], 7);
  k.box(m.black, [-210, 372, 140], [47, 3, 22], 1);
  for (const s of sides) k.bolt([-210 + s * 24, 371, 125], up, 3.3);
  for (const dz of [-178, -29, 113]) {
    k.box(m.iron, [0, 402, dz], [67, 1, 8], 0.5);
    for (const s of sides) {
      k.cyl(m.polymer, [s * 28, 396, dz], 10, 12);
      k.bolt([s * 28, 402, dz], up, 4);
    }
  }
  // Three steel vacuum tubes sharing saddles above the compressor collector.
  for (let j = 0; j < 3; j++) {
    const a = j * 9;
    const vacuum = k.pipe(
      m.steel,
      3.2,
      [
        [132 + a, 340, -190],
        [136 + a, 368, -162],
        [142 + a, 372, -64],
        [142 + a, 372, 60],
        [152 + a, 368, 138],
        [190 + a, 357, 177],
        [211 + a, 305, 189],
      ],
      32,
    );
    for (const t of [0.08, 0.88]) k.band(m.iron, vacuum, t, 5, 13);
    hose(k, m, m.rubber, 4, [
      [132 + a, 340, -190],
      [134 + a, 308, -177],
      [151 + a, 252, -158],
      [197 + a, 212, -122],
      [230, 199, -116 + a],
    ]);
    hose(k, m, m.rubber, 4, [
      [211 + a, 305, 189],
      [220 + a, 272, 168],
      [228 + a, 206, 153],
      [239, 182, 151 + a],
    ]);
  }
  for (const a of [-91, 53]) {
    k.box(m.black, [152, 370, a], [43, 11, 12], 3);
    k.box(m.alloy, [152, 377, a], [43, 3, 11], 1);
    k.bolt([135, 379, a], up, 3);
  }
  k.box(m.black, [0, 358, 320], [186, 81, 39], 18);
  for (const i of [-1, 0, 1])
    k.box(m.iron, [0, 340 + i * 9, 340], [154, 3, 3], 1);
  hose(
    k,
    m,
    m.rubber,
    12,
    [
      [69, 358, -154],
      [105, 382, -155],
      [166, 397, -174],
      [229, 359, -182],
      [241, 274, -183],
      [244, 196, -138],
    ],
    { bands: [0.14, 0.23, 0.79] },
  );
}

// Each bank has an absolute pressure sensor, a clamped vent, a harness
// with branch connectors, and a rail-mounted temperature sender.
export function bankServices(k, m, s, x, y, spec) {
  const h = spec.half,
    dir = spec.p1 ? -1 : 1;
  const p = (a, b, z) => [x + s * a, y + b, z * dir],
    z = -h + 92;
  k.box(m.iron, p(72, 14, z), [24, 26, 42], 6);
  k.box(m.black, p(84, 22, z), [27, 21, 34], 4);
  k.bolt(p(79, 35, z - 12), up, 4);
  plug(k, m, x + s * 93, y + 21, z * dir, s);
  const start = p(140, 15, z - dir * 17);
  hose(
    k,
    m,
    m.rubber,
    5,
    [
      start,
      p(154, 4, z + 15),
      p(148, -17, z + 48),
      p(129, -33, z + 87),
      p(126, -36, h - 75),
      p(137, -81, h - 48),
    ],
    { ribs: 54, clamps: [0.04, 0.27, 0.59, 0.9] },
  );
  for (let j = 0; j < spec.n; j++) {
    const u = (j - (spec.n - 1) / 2) * spec.gap;
    k.cyl(m.steel, p(82, -13, u), 10, 24);
    k.ring(m.iron, p(82, -3, u), 9, 1.4, up, 16);
    k.box(m.alloy, p(74, -16, u), [27, 4, 23], 2);
    if (spec.ferrari) {
      for (let a = 0; a < 3; a++) {
        k.box(m.red, p(66, 21, u + (a - 1) * 12), [13, 45, 4], 2, [
          0,
          0,
          -s * 0.29,
        ]);
      }
    }
  }
  const a = h - 102;
  k.cyl(m.alloy, p(72, 0, a), 14, 26, X, 20);
  k.cyl(m.brass, p(86, 0, a), 13, 13, X, 6);
  k.cyl(m.steel, p(97, 0, a), 10, 15, X, 16);
  const line = hose(
    k,
    m,
    m.rubber,
    9,
    [
      p(101, 0, a),
      p(124, 0, a),
      p(144, -7, a - 17),
      p(145, -19, a - 59),
      p(151, -53, a - 96),
      p(165, -120, a - 95),
    ],
    { clamps: [0.05, 0.19, 0.88] },
  );
  for (const t of [0.06, 0.89]) k.band(m.zinc, line, t, 11, 7);
  for (let j = 0; j < 2; j++) {
    const off = 8 * j;
    const tube = k.pipe(
      m.steel,
      2.85,
      [
        p(73, -5, z + 50 + off),
        p(94, -7, z + 50 + off),
        p(104 + off, -16, z + 73),
        p(104 + off, -16, 20),
        p(110 + off, -24, a - 63),
        p(125 + off, -58, a - 54),
        p(138 + off, -97, a - 58),
      ],
      28,
      9,
    );
    for (const t of [0.04, 0.89]) k.band(m.brass, tube, t, 5.6, 9, 6);
  }
  for (const u of [-47, 31]) {
    k.box(m.iron, p(109, -17, u), [24, 10, 11], 2);
    k.bolt(p(108, -11, u), up, 3.2);
  }
  if (spec.p1) {
    k.box(m.carbon, p(77, -43, 25), [34, 90, 184], 12);
    for (let j = 0; j < 12; j++)
      k.box(m.iron, p(95, -42, -54 + 14 * j), [7, 73, 5], 2);
    for (const u of [-66, 114]) k.bolt(p(95, -17, u), [s, 0, 0], 5);
  } else if (spec.lambo) {
    for (let j = 0; j < 6; j++)
      k.box(m.iron, p(56, 43, (j - 2.5) * 84), [8, 17, 44], 4);
  } else {
    k.cyl(m.alloy, p(0, 55, -h + 72), 21, 10);
    k.cyl(m.iron, p(0, 61, -h + 72), 18, 4);
    k.ring(m.chrome, p(0, 63, -h + 72), 16, 1.4, up);
    k.bolt(p(0, 63, -h + 72), up, 9);
  }
}
