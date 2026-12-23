import { casting } from "./foundry.js";
import * as T from "three";

import { kit, X, Z, up, front, tau } from "./parts.js";
import { banks, cylinders, boreZ } from "./rotating.js";

export function induction(k, m, s, upper, cover, shutters) {
  const axis = [s, 0, 0];
  const p = (x, y, z) => [s * x, y, z];
  // Twin long plenums with a moulded seam, cover ribs and mounting ears.
  casting(upper, m, "porsche", m.black, p(112, 279, 0), 146, 142, 475);
  upper.box(m.polymer, p(112, 294, 0), [150, 10, 465], 5);
  upper.box(m.polymer, p(112, 343, 0), [106, 20, 414], 10);
  upper.box(m.black, p(112, 353, 0), [63, 6, 371], 3);
  for (const f of banks) {
    for (let i = 0; i < 3; i++)
      upper.box(
        i === 0 ? m.alloy : m.black,
        p(112 + f * (34 + i * 6), 353, 0),
        [3, 5, 377 - 17 * i],
        1.5,
      );
    for (const z of [-174, -71, 71, 174]) {
      upper.cyl(m.black, p(112 + f * 74, 292, z), 11, 23, undefined, 16);
      upper.bolt(p(112 + f * 74, 304, z), up, 4);
    }
  }
  for (const j of cylinders) {
    const z = boreZ(s, j);
    // Spring clips and clamp screws on the removable intake boots.
    for (const offset of [-1, 1]) {
      const clampZ = z + offset * 30;
      upper.box(m.alloy, p(303, 217, clampZ), [15, 11, 14], 2);
      upper.cyl(m.chrome, p(307, 217, clampZ), 3.7, 23, Z, 12);
      upper.bolt(p(307, 217, clampZ - 12), front, 3.8);
    }
    const runner = upper.pipe(
      m.polymer,
      44,
      [
        p(141, 279, z * 0.92),
        p(205, 278, z * 0.96),
        p(248, 257, z),
        p(266, 213, z),
        p(266, 195, z),
      ],
      24,
      26,
    );
    for (const [t, r, d, mat] of [
      [0.273, 47, 7, m.black],
      [0.32, 48, 9, m.steel],
      [0.378, 47, 6, m.black],
      [0.73, 46, 6, m.black],
      [0.796, 46, 10, m.steel],
    ])
      upper.band(mat, runner, t, r, d, 32);
    for (const f of banks)
      upper.pipe(
        m.black,
        2.1,
        [
          p(174, 314, z * 0.92 + f * 26),
          p(223, 310, z * 0.97 + f * 26),
          p(268, 287, z + f * 26),
          p(297, 244, z + f * 26),
          p(302, 204, z + f * 26),
        ],
        18,
        8,
      );
    // Individual throttle body. Turn the bore, flange and lip as one
    // hollow casting so the plate can be viewed from above at any angle.
    const profile = [
      [34, 134],
      [48, 134],
      [48, 143],
      [51, 143],
      [51, 149],
      [47, 149],
      [47, 184],
      [51, 184],
      [51, 189],
      [48, 189],
      [48, 192],
      [52, 192],
      [52, 197],
      [50, 199],
      [43, 199],
      [39, 195],
      [34, 183],
      [34, 134],
    ];
    k.add(
      m.cast,
      new T.LatheGeometry(
        profile.map((a) => new T.Vector2(...a)),
        52,
      ),
      p(266, 0, z),
    );
    k.ring(m.chrome, p(266, 198, z), 48, 1.75, up, 48);
    k.ring(m.rubber, p(266, 198, z), 43, 1.3, up, 48);
    k.ring(m.alloy, p(266, 143, z), 50, 1.5, up, 42);
    k.cyl(m.void, p(266, 139, z), 34, 2, undefined, 40);
    for (const h of [-1, 1]) {
      k.box(m.alloy, p(225, 163, z + h * 27), [16, 55, 12], 3);
      k.bolt(p(225, 191, z + 27 * h), up, 4);
    }
    const shutter = new T.Group();
    shutter.name = "Throttle plate";
    shutter.position.set(...p(266, 171, z));
    cover.add(shutter);
    shutters.push(shutter);
    const leaf = kit(shutter, m);
    leaf.cyl(m.brass, [0, 0, 0], 33.6, 1.6, undefined, 48);
    leaf.cyl(m.steel, [0, 1.2, 0], 3.3, 121, X, 18);
    leaf.ring(m.bronze, [0, 0.7, 0], 32.4, 0.5, up, 44);
    for (const f of banks) {
      leaf.bolt([f * 14, 3.5, 0], up, 2.7);
      leaf.box(m.iron, [f * 14, 6.48, 0], [3.3, 0.28, 0.62]);
    }
    leaf.finish();
    // Shaft bearing and torsion spring across the inboard boss.
    k.cyl(m.iron, p(212, 171, z), 10, 14, X, 20);
    const helix = Array.from({ length: 73 }, (_, i) =>
      p(
        218 - i * 0.182,
        171 + 11 * Math.cos((i * tau) / 12),
        z + 11 * Math.sin((i * tau) / 12),
      ),
    );
    k.pipe(m.bronze, 1, helix, 72, 6);
    k.cyl(m.steel, p(204, 171, z), 13, 3, X, 20);
    k.bolt(p(202, 171, z), [-s, 0, 0], 6);
    k.box(m.alloy, p(266, 131, z), [118, 13, 119], 5);
    for (const f of banks) {
      k.bolt(p(313, 139, z + f * 48), up, 5);
      k.box(m.cast, p(311, 167, z + f * 23), [25, 47, 6], 2);
    }
    k.cyl(m.steel, p(320, 171, z), 11, 17, X);
    k.cyl(m.iron, p(333, 171, z), 17, 16, X);
    k.bolt(p(342, 171, z), axis, 7);
    k.cyl(m.brass, p(328, 194, z + 38), 10, 35, undefined, 6);
    k.box(m.black, p(342, 199, z + 38), [28, 18, 17], 3);
    k.box(m.wire, p(349, 208, z + 38), [9, 4, 12], 1);
    for (let i = -1; i < 2; i++)
      k.pipe(
        [m.teal, m.rubber, m.wire][i + 1],
        1.85,
        [
          p(354, 200 + i * 4, z + 38),
          p(369, 198 + i * 4, z + 35),
          p(380, 177 + i * 4, z + 20),
          p(387, 150, z + 6),
        ],
        10,
        8,
      );
  }
  k.cyl(m.steel, p(328, 212, 15), 10, 455, Z, 24);
  for (const z of [-201, -101, 36, 174, 232])
    k.cyl(m.zinc, p(328, 212, z), 14, 12, Z, 6);
  for (const z of [-106, 31, 170]) {
    k.box(m.alloy, p(326, 182, z), [14, 67, 13], 3);
    k.bolt(p(326, 218, z), up, 5);
  }
  k.pipe(
    m.steel,
    5,
    pair(
      [
        [328, 212, 240],
        [322, 208, 261],
        [289, 197, 275],
        [234, 166, 273],
        [209, 117, 218],
      ],
      s,
    ),
  );
  const hose = k.pipe(
    m.rubber,
    10,
    pair(
      [
        [328, 212, -211],
        [326, 212, -245],
        [306, 210, -261],
        [241, 203, -248],
        [211, 177, -192],
        [210, 125, -170],
      ],
      s,
    ),
    24,
    14,
  );
  for (const t of [0.045, 0.12, 0.87, 0.936]) k.band(m.zinc, hose, t, 12, 9);
  // Braided coolant line with crimp collars, routed around the chain case.
  const water = k.pipe(
    m.rubber,
    19,
    pair(
      [
        [193, -87, -245],
        [208, -89, -294],
        [283, -77, -319],
        [345, -44, -334],
        [384, 8, -302],
        [376, 78, -252],
        [353, 99, -221],
      ],
      s,
    ),
    36,
    18,
  );
  // Helical braid over the exposed flexible section of the return hose.
  const frame = water.computeFrenetFrames(108, false);
  for (const d of banks)
    for (let j = 0; j < 9; j++) {
      const strand = [];
      for (let n = 32; n <= 72; n++) {
        const angle = (j * tau) / 9 + d * n * 0.37;
        strand.push(
          water
            .getPointAt(n / 108)
            .addScaledVector(frame.normals[n], 19 * Math.cos(angle))
            .addScaledVector(frame.binormals[n], 19 * Math.sin(angle))
            .toArray(),
        );
      }
      k.pipe(d === 1 ? m.iron : m.alloy, 0.72, strand, 48, 5);
    }
  for (const t of [0.06, 0.115, 0.27, 0.69, 0.92, 0.96])
    k.band(m.steel, water, t, 22, 11, 24);
  for (let i = 0; i < 8; i++) k.band(m.polymer, water, 0.38 + i * 0.024, 20, 4);
  const breather = k.pipe(
    m.black,
    13,
    pair(
      [
        [110, 254, 205],
        [126, 265, 264],
        [206, 245, 272],
        [270, 213, 260],
        [341, 182, 262],
        [351, 104, 228],
      ],
      s,
    ),
    32,
    14,
  );
  for (let i = 0; i < 29; i++)
    k.band(m.polymer, breather, 0.16 + 0.021 * i, 14.5, 4, 16);
  for (const t of [0.092, 0.82]) k.band(m.steel, breather, t, 16, 11);
  for (const z of [-192, -120, 120, 192]) {
    k.box(m.cast, p(180, 146, z), [40, 59, 13], 5);
    k.strut(m.zinc, p(189, 162, z), p(117, 235, z), 8);
    k.bolt(p(201, 162, z), axis, 6);
  }
}
function pair(points, s) {
  return points.map(([x, y, z]) => [x * s, y, z]);
}

export function throttle(k, m, butterfly) {
  for (const z of [-153, 0, 151]) {
    k.cyl(m.black, [0, 278, z], 51, 175, X, 36);
    for (const s of banks) {
      k.cyl(m.polymer, [s * 36, 278, z], 54, 11, X, 36);
      k.cyl(m.steel, [s * 27, 278, z], 53, 7, X, 36);
    }
  }
  k.cyl(m.polymer, [0, 277, -197], 61, 110, Z, 48);
  k.box(m.black, [0, 272, -203], [252, 90, 78], 33);
  for (const [z, r, d, mat] of [
    [-238, 65, 12, m.rubber],
    [-250, 64, 9, m.steel],
  ])
    k.cyl(mat, [0, 277, z], r, d, Z, 48);
  k.cyl(m.void, [0, 277, -255], 55, 2, Z, 56);
  // Revolve an open bore so the throttle plate can pivot inside the casting.
  const profile = [
    [52, -255],
    [52, -332],
    [54, -335],
    [64, -335],
    [66, -332],
    [66, -327],
    [63, -326],
    [63, -288],
    [68, -287],
    [68, -277],
    [61, -276],
    [61, -255],
    [52, -255],
  ];
  const barrel = new T.LatheGeometry(
    profile.map(([r, z]) => new T.Vector2(r, z)),
    64,
  );
  k.add(m.zinc, barrel, [0, 277, 0], Z);
  k.ring(m.chrome, [0, 277, -336], 57, 3, front, 64);
  k.ring(m.steel, [0, 277, -315], 64, 3, front, 64);
  butterfly.cyl(m.bronze, [0, 0, 0], 51, 2, Z, 56);
  butterfly.strut(m.steel, [-54, 0, -2], [54, 0, -2], 5, 20);
  for (const s of banks) {
    butterfly.bolt([s * 22, 0, -7], front, 4);
    k.cyl(m.cast, [s * 71, 277, -301], 18, 30, X);
    for (const f of banks) {
      k.cyl(m.cast, [s * 50, 277 + f * 49, -301], 10, 52, Z, 16);
      k.bolt([s * 50, 277 + f * 49, -327], front, 5);
    }
  }
  k.box(m.black, [105, 259, -299], [57, 81, 52], 10);
  for (let i = 0; i < 5; i++)
    k.box(m.polymer, [106, 237 + i * 11, -325], [44, 3, 4]);
  k.pipe(m.rubber, 7, [
    [125, 285, -298],
    [163, 291, -297],
    [191, 269, -282],
    [211, 220, -232],
    [231, 166, -199],
  ]);
  // Twin locking tabs, actuator socket and individually terminated wires.
  k.box(m.polymer, [143, 278, -300], [28, 36, 29], 4);
  k.box(m.red, [146, 296, -300], [14, 5, 23], 1);
  for (const d of [-1, 1]) {
    k.box(m.iron, [132, 278, -300 + d * 15], [35, 6, 4], 1);
    k.bolt([131, 278 + d * 28, -325], front, 3.5);
  }
  for (let i = -2; i <= 2; i++) {
    k.cyl(m.black, [159, 279 + i * 5, -301], 2.4, 12, X, 9);
    k.pipe(
      [m.rubber, m.wire, m.teal, m.brass, m.black][i + 2],
      1.6,
      [
        [164, 279 + i * 5, -301],
        [179, 279 + i * 4, -299],
        [193, 266 + i * 3, -289],
        [202, 243, -261],
      ],
      12,
      7,
    );
  }
  // Oil filler and cartridge cap
  for (const s of banks) {
    const x = s * 186,
      z = s * 100;
    k.cyl(m.cast, [x, 171, z], 38, 104);
    k.cyl(m.iron, [x, 227, z], 36, 37);
    k.cyl(m.black, [x, 249, z], 41, 15);
    k.cyl(s < 0 ? m.gold : m.polymer, [x, 263, z], 37, 16, undefined, 32);
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16;
      k.box(
        s < 0 ? m.gold : m.polymer,
        [x + 36 * Math.cos(a), 262, z + 36 * Math.sin(a)],
        [6, 15, 5],
        1,
        [0, -a, 0],
      );
    }
    if (s < 0) {
      k.cyl(m.black, [x, 272, z], 28, 3);
      k.box(m.gold, [x, 276, z], [14, 8, 52], 3);
    } else k.cyl(m.alloy, [x, 278, z], 18, 14, undefined, 6);
  }
}
