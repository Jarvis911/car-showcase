import { lead } from "./foundry.js";
import * as T from "three";
import { banks, cylinders, boreZ } from "./rotating.js";
import { front, up, tau, X, Z } from "./parts.js";

export function lowerCase(k, m, exhaust) {
  k.box(m.cast, [0, -133, 0], [338, 54, 470], 21);
  k.box(m.iron, [0, -165, 0], [340, 14, 464], 6);
  k.box(m.alloy, [0, -191, 0], [303, 52, 424], 18);
  k.box(m.cast, [0, -219, 0], [253, 9, 404], 4);
  for (let i = -6; i <= 6; i++)
    k.box(m.zinc, [i * 19, -225, 0], [5, 9, 364], 2);
  k.cyl(m.alloy, [0, -227, -129], 28, 16);
  k.cyl(m.brass, [0, -236, -129], 13, 9, undefined, 6);
  for (const s of banks) {
    k.box(m.cast, [s * 224, -107, 0], [211, 50, 470], 14);
    for (let i = -3; i <= 3; i++) {
      k.bolt([s * 156, -172, 64 * i], [0, -1, 0], 6);
      k.bolt([s * 125, -105, 64 * i], up, 5);
    }
    for (const j of cylinders) {
      const z = boreZ(s, j);
      // Lower semicircle of the wet liner, including the machined section face.
      for (const [mat, r, d] of [
        [m.cast, 68, 142],
        [m.alloy, 63, 148],
        [m.chrome, 52, 151],
      ]) {
        const wall = new T.CylinderGeometry(
          r,
          r,
          d,
          36,
          1,
          true,
          Math.PI,
          Math.PI,
        );
        if (r === 52) {
          const ix = wall.index.array;
          for (let i = 0; i < ix.length; i += 3)
            [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
          for (let i = 0; i < wall.attributes.normal.array.length; i++)
            wall.attributes.normal.array[i] *= -1;
        }
        k.add(mat, wall, [s * 170, 0, z], [0, 0, Math.PI / 2]);
      }
      for (const f of banks) {
        k.box(m.zinc, [s * 170, -3, z + f * 60], [145, 6, 16], 2);
        for (const x of [113, 215])
          k.cyl(m.iron, [s * x, 0, z + f * 60], 4, 2, undefined, 12);
        k.add(
          m.zinc,
          new T.RingGeometry(52, 68, 36, 1, Math.PI, Math.PI),
          [s * 170 + f * 71, 0, z],
          [0, (f * Math.PI) / 2, 0],
        );
      }
      k.box(m.cast, [s * 216, -79, z], [197, 30, 111], 9);
      for (const f of banks) {
        k.box(m.cast, [s * 178, -52, z + 58 * f], [158, 73, 11], 5);
        k.cyl(m.cast, [s * 128, -45, z + 58 * f], 11, 84, undefined, 16);
        k.bolt([s * 128, -3, z + 58 * f], up, 5);
      }
      k.box(m.alloy, [s * 291, -66, z], [91, 33, 120], 8);
      k.box(m.zinc, [s * 289, -49, z], [80, 5, 114], 2);
      for (const f of banks) {
        k.cyl(m.steel, [s * 292, -46, z + f * 23], 17, 3);
        k.cyl(m.iron, [s * 292, -44, z + f * 23], 13, 2);
      }
      // Separate primary paths into a triangular three-into-one collector
      const track = 276 + 58 * j,
        end = 260 + 26 * j;
      exhaust.cyl(m.iron, [s * 295, -135, z], 39, 13);
      exhaust.cyl(m.zinc, [s * 295, -144, z], 34, 8);
      for (const f of banks)
        exhaust.bolt([s * 295, -143, z + f * 36], [0, -1, 0], 5, m.brass);
      const path = exhaust.pipe(
        m.exhaust,
        24,
        [
          [s * 295, -145, z],
          [s * 294, -177, z],
          [s * track, -227, z - 45],
          [s * track, -242, z - 111],
          [s * end, -226 - (j === 0 ? 42 : 0), -315],
        ],
        32,
        22,
      );
      for (const t of [0.04, 0.24, 0.71, 0.91]) {
        exhaust.band(m.weld, path, t, 24.6, 10);
        exhaust.band(m.bronze, path, t, 25.5, 4);
        exhaust.band(m.blue, path, t + 0.019, 24.3, 3);
      }
    }
    exhaust.cyl(m.exhaust, [s * 258, -238, -331], 38, 64, Z, 48, 54);
    exhaust.ring(m.weld, [s * 258, -238, -300], 53, 2, front, 48);
    exhaust.cyl(m.alloy, [s * 258, -238, -365], 47, 13, Z, 8);
    for (const u of [-1, 1]) {
      exhaust.box(m.steel, [s * 258 + u * 45, -238, -365], [21, 25, 13], 4);
      exhaust.bolt([s * 258 + u * 47, -238, -372], front, 6, m.brass);
    }
    exhaust.cyl(m.exhaust, [s * 258, -238, -373], 38, 45, Z, 48);
    for (const z of [-356, -387, -395])
      exhaust.ring(m.steel, [s * 258, -238, z], 39, 3, front, 42);
    exhaust.cyl(m.void, [s * 258, -238, -396], 35, 2, Z, 48);
    exhaust.ring(m.alloy, [s * 258, -238, -397], 34, 2, front);
    exhaust.cyl(m.brass, [s * 258, -188, -323], 11, 23, undefined, 6);
    exhaust.cyl(m.steel, [s * 258, -169, -323], 7, 22);
    exhaust.pipe(m.rubber, 3.7, [
      [s * 258, -158, -323],
      [s * 287, -133, -319],
      [s * 293, -117, -260],
      [s * 292, -94, -202],
    ]);
  }
}

export function casework(k, m, s) {
  const axis = [s, 0, 0];
  const face = [
    [0, -105],
    [60, -123],
    [206, -118],
    [233, -141],
    [340, -134],
    [372, -101],
    [380, -60],
    [376, 68],
    [351, 117],
    [307, 125],
    [240, 115],
    [162, 126],
    [102, 150],
    [39, 146],
    [0, 97],
  ].map(([x, y]) => [x * s, y]);
  k.plate(m.cast, face, [0, 0, 0], 467, 4);
  for (const f of banks) {
    const dir = [0, 0, f];
    k.plate(m.iron, face, [0, 0, f * 239], 3, 1);
    k.plate(m.zinc, face, [0, 0, f * 249], 12, 2);
    k.cyl(m.cast, [s * 300, 0, f * 253], 96, 22, Z, 36);
    for (const y of [-69, 69]) {
      k.cyl(m.zinc, [s * 312, y, f * 263], 49, 15, Z, 44);
      k.cyl(m.alloy, [s * 312, y, f * 272], 34, 6, Z, 40);
      k.cyl(m.iron, [s * 312, y, f * 276], 28, 6, Z);
      k.cyl(m.steel, [s * 312, y, f * 280], 18, 8, Z);
      k.cyl(m.cast, [s * 312, y, f * 289], 12, 13, Z, 6);
      k.cyl(m.black, [s * 312, y, f * 298], 10, 10, Z, 12);
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5;
        k.bolt(
          [s * (312 + 41 * Math.cos(a)), y + 41 * Math.sin(a), f * 270],
          dir,
          4.5,
        );
      }
    }
    for (const [x, y] of [
      [32, -90],
      [74, -104],
      [141, -103],
      [199, -105],
      [233, -128],
      [342, -119],
      [364, -73],
      [363, 0],
      [361, 76],
      [330, 111],
      [274, 106],
      [216, 110],
      [139, 117],
      [81, 131],
      [19, 107],
      [239, -2],
      [192, -55],
      [145, 30],
    ]) {
      k.cyl(m.cast, [s * x, y, f * 255], 11, 17, Z, 16);
      k.bolt([s * x, y, f * 264], dir, 6);
    }
    for (const [x1, y1, x2, y2] of [
      [40, -66, 141, -103],
      [106, -96, 145, 30],
      [140, 20, 199, -105],
      [188, -57, 239, -2],
      [245, 0, 269, 99],
      [252, 25, 124, 82],
      [145, 30, 140, 119],
      [56, 56, 86, 131],
      [85, -46, 140, 30],
      [78, 6, 241, 0],
      [200, -105, 265, -80],
      [199, 0, 216, 110],
    ]) {
      k.strut(m.cast, [s * x1, y1, f * 255], [s * x2, y2, f * 255], 5, 8);
    }
    for (const z of [248, 273, 282])
      k.cyl(m.alloy, [s * 91, -55, f * z], 22, 13, Z, 18);
  }
  for (const x of [204, 217, 335, 357])
    k.box(m.zinc, [s * x, 0, 0], [7, 261, 486], 3);
  k.box(m.iron, [s * 373, 0, 0], [16, 257, 492], 7);
  // Scalloped cam housing and the two longitudinal cam journals.
  for (const y of [-72, 72]) {
    k.cyl(m.alloy, [s * 376, y, 0], 56, 481, Z, 36);
    k.cyl(m.cast, [s * 391, y, 0], 47, 467, Z, 36);
    for (const z of [-238, 238]) k.cyl(m.alloy, [s * 388, y, z], 39, 19, Z);
    for (const z of [-210, -133, -62, 62, 133, 210]) {
      k.cyl(m.zinc, [s * 391, y, z], 49, 6, Z, 28);
      k.cyl(m.cast, [s * 426, y * 1.32, z], 12, 27, X, 16);
      k.bolt([s * 440, y * 1.32, z], axis, 6);
    }
    for (const h of [-1, 1])
      k.box(m.zinc, [s * 436, y + 13 * h, 0], [4, 4, 434], 1.5);
  }
  k.box(m.cast, [s * 399, 0, 0], [53, 109, 474], 12);
}
export function ignitionCover(k, m, s) {
  const axis = [s, 0, 0];
  k.box(m.iron, [s * 426, 0, 0], [20, 95, 460], 8);
  k.box(m.polymer, [s * 438, 0, 0], [8, 74, 449], 4);
  for (const j of cylinders) {
    const z = boreZ(s, j);
    for (const f of banks) k.bolt([s * 443, f * 28, z + 40], axis, 5);
    k.cyl(m.rubber, [s * 444, 0, z], 32, 18, X);
    k.cyl(m.steel, [s * 453, 0, z], 27, 6, X);
    k.box(m.black, [s * 464, 0, z], [26, 49, 51], 6);
    k.box(m.polymer, [s * 470, 27, z], [23, 33, 30], 4);
    k.box(m.red, [s * 482, 22, z], [5, 15, 18], 1);
    for (const i of [-1, 0, 1])
      k.pipe(
        [m.wire, m.rubber, m.teal][i + 1],
        2.1,
        [
          [s * (469 + i * 5), 41, z],
          [s * (468 + i * 5), 63, z + 3],
          [s * 457, 77, z + 15],
        ],
        8,
        7,
      );
    for (const i of [-1, 0, 1]) {
      k.cyl(m.teal, [s * (469 + i * 5), 44, z], 2.52, 7, undefined, 10);
      k.box(m.black, [s * 484, 22 + i * 4, z], [2.2, 1.5, 14], 0.55);
    }
    lead(
      k,
      m,
      [
        [s * 457, 77, z + 15],
        [s * 455, 97, z + 19],
        [s * 438, 121, z + 27 - j * 4],
        [s * 417, 141, z + 12],
        [s * 386, 149, z],
      ],
      6,
      m.zinc,
    );
  }
  const loom = k.pipe(
    m.rubber,
    11,
    [
      [s * 392, 149, 186],
      [s * 387, 149, 63],
      [s * 387, 149, -147],
      [s * 382, 142, -229],
      [s * 340, 120, -280],
      [s * 293, 35, -307],
      [s * 239, 20, -306],
      [s * 224, 37, -276],
    ],
    52,
    12,
  );
  for (let i = 1; i < 92; i++) k.band(m.polymer, loom, i / 92, 11.9, 3, 10);
  for (const t of [0.08, 0.32, 0.53, 0.73, 0.95])
    k.band(m.iron, loom, t, 13, 11);
  for (const y of [69, -69]) {
    k.box(m.polymer, [s * 312, y, -304], [27, 24, 16], 3);
    k.pipe(m.rubber, 4, [
      [s * 312, y, -307],
      [s * 284, y, -316],
      [s * 267, 28, -317],
      [s * 264, 22, -303],
    ]);
  }
}

// Crankcase breather, oil cooler fins and return pipework behind the manifolds.
export function ancillaries(k, m) {
  k.box(m.iron, [0, 148, 112], [186, 21, 246], 9);
  for (let i = 0; i < 8; i++) {
    k.box(m.alloy, [0, 160 + i * 8, 112], [166, 7, 223], 3);
    k.box(m.zinc, [0, 164 + i * 8, 112], [170, 2, 227], 1);
  }
  k.box(m.cast, [0, 226, 111], [180, 12, 233], 5);
  for (const s of banks) {
    for (const z of [10, 211]) k.bolt([s * 77, 233, z], up, 6);
    k.cyl(m.iron, [s * 47, 192, 232], 19, 21, Z, 32);
    k.cyl(m.brass, [s * 47, 192, 248], 17, 14, Z, 6);
    const pipe = k.pipe(
      m.rubber,
      12,
      [
        [s * 47, 192, 249],
        [s * 51, 191, 281],
        [s * 104, 178, 302],
        [s * 171, 137, 293],
        [s * 202, 99, 259],
      ],
      30,
      14,
    );
    for (const t of [0.03, 0.09, 0.87, 0.95]) k.band(m.steel, pipe, t, 14, 8);
    const cable = k.pipe(m.rubber, 9, [
      [s * 390, 149, 177],
      [s * 380, 151, 219],
      [s * 332, 155, 243],
      [s * 299, 139, 242],
      [s * 290, 115, 214],
    ]);
    k.band(m.alloy, cable, 0.33, 11, 15);
    k.box(m.black, [s * 290, 125, 215], [26, 20, 31], 4);
    for (const z of [193, 213, 233])
      k.box(m.cast, [s * 168, 129, z], [137, 15, 5], 2);
    const p = [s * 192, 13, 260];
    k.cyl(m.iron, p, 32, 12, Z, 36);
    k.cyl(m.zinc, [s * 192, 13, 269], 25, 8, Z, 36);
    k.cyl(m.alloy, [s * 192, 13, 275], 17, 7, Z, 6);
    k.cyl(m.iron, [s * 192, 13, 279], 9, 3, Z, 6);
    for (let i = -4; i <= 4; i++) {
      k.box(m.alloy, [s * 239, -132, i * 51], [140, 10, 5], 2);
    }
  }
}
