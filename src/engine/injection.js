import { X, Z, up } from "./parts.js";
import { banks, cylinders, boreZ } from "./rotating.js";
import { sparkPlug } from "./ignition.js";

export function injection(shell, fixed, m) {
  for (const s of banks) {
    const p = (x, y, z) => [s * x, y, z],
      axis = [s, 0, 0];
    for (const j of cylinders) {
      const z = boreZ(s, j);
      sparkPlug(fixed, m, 235, z, s);
      shell.cyl(m.rubber, p(370, 0, z), 10, 154, X);
      // Direct injector body, nose, seals and inlet union below the rail.
      const injector = shell.pipe(m.steel, 6, [
        p(248, 35, z + 37),
        p(275, 94, z + 38),
        p(322, 181, z + 38),
      ]);
      for (const [t, r, d, mat] of [
        [0.04, 7, 3, m.brass],
        [0.12, 8, 7, m.iron],
        [0.28, 9, 19, m.zinc],
        [0.68, 10, 44, m.steel],
        [0.83, 11, 5, m.teal],
        [0.92, 11, 16, m.alloy],
      ])
        shell.band(mat, injector, t, r, d);
      for (const [y, r, d, mat] of [
        [183, 12, 5, m.steel],
        [207, 11, 5, m.chrome],
        [213, 13, 9, m.zinc],
      ])
        shell.cyl(mat, p(328, y, z + 38), r, d, y === 213 ? Z : undefined, 16);
      shell.box(m.polymer, p(359, 198, z + 38), [12, 15, 17], 2);
      for (const off of [-6, 6])
        shell.box(m.steel, p(357, 206, z + 38 + off), [9, 2, 2]);
      const sleeve = shell.pipe(m.black, 6, [
        p(374, 193, z + 31),
        p(380, 177, z + 20),
        p(387, 150, z + 6),
      ]);
      for (let i = 1; i < 11; i++)
        shell.band(m.polymer, sleeve, i / 11, 7, 2.4, 12);
    }
    // Cam-end pump mounting flange, regulator, formed pressure line and feed.
    const z = -191;
    shell.box(m.alloy, p(388, 111, z), [93, 28, 80], 8);
    for (const d of banks) shell.bolt(p(425, 125, z + 25 * d), up, 6);
    for (const [y, r, d, mat, n] of [
      [144, 29, 48, m.cast, 24],
      [166, 31, 7, m.steel, 32],
      [181, 25, 26, m.zinc, 32],
      [194, 24, 3, m.chrome, 32],
      [200, 15, 10, m.alloy, 6],
      [214, 12, 18, m.black, 20],
      [223, 13, 4, m.polymer, 20],
    ])
      shell.cyl(mat, p(403, y, z), r, d, undefined, n);
    shell.box(m.black, p(420, 213, z), [29, 16, 20], 3);
    shell.box(m.red, p(430, 222, z), [7, 3, 12], 1);
    for (const d of banks)
      shell.pipe(d === 1 ? m.teal : m.rubber, 1.8, [
        p(434, 213, z + 3 * d),
        p(453, 207, z + 4 * d),
        p(456, 180, z + 18 + 4 * d),
        p(421, 164, z + 55),
        p(389, 153, z + 77),
      ]);
    const tube = shell.pipe(
      m.chrome,
      4.2,
      [
        p(380, 180, z),
        p(361, 180, z),
        p(351, 189, z),
        p(351, 223, z),
        p(345, 237, z),
        p(330, 235, z),
        p(328, 212, z),
      ],
      32,
      12,
    );
    for (const t of [0.046, 0.87]) shell.band(m.steel, tube, t, 9.5, 12, 6);
    for (const t of [0.123, 0.782]) shell.band(m.brass, tube, t, 6, 4);
    const feed = shell.pipe(
      m.rubber,
      7,
      [
        p(403, 151, z - 20),
        p(403, 153, -247),
        p(380, 157, -269),
        p(303, 153, -272),
        p(262, 100, -261),
        p(238, 65, -211),
      ],
      32,
    );
    for (const t of [0.07, 0.18, 0.66, 0.89])
      shell.band(m.steel, feed, t, 9, 9);
    for (const [x, r, d, mat, n] of [
      [342, 10, 16, m.steel, 12],
      [355, 13, 11, m.brass, 6],
      [367, 11, 14, m.chrome, 20],
      [382, 12, 16, m.black, 20],
    ])
      shell.cyl(mat, p(x, 212, 131), r, d, X, n);
    shell.box(m.polymer, p(399, 212, 131), [23, 21, 22], 4);
    shell.box(m.red, p(399, 223, 131), [13, 3, 10], 1);
    for (let i = -1; i <= 1; i++)
      shell.pipe([m.wire, m.teal, m.black][i + 1], 1.8, [
        p(408, 212, 131 + 4 * i),
        p(425, 207, 132 + 4 * i),
        p(428, 189, 139 + 5 * i),
        p(412, 165, 152 + 4 * i),
        p(391, 149, 157 + 4 * i),
      ]);
  }
}
