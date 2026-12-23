import { kit, up, sides, radial, hose } from "./geometry.js";

// Parts attached to the vehicle stay behind when the engine is placed on
// the inspection stand. Positions are in engine space, in millimetres.
function reservoir(k, m, x, y, z, r) {
  k.cyl(m.iron, [x, y - 52, z], r + 5, 91);
  k.cyl(m.cast, [x, y - 17, z], r, 44);
  k.cyl(m.zinc, [x, y - 26, z], r + 3, 5);
  k.cyl(m.black, [x, y + 9, z], r * 0.78, 16);
  k.ring(m.alloy, [x, y + 17, z], r * 0.61, 1.4, up);
  radial(20, (a, b) =>
    k.cyl(
      m.polymer,
      [x + r * 0.77 * a, y + 9, z + r * 0.77 * b],
      2.1,
      14,
      undefined,
      6,
    ),
  );
  k.box(m.polymer, [x, y + 19, z], [r, 4, 7], 1);
}
function frontBay(k, m) {
  // Battery, hold-down bar, insulated positive post and earth connection.
  k.box(m.iron, [-373, 211, 237], [151, 165, 209], 11);
  k.box(m.rubber, [-373, 292, 237], [161, 16, 216], 5);
  k.box(m.steel, [-373, 305, 217], [164, 9, 21], 3);
  for (const s of sides) {
    const z = 237 + 76 * s;
    k.bolt([-373 + s * 73, 310, 217], up, 6);
    k.cyl(m.zinc, [-422, 308, z], 10, 21);
    k.box(s > 0 ? m.steel : m.red, [-421, 315, z], [34, 18, 30], 4);
    k.bolt([-422, 325, z], up, 5);
    hose(
      k,
      m,
      m.rubber,
      7,
      [
        [-422, 316, z],
        [-447, 310, z],
        [-461, 275, z - 21],
        [-459, 239, z - 126],
        [-439, 218, z - 188],
      ],
      { clamps: [0.11, 0.49] },
    );
    k.box(m.ceramic, [-389, 301, z], [20, 2, 4]);
    if (s < 0) k.box(m.ceramic, [-389, 301, z], [4, 2, 20]);
  }
  for (let j = 0; j < 6; j++)
    k.cyl(m.polymer, [-328, 302, 158 + j * 30], 10, 4, undefined, 12);
  k.box(m.ceramic, [-370, 301, 262], [38, 2, 49]);
  for (let j = 0; j < 9; j++)
    k.box(m.iron, [-370, 302, 245 + 4 * j], [j % 3 ? 29 : 22, 1, 1.8]);
  reservoir(k, m, -377, 347, 51, 42);
  reservoir(k, m, 397, 459, -214, 47);
  reservoir(k, m, -304, 442, -230, 39);
  k.box(m.black, [-387, 265, -123], [136, 112, 198], 10);
  k.box(m.polymer, [-387, 319, -123], [141, 16, 210], 6);
  for (let j = -1; j <= 1; j++)
    k.box(m.black, [-387, 328, -124 + j * 44], [116, 4, 39], 2);
  // Molded air box, intake trunk and the two branch pipes to the turbos.
  k.box(m.rubber, [378, 229, 160], [173, 131, 310], 25);
  k.box(m.iron, [378, 276, 160], [176, 11, 311], 6);
  k.box(m.black, [378, 291, 160], [171, 31, 302], 13);
  for (let i = -4; i < 5; i++)
    k.box(m.polymer, [376, 307, 157 + 28 * i], [143, 8, 11], 3);
  for (const d of sides)
    for (const f of sides)
      k.box(m.zinc, [378 + d * 84, 286, 160 + 99 * f], [9, 22, 15], 2);
  hose(
    k,
    m,
    m.rubber,
    41,
    [
      [367, 260, 20],
      [365, 293, -56],
      [354, 317, -139],
      [281, 324, -221],
      [188, 293, -238],
    ],
    { ribs: 20, clamps: [0.06, 0.32, 0.82, 0.94] },
  );
  hose(k, m, m.black, 24, [
    [364, 263, 123],
    [355, 221, 183],
    [311, 175, 240],
    [250, 155, 240],
    [245, 155, 218],
  ]);
  hose(k, m, m.black, 24, [
    [353, 310, -97],
    [345, 233, -69],
    [289, 169, -26],
    [245, 155, -25],
    [245, 155, -47],
  ]);
  // Radiator, pressure cap, upper hose and bypass.
  k.box(m.iron, [0, 151, 499], [756, 222, 47], 8);
  k.box(m.black, [0, 267, 493], [764, 51, 55], 12);
  for (let i = -33; i <= 33; i++)
    k.box(m.alloy, [i * 11, 173, 474], [3, 153, 9]);
  for (const s of sides) k.bolt([s * 344, 293, 493], up, 7);
  k.cyl(m.alloy, [-132, 301, 486], 26, 27);
  k.cyl(m.chrome, [-132, 316, 486], 31, 7);
  k.cyl(m.iron, [-132, 321, 486], 24, 4);
  k.cyl(m.gold, [-132, 324, 486], 16, 2);
  k.box(m.iron, [-132, 326, 486], [24, 2, 4]);
  hose(
    k,
    m,
    m.rubber,
    22,
    [
      [92, 255, 296],
      [99, 302, 361],
      [86, 311, 406],
      [-36, 305, 432],
      [-92, 281, 446],
      [-91, 261, 486],
    ],
    { clamps: [0.11, 0.84, 0.94] },
  );
  hose(k, m, m.rubber, 6, [
    [-135, 302, 490],
    [-196, 297, 492],
    [-319, 285, 471],
    [-422, 291, 392],
    [-435, 332, 92],
    [-411, 335, 49],
  ]);
  // Top mounts over the front wheel tubs. The towers support a curved
  // brace which clears the induction cover and the rear vacuum pipes.
  for (const d of sides) {
    const x = 570 * d,
      z = -48;
    k.cyl(m.iron, [x, 371, z], 91, 149, undefined, 40, 76);
    k.cyl(m.alloy, [x, 449, z], 78, 11, undefined, 40);
    k.ring(m.zinc, [x, 456, z], 68, 2.5, up, 48);
    k.cyl(m.black, [x, 456, z], 48, 11, undefined, 32);
    k.cyl(m.rubber, [x, 464, z], 32, 15, undefined, 28);
    k.bolt([x, 471, z], up, 13);
    radial(3, (a, b) => k.bolt([x + 57 * a, 456, z + 57 * b], up, 9));
    k.box(m.steel, [x - d * 80, 462, z], [82, 14, 40], 5);
    k.bolt([x - d * 95, 470, z], up, 7);
    k.pipe(m.rubber, 9, [
      [x, 368, z - 66],
      [d * 535, 407, -173],
      [d * 483, 416, -204],
      [d * 321, 391, -236],
      [d * 281, 311, -224],
    ]);
    k.box(m.iron, [d * 524, 273, 226], [90, 91, 245], 13);
    for (let i = 0; i < 6; i++)
      k.box(m.black, [d * 523, 322, 161 + 23 * i], [68, 11, 9], 3);
    for (const z of [118, 320]) k.bolt([d * 519, 319, z], up, 6);
  }
  hose(
    k,
    m,
    m.iron,
    13,
    [
      [-502, 460, -48],
      [-393, 457, -58],
      [-288, 460, -105],
      [-197, 462, -141],
      [0, 462, -144],
      [197, 462, -141],
      [288, 460, -105],
      [393, 457, -58],
      [502, 460, -48],
    ],
    { clamps: [0.045, 0.955], bands: [0.31, 0.69] },
  );
  for (const d of sides) {
    k.box(m.zinc, [d * 147, 444, -259], [26, 77, 15], 4);
    k.bolt([147 * d, 482, -259], up, 6);
    k.strut(m.steel, [147 * d, 411, -259], [183 * d, 379, -288], 8);
  }
  // Cowl brake pipes follow the firewall and share mounting clips.
  for (let i = 0; i < 4; i++) {
    const y = 429 + i * 9;
    k.pipe(
      i === 1 ? m.iron : m.steel,
      3,
      [
        [392, 430, -229],
        [251, y, -246],
        [147, y, -258],
        [-98, y, -258],
        [-219, y, -250],
        [-302, 427, -232],
      ],
      28,
    );
  }
  for (const x of [-148, 91]) k.box(m.black, [x, 442, -258], [13, 41, 26], 2);
  for (const s of sides) {
    hose(
      k,
      m,
      m.rubber,
      11,
      [
        [s * 406, 305, -251],
        [s * 351, 362, -281],
        [s * 205, 384, -284],
        [s * 115, 362, -245],
        [s * 71, 350, -221],
      ],
      { ribs: 29, clamps: [0.04, 0.41, 0.87] },
    );
  }
}
function rearBay(k, m, spec) {
  const { ferrari, p1, lambo, half: h } = spec;
  for (const s of sides) {
    const x = s * 361;
    if (ferrari) {
      hose(
        k,
        m,
        m.carbon,
        48,
        [
          [92 * s, 411, 411],
          [92 * s, 411, 455],
          [134 * s, 412, 478],
          [197 * s, 404, 470],
          [248 * s, 387, 420],
          [292 * s, 362, 312],
        ],
        { clamps: [0.04, 0.22, 0.82, 0.89] },
      );
      k.box(m.carbon, [s * 297, 339, 214], [129, 99, 235], 34);
      k.box(m.iron, [s * 297, 346, 216], [132, 9, 230], 4);
      for (let i = 0; i < 6; i++)
        k.box(m.black, [s * 297, 389, 142 + 25 * i], [87, 4, 9], 1);
    }
    if (p1) {
      k.box(m.carbon, [s * 346, 291, 30], [134, 74, 331], 17);
      for (let i = 0; i < 12; i++)
        k.box(m.iron, [s * 346, 328, -92 + i * 23], [106, 4, 9], 1);
      hose(
        k,
        m,
        m.black,
        33,
        [
          [s * 334, 302, 117],
          [s * 320, 319, 171],
          [s * 259, 344, 231],
          [s * 148, 351, 238],
          [s * 90, 358, 201],
        ],
        { clamps: [0.12, 0.66, 0.73, 0.94] },
      );
      k.box(m.alloy, [s * 274, 317, -246], [121, 67, 113], 14);
      for (let j = 0; j < 7; j++)
        k.box(m.zinc, [s * 275, 352, -285 + j * 13], [107, 11, 5], 2);
    }
    if (!lambo) {
      for (const dz of [-168, 58]) {
        k.box(m.iron, [x, 310, dz], [59, 13, 19], 3);
        for (const d of sides) k.bolt([x + d * 21, 319, dz], up, 4);
      }
      for (let i = 0; i < 3; i++) {
        const X = x + s * 11 * (i - 1);
        hose(
          k,
          m,
          i === 1 ? m.steel : m.rubber,
          4,
          [
            [X, 300, 282],
            [X, 318, 164],
            [X, 320, 0],
            [X, 319, -131],
            [X, 305, -253],
            [s * 258, 290, -h - 20],
          ],
          { clamps: [0.25, 0.71] },
        );
      }
    }
    const z = -h - 91;
    k.box(m.iron, [s * 251, 267, z], [184, 139, 119], 15);
    k.box(m.black, [s * 251, 334, z], [187, 17, 123], 7);
    k.box(m.alloy, [s * 251, 345, z], [151, 8, 94], 3);
    for (let i = -5; i <= 5; i++)
      k.box(m.steel, [s * 251 + 12 * i, 352, z], [5, 8, 79], 1);
    for (const d of sides) k.bolt([s * 251 + d * 82, 343, z], up, 5);
    if (s === (p1 ? -1 : 1) && !lambo) {
      for (let j = 0; j < 2; j++) {
        const X = s * (221 + j * 35);
        k.cyl(m.black, [X, 350, z - 45], 14, 24);
        k.cyl(m.orange, [X, 365, z - 45], 11, 11);
        hose(
          k,
          m,
          m.orange,
          8,
          [
            [X, 366, z - 45],
            [X, 383, z - 55],
            [s * (156 + j * 24), 380, z - 67],
            [s * (103 + j * 24), 348, z - 80],
            [s * (91 + j * 22), 188, z - 68],
          ],
          { clamps: [0.13, 0.48, 0.89] },
        );
      }
    } else {
      reservoir(k, m, s * 124, 346, z, 38);
      hose(
        k,
        m,
        m.rubber,
        10,
        [
          [s * 119, 293, z],
          [s * 52, 312, z - 47],
          [s * 69, 322, z + 61],
          [s * 113, 263, -h - 34],
        ],
        { bands: [0.31, 0.48] },
      );
    }
  }
}
export function installation(root, m, spec) {
  const k = kit(root, m);
  if (spec.inline) frontBay(k, m);
  else rearBay(k, m, spec);
  k.finish();
}
