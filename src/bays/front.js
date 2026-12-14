import { kit, up, tau, Z, X } from "../engine/parts.js";
import { sides, child, coolingFan, hose, filler } from "./hardware.js";

function radiator(body, m, fans) {
  const core = child(body, [0, 565, 1718], 0.265);
  const k = kit(core, m);
  k.box(m.black, [0, -44, 0], [698, 88, 452], 14);
  k.box(m.void, [0, 0, 0], [643, 10, 425], 5);
  for (let i = -76; i <= 76; i++)
    k.box(m.alloy, [i * 4.1, 6, 0], [1.35, 5, 414]);
  for (let i = -18; i <= 18; i++)
    k.box(m.steel, [0, 9, i * 11.2], [631, 2, 1.85]);
  for (const s of sides) {
    k.box(m.iron, [s * 334, 4, 0], [44, 65, 445], 12);
    k.box(m.alloy, [s * 313, 15, 0], [7, 23, 428], 2);
    k.box(m.black, [0, 14, s * 211], [660, 28, 23], 6);
    k.box(m.steel, [0, 29, s * 213], [623, 4, 5], 2);
    for (let i = -8; i <= 8; i++) {
      k.box(m.polymer, [s * 338, 29, 23 * i], [42, 19, 7], 2);
      if (i % 4 === 0) k.bolt([s * 334, 39, 23 * i], up, 4);
    }
    const x = s * 156;
    fans.push(coolingFan(core, m, [x, 32, 0], 145));
    for (const f of sides) {
      k.box(m.black, [x, 25, f * 179], [293, 13, 16], 4);
      for (const h of sides) {
        k.strut(
          m.polymer,
          [x + h * 83, 34, f * 123],
          [x + h * 126, 25, f * 184],
          8,
        );
        k.cyl(m.iron, [x + h * 125, 31, f * 179], 14, 16);
        k.bolt([x + h * 125, 39, f * 179], up, 5);
      }
    }
    const feed = k.pipe(
      m.rubber,
      6,
      [
        [x - 61, 31, -154],
        [x - 63, 26, -166],
        [x, 21, -192],
        [s * 264, 27, -195],
        [s * 313, 36, -159],
      ],
      20,
    );
    for (const t of [0.27, 0.6, 0.82]) k.band(m.steel, feed, t, 7, 6);
    k.box(m.polymer, [s * 322, 40, -142], [43, 31, 63], 5);
    k.box(m.black, [s * 322, 48, -115], [36, 25, 37], 4);
    k.box(m.red, [s * 322, 62, -122], [19, 5, 12], 1);
  }
  k.finish();
}

function strutMount(k, m, s) {
  const x = s * 472,
    z = 1142;
  for (const [mat, y, r, h] of [
    [m.black, 779, 64, 28],
    [m.iron, 794, 60, 11],
    [m.alloy, 801, 52, 5],
    [m.black, 806, 32, 9],
    [m.zinc, 811, 21, 6],
  ])
    k.cyl(mat, [x, y, z], r, h, undefined, 40);
  k.bolt([x, 814, z], up, 10);
  k.ring(m.steel, [x, 804, z], 54, 2);
  for (let j = 0; j < 3; j++) {
    const a = (tau * j) / 3;
    k.bolt([x + 42 * Math.sin(a), 805, z + 42 * Math.cos(a)], up, 5);
  }
}

// Service fuse board. The lid is a separate object hinged at its rear edge.
function fuseBoard(body, k, m) {
  const x = -132;
  k.box(m.iron, [x, 775, 1241], [264, 68, 176], 12);
  k.box(m.black, [x, 808, 1241], [257, 12, 169], 6);
  k.box(m.void, [x, 814, 1241], [242, 6, 149], 3);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 7; j++) {
      const px = x - 107 + j * 17,
        z = 1191 + i * 35;
      k.box(m.polymer, [px, 820, z], [16, 12, 32], 1);
      k.box(
        [m.teal, m.wire, m.gold, m.blue, m.red][(i + 2 * j) % 5],
        [px, 829, z],
        [11, 13, 26],
        2,
      );
      for (const s of sides) k.box(m.zinc, [px, 835, z + 7 * s], [5, 3, 3]);
    }
  }
  for (let j = 0; j < 3; j++) {
    const px = x + 31 + j * 34;
    k.box(m.brass, [px, 819, 1227], [30, 6, 97], 3);
    for (const z of [1205, 1252]) {
      k.box(m.polymer, [px, 827, z], [29, 18, 40], 3);
      k.box(m.black, [px, 837, z], [25, 3, 36], 1);
      for (let i = 0; i < 3; i++)
        k.box(m.alloy, [px, 839, z - 7 + i * 4], [15, 1, 1]);
    }
  }
  for (const s of sides) {
    k.box(m.iron, [x + s * 87, 821, 1297], [48, 14, 16], 2);
    k.bolt([x + s * 87, 828, 1297], up, 5, m.brass);
    k.cyl(m.alloy, [x + s * 78, 839, 1158], 7, 56, X);
  }
  const lid = child(body, [x, 839, 1158]);
  const panel = kit(lid, m);
  panel.box(m.black, [0, 6, 84], [269, 11, 176], 5);
  panel.box(m.polymer, [0, 12, 84], [240, 5, 142], 2);
  panel.box(m.black, [0, 15, 87], [145, 3, 65], 1);
  for (const s of sides) {
    panel.box(m.black, [130 * s, -10, 84], [8, 29, 171], 3);
    panel.box(m.black, [0, -10, 84 + 83 * s], [258, 28, 7], 3);
    panel.box(m.alloy, [s * 85, -10, 173], [29, 27, 8], 3);
    for (let i = 0; i < 4; i++)
      panel.box(m.black, [s * (83 + 10 * i), 16, 85], [5, 5, 120], 2);
  }
  for (const z of [18, 78, 146])
    panel.box(m.polymer, [0, -2, z], [237, 6, 5], 2);
  panel.finish();
  return lid;
}

function controlUnit(k, m) {
  k.box(m.iron, [144, 770, 1237], [231, 69, 169], 11);
  k.box(m.cast, [144, 804, 1237], [220, 12, 163], 5);
  k.box(m.alloy, [144, 815, 1237], [202, 12, 151], 4);
  for (let j = -9; j <= 9; j++) {
    k.box(m.zinc, [144 + j * 10, 822, 1237], [4, 13, 133], 1.8);
  }
  k.box(m.iron, [145, 828, 1237], [115, 4, 64], 2);
  for (const s of sides) {
    for (const f of sides) k.bolt([144 + 102 * s, 812, 1237 + f * 70], up, 5);
  }
  for (const x of [-202, -84, 84, 202]) {
    k.box(m.polymer, [x, 785, 1345], [91, 44, 54], 7);
    k.box(m.black, [x, 785, 1370], [76, 36, 22], 3);
    k.box(m.iron, [x, 809, 1345], [64, 8, 39], 3);
    k.box(m.wire, [x, 815, 1354], [36, 5, 14], 2);
    for (let i = -3; i <= 3; i++) {
      k.cyl(m.black, [x + 9 * i, 788, 1380], 4.5, 8, Z, 10);
      const s = Math.sign(x);
      k.pipe(
        [m.wire, m.black, m.teal, m.rubber, m.gold, m.blue, m.black][i + 3],
        2.7,
        [
          [x + 9 * i, 788, 1383],
          [x + 9 * i, 782, 1399],
          [x + 28 * s + i * 6, 772, 1414 + i * 3],
          [x + 53 * s + i * 3, 760, 1415 + i * 3],
        ],
        12,
        7,
      );
    }
  }
  // Main sheathed loom, branching to the two fan controllers.
  const trunk = k.pipe(
    m.rubber,
    15,
    [
      [-345, 754, 1365],
      [-250, 760, 1410],
      [0, 759, 1419],
      [250, 760, 1410],
      [345, 754, 1365],
    ],
    42,
    14,
  );
  for (let i = 1; i < 96; i++) k.band(m.black, trunk, i / 96, 16.6, 4, 14);
  for (const t of [0.12, 0.26, 0.49, 0.73, 0.89])
    k.band(m.alloy, trunk, t, 18, 11);
  k.pipe(
    m.wire,
    5.3,
    [
      [-326, 756, 1369],
      [-246, 764, 1426],
      [0, 763, 1438],
      [253, 764, 1426],
      [326, 756, 1369],
    ],
    34,
  );
  k.pipe(
    m.black,
    5.6,
    [
      [-326, 749, 1369],
      [-246, 751, 1426],
      [0, 751, 1438],
      [253, 751, 1426],
      [326, 749, 1369],
    ],
    34,
  );
  for (let j = -2; j <= 2; j++) {
    k.box(m.iron, [j * 110, 775, 1422 - Math.abs(j) * 4], [12, 7, 48], 2);
    k.bolt([j * 110, 778, 1437 - Math.abs(j) * 4], up, 3.8);
  }
}

export function frontBay(body, lid, m, fans) {
  radiator(body, m, fans);
  const k = kit(body, m);
  const fuse = fuseBoard(body, k, m);
  controlUnit(k, m);
  for (const s of sides) {
    const p = (x, y, z) => [s * x, y, z];
    strutMount(k, m, s);
    k.box(m.polymer, p(347, 773, 1211), [121, 48, 207], 16);
    k.box(m.black, p(347, 796, 1211), [104, 19, 197], 8);
    k.box(m.iron, p(348, 787, 1340), [94, 38, 79], 7);
    for (let i = 0; i < 6; i++)
      k.box(m.black, p(348, 807, 1314 + i * 10), [83, 8, 5], 2);
    if (s < 0) {
      k.cyl(m.alloy, p(341, 793, 1182), 49, 38);
      filler(k, m, p(341, 820, 1182), 37, m.blue);
    } else {
      k.box(m.red, p(345, 810, 1176), [81, 29, 71], 9);
      for (const rot of [0, Math.PI / 2])
        k.box(m.zinc, p(345, 826, 1176), [32, 3, 6], 1, [0, rot, 0]);
      k.pipe(m.wire, 7, [
        p(306, 804, 1178),
        p(285, 813, 1181),
        p(278, 808, 1298),
        p(307, 792, 1325),
      ]);
    }
    k.pipe(m.iron, 17, [
      p(466, 774, 1175),
      p(486, 770, 1297),
      p(443, 727, 1460),
      p(417, 695, 1593),
    ]);
    k.box(m.black, p(421, 677, 1565), [107, 30, 310], 14, [0.24, 0, 0]);
    for (const z of [1260, 1360, 1460]) {
      const y = 775 - (z - 1240) * 0.204;
      k.box(m.polymer, p(460, y, z), [81, 27, 51], 8);
      k.bolt(p(473, y + 14, z), up, 6);
    }
    hose(
      k,
      m,
      [
        p(343, 630, 1543),
        p(349, 703, 1511),
        p(342, 756, 1448),
        p(324, 775, 1387),
        p(323, 775, 1354),
      ],
      21,
      [[0.34, 0.68]],
    );
    k.cyl(m.cast, p(326, 642, 1546), 27, 28);
    k.cyl(m.steel, p(326, 657, 1546), 28, 7);
    for (let j = 0; j < 2; j++) {
      const pipe = k.pipe(
        j ? m.steel : m.alloy,
        7,
        [
          p(334, 564, 1838 + j * 27),
          p(363 + j * 15, 648, 1766),
          p(404 + j * 16, 711, 1580),
          p(414 + j * 14, 746, 1449),
          p(410 + j * 14, 774, 1304),
          p(442, 788, 1170),
        ],
        38,
      );
      for (const t of [0.09, 0.31, 0.49, 0.72, 0.94])
        k.band(m.zinc, pipe, t, 10, 12, 12);
    }
    for (let i = 0; i < 5; i++) {
      const c = [m.rubber, m.wire, m.teal, m.gold, m.black][i];
      k.pipe(
        c,
        3,
        [
          p(355 + 7 * i, 782, 1370),
          p(367 + 6 * i, 767, 1411),
          p(364 + 6 * i, 719, 1500),
          p(354 + 6 * i, 699, 1568),
          p(315 + i * 5, 652, 1592),
        ],
        26,
        8,
      );
    }
    for (const [x, y, z] of [
      [377, 756, 1430],
      [370, 712, 1527],
      [352, 690, 1573],
    ]) {
      k.box(m.black, p(x, y, z), [47, 14, 13], 3, [0.49, 0, 0]);
      k.bolt(p(x, y + 6, z), up, 3);
    }
    k.box(m.black, p(326, 645, 1599), [42, 30, 51], 4);
    k.box(m.wire, p(326, 660, 1602), [21, 4, 12], 2);
    k.box(m.iron, p(493, 773, 1323), [49, 29, 102], 8);
    for (const f of sides) k.bolt(p(493, 787, 1323 + f * 31), up, 6);
  }
  k.box(m.iron, [0, 677, 1466], [589, 48, 40], 6);
  for (let i = -3; i <= 3; i++) {
    k.box(m.black, [82 * i, 700, 1466], [61, 7, 20], 3);
    for (const f of sides) k.bolt([82 * i + 24 * f, 703, 1466], up, 3.8);
  }
  // Radiator support and hood catch
  k.box(m.polymer, [0, 576, 1970], [651, 42, 60], 13);
  k.box(m.iron, [0, 594, 1976], [623, 8, 29], 4);
  for (let j = -3; j <= 3; j++) k.bolt([j * 90, 599, 1976], up, 5);
  k.box(m.black, [0, 601, 1975], [127, 23, 63], 7);
  k.box(m.zinc, [0, 613, 1975], [93, 6, 37], 3);
  k.box(m.void, [0, 617, 1975], [47, 3, 19], 1);
  for (const s of sides) k.bolt([36 * s, 616, 1975], up, 5);
  k.finish();
  const brace = kit(lid, m);
  for (const s of sides) {
    const p = (x, y, z) => [s * x, y, z];
    brace.pipe(
      m.black,
      13,
      [
        p(467, -42, 268),
        p(482, -66, 442),
        p(447, -108, 637),
        p(389, -154, 829),
        p(340, -205, 1010),
        p(181, -231, 1085),
        p(0, -236, 1097),
      ],
      38,
    );
    brace.pipe(
      m.polymer,
      12,
      [
        p(460, -46, 337),
        p(324, -49, 396),
        p(165, -52, 451),
        p(78, -84, 630),
        p(67, -135, 835),
        p(119, -213, 1064),
      ],
      32,
    );
    brace.box(m.iron, p(450, -82, 518), [58, 20, 107], 7, [0.19, 0, 0]);
    for (const f of sides) brace.bolt(p(450, -95, 518 + 32 * f), [0, -1, 0], 5);
  }
  brace.pipe(
    m.black,
    11,
    [
      [-461, -44, 291],
      [-246, -20, 297],
      [0, -14, 303],
      [246, -20, 297],
      [461, -44, 291],
    ],
    24,
  );
  brace.pipe(m.steel, 7, [
    [-30, -242, 1126],
    [-26, -276, 1126],
    [26, -276, 1126],
    [30, -242, 1126],
  ]);
  brace.finish();
  return fuse;
}
