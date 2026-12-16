import { finish as f, tint } from "./kit";
import { railing, kerb, cherry, clump } from "./props";
import { pagoda, lantern, roof } from "./eaves";
import { railway } from "./miami";

const vermilion = 0xe94019,
  ink = 0x231a21,
  indigo = 0x253353,
  cream = 0xffefcd;
// Two-post myojin torii. Stand the main shrine out in the shallows,
// alongside the road so that it frames the view towards the summit.
function torii(q, x, z, h, heading) {
  const a = Math.cos(heading),
    b = Math.sin(heading);
  const local = (u, y, v) => [
    x + h * (a * u + b * v),
    h * y,
    z + h * (a * v - b * u),
  ];
  for (const s of [-1, 1]) {
    const p = local(0.354 * s, 0, 0),
      l = local(0.329 * s, 0.91, 0);
    q.rod(p, l, 0.044 * h, vermilion, f.rail, 0.036 * h, 12);
    q.rod(p, local(0.35 * s, 0.17, 0), 0.053 * h, ink, f.rail, 0.048 * h, 9);
    q.box(
      ...local(0.33 * s, 0.882, 0),
      h * 0.143,
      h * 0.046,
      h * 0.114,
      0x4f2424,
      f.rail,
      heading,
    );
    q.box(
      ...local(0.334 * s, 0.811, 0),
      h * 0.083,
      h * 0.028,
      h * 0.082,
      0xe2a551,
      f.rail,
      heading,
    );
    for (const v of [-0.19, 0.19]) {
      q.rod(
        local(0.35 * s, 0, v),
        local(0.35 * s, 0.26, v),
        h * 0.023,
        vermilion,
      );
      q.rod(
        local(0.35 * s, 0.21, 0),
        local(0.35 * s, 0.21, v),
        h * 0.018,
        vermilion,
      );
    }
  }
  q.box(
    ...local(0, 0.697, 0),
    h * 0.94,
    h * 0.054,
    h * 0.049,
    vermilion,
    f.rail,
    heading,
  );
  for (let j = -8; j < 8; j++) {
    const k = (t) => 0.917 + 0.073 * (Math.abs(t) / 8) ** 3;
    const line = (t, dy) => local(t * 0.073, k(t) + dy, 0);
    q.rod(
      line(j, 0),
      line(j + 1, 0),
      0.033 * h,
      vermilion,
      f.rail,
      0.034 * h,
      6,
    );
    q.rod(
      line(j, 0.043),
      line(j + 1, 0.043),
      0.023 * h,
      ink,
      f.rail,
      0.024 * h,
      6,
    );
  }
  q.box(
    ...local(0, 0.804, 0),
    h * 0.075,
    h * 0.206,
    h * 0.066,
    vermilion,
    f.wood,
    heading,
  );
  q.box(
    ...local(0, 0.78, 0),
    h * 0.082,
    0.149 * h,
    0.083 * h,
    0x261f2b,
    0,
    heading,
  );
  q.sign(...local(0, 0.78, 0.044), 0.069 * h, 0.129 * h, 17, heading);
  q.cable(
    local(-0.324, 0.688, 0),
    local(0.324, 0.688, 0),
    h * 0.079,
    0.31,
    0xc3a063,
    0,
    14,
    (p, j) => {
      if (j % 2 !== 1) return;
      q.rod(p, [p[0], p[1] - 0.67, p[2]], 0.089, cream, f.foil, 0.168, 4);
    },
  );
}
function utility(q, x, z, e, j) {
  const s = Math.sign(x),
    c = 0x665961;
  q.rod([x, 0.14, z], [x, 9.76, z], 0.129, c, f.steel, 0.081, 7);
  for (let i = 0; i < 3; i++) {
    const y = 7.62 + i * 0.8;
    q.box(x, y, z, 2.26, 0.085, 0.18, ink);
    for (const t of [-1, 1]) {
      q.box(x + t * 0.88, y + 0.16, z, 0.092, 0.322, 0.098, 0xcbc1b5);
      q.cable(
        [x + t * 0.88, y + 0.3, z],
        [x + t * 0.88, y + 0.3, z - 24],
        0.75 + 0.094 * i,
        0.048,
        ink,
        0,
        8,
      );
    }
  }
  q.rod([x, 6.8, z], [x - s * 1.08, 7.17, z], 0.047, 0x433b45);
  q.box(x - s * 1.03, 7.14, z, 0.76, 0.088, 0.34, 0xffdc96, f.lamp);
  q.lathe(
    x + s * 0.33,
    6.1,
    z,
    [
      [0.22, 0],
      [0.22, 0.86],
      [0, 0.88],
    ],
    7,
    0x7d7275,
    f.steel,
  );
  q.box(x, 1.04, z, 0.292, 1.09, 0.23, 0xe9b422);
  for (let k = -2; k <= 2; k++)
    q.box(x, 1.04 + k * 0.22, z, 0.3, 0.114, 0.24, ink);
  if (j % 3 === 1) q.cable([x, 7.78, z], [-x, 7.66, z], 0.84, 0.027, ink);
  q.sign(x, 3.1, z + 0.14, 0.53, 1.29, 25 + (j % 4));
}
function vending(q, x, z, s) {
  // Roadside vending machine with two illuminated shelves, selection pads
  // and the low, recessed bottle hatch.
  q.box(x, 1.085, z, 0.94, 2.01, 1.78, 0xcc162b, f.rail);
  q.box(x - s * 0.477, 1.463, z, 0.06, 1, 1.55, 0xffebd8, f.foil);
  for (let j = 0; j < 3; j++) {
    for (let i = -4; i <= 4; i++) {
      const c = [0x0879bc, 0x9f0d2b, 0x326240, 0xf98919, 0x492d1a][
        (i + 4 + j) % 5
      ];
      q.box(
        x - s * 0.537,
        1.231 + 0.299 * j,
        z + i * 0.16,
        0.064,
        0.18,
        0.122,
        c,
        f.foil,
      );
      q.box(
        x - s * 0.561,
        1.112 + 0.299 * j,
        z + i * 0.16,
        0.04,
        0.032,
        0.067,
        0x42c1f9,
        f.lamp,
      );
    }
  }
  q.box(x - s * 0.483, 0.377, z, 0.066, 0.31, 1.21, ink);
  q.box(x - s * 0.509, 0.775, z + 0.48, 0.084, 0.261, 0.374, indigo);
  q.box(x - s * 0.558, 0.804, z + 0.5, 0.024, 0.034, 0.208, 0x47ef84, f.lamp);
}
function stores(q, a, x, z, j, r, end) {
  const s = Math.sign(x),
    front = x - s * 4.64;
  const height = j % 3 === 0 ? 4 : 6.41 + r();
  const tintWall = j % 4 === 0 ? indigo : j % 4 === 1 ? 0x805243 : 0xe3cfaf;
  q.box(x, height / 2, z, 8.9, height, 10.5, tintWall, f.wood);
  roof(q, x, height, z, 11.05, 11.62, 1.95, true);
  if (height > 5) {
    q.box(x, height - 1.65, z, 9.06, 1.99, 8.61, 0xf9c99b, f.slat);
    for (let i = -3; i < 4; i++) {
      q.box(front, height - 1.65, z + 1.3 * i, 0.18, 2.16, 0.14, ink);
    }
    q.box(front, height - 2.8, z, 0.67, 0.13, 9.26, 0x3f2825, f.wood);
  }
  if (end) {
    // Finish the return walls that face the lake. Shoji and apron boards
    // continue round the corner on both storeys.
    const zz = z + 5.26 * end;
    for (let l = 0; l < (height > 5 ? 2 : 1); l++) {
      const y = l === 0 ? 1.68 : height - 1.62;
      q.box(x, y, zz, 7.81, l ? 1.92 : 2.27, 0.07, 0xffbe86, f.slat);
      for (let k = -2; k <= 2; k++)
        q.box(
          x + k * 2.04,
          y,
          zz + end * 0.063,
          0.17,
          3.04,
          0.198,
          ink,
          f.wood,
        );
      q.box(x, y - 1.03, zz + end * 0.048, 8.47, 0.15, 0.31, ink, f.wood);
      q.box(x, y + 1.14, zz + end * 0.048, 8.54, 0.14, 0.31, ink, f.wood);
    }
    q.sign(
      x,
      3.13,
      zz + end * 0.226,
      4.17,
      1.18,
      j % 23,
      end > 0 ? 0 : Math.PI,
    );
    for (const dx of [-3, 3])
      lantern(q, x + dx, 2.68, zz + end * 0.36, 0.34, 7, j % 2 === 0, true);
  }
  q.box(front, 1.55, z, 0.32, 2.82, 9.46, 0xf7c389, f.shop);
  for (let k = -2; k <= 2; k++)
    q.box(front - s * 0.26, 1.61, z + k * 2.33, 0.2, 3.13, 0.25, ink, f.wood);
  roof(q, x, 3.47, z, 11.71, 10.91, 1.23, true);
  q.sign(front - s * 0.46, 2.89, z, 5.76, 1.03, j % 24, -s * Math.PI * 0.5);
  for (let k = -5; k <= 5; k++) {
    const c = [0x354571, 0x842b24, 0xefe3c8][j % 3];
    q.box(
      front - s * 0.578,
      2.25,
      z + k * 0.736,
      0.051,
      0.59,
      0.688,
      c,
      f.foil,
    );
  }
  q.box(front - s * 0.78, 2.91, z + 3.8, 1.21, 2.9, 0.192, vermilion);
  for (const side of [-1, 1]) {
    q.sign(
      front - s * 0.78,
      2.91,
      z + 3.8 + side * 0.107,
      1.2,
      2.84,
      j % 2 ? 29 : 27,
      side < 0 ? Math.PI : 0,
    );
    lantern(
      q,
      front - s * 0.97,
      1.98,
      z + side * 3.34,
      0.293,
      9,
      j % 3 === 0,
      true,
    );
  }
  if (j % 3 !== 0) vending(a, front - s * 0.77, z - 4.99, s);
  for (let l = 0; l < 5; l++) {
    const xx = front - s * 1.47;
    a.box(xx, 0.162, z - 2 + l, 0.54, 0.297, 0.81, ink);
    clump(a, [xx, 0.58, z - 2 + l], 0.67, 0x779453, r, true);
  }
}
function sign(q, x, z) {
  const s = Math.sign(x);
  q.rod([x, 0.24, z], [x, 6.92, z], 0.102, 0xb9b0ac);
  q.box(x - s * 2.25, 6.55, z, 4.66, 0.15, 0.16, 0x545668);
  q.box(x - s * 2.667, 6.56, z, 4.32, 1.8, 0.225, 0x264a87);
  q.sign(x - s * 2.667, 6.56, z + 0.124, 4.27, 1.69, 24);
  // Reinforcement and hanger on the back of the overhead sign.
  for (const band of [5.83, 6.59, 7.24])
    q.box(
      x - s * 2.667,
      band,
      z - 0.141,
      4.33,
      0.077,
      0.082,
      0x95a1b1,
      f.steel,
    );
  for (const offset of [1.04, 2.67, 4.29])
    q.box(
      x - s * offset,
      6.57,
      z - 0.183,
      0.073,
      1.74,
      0.113,
      0x788a9a,
      f.rail,
    );
  q.rod([x - s * 2.75, 5.27, z], [x - s * 2.75, 6.66, z], 0.071, ink);
  for (let idx = 0; idx < 3; idx++) {
    const xx = x - s * (2.12 + idx * 0.63);
    q.box(xx, 4.99, z, 0.622, 0.754, 0.37, 0x242735, f.rail);
    q.box(xx, 5.25, z + 0.26, 0.59, 0.075, 0.332, ink);
    q.rod(
      [xx, 5, z + 0.169],
      [xx, 5, z + 0.245],
      0.229,
      idx === 0 ? 0x12e98d : 0x312b36,
      0,
      0.214,
      12,
    );
    if (!idx) q.box(xx, 5, z + 0.238, 0.31, 0.31, 0.042, 0x35ffbc, f.lamp);
  }
}
// Traditional inns on the opposite shore. The recessed shoji screens
// sit behind the posts and a balcony lined with warm paper lights.
function ryokan(q, x, z, index) {
  const s = Math.sign(x),
    face = x - s * 3.67;
  const levels = index % 3 ? 2 : 1,
    beams = 0x422628;
  const plaster =
    index % 4 === 0 ? 0x656073 : index % 3 === 0 ? 0xf1d9ac : 0xbca18c;
  q.box(x, 0.24, z, 16.9, 0.535, 16.37, 0x635a58, f.steel);
  q.box(x - s * 0.73, 0.56, z, 9.58, 0.29, 12.38, beams, f.wood);
  for (let l = 0; l < levels; l++) {
    const y = 0.7 + l * 3.24;
    q.box(x, y + 1.62, z, 7.28, 3.24, 10.8, plaster, f.wood);
    q.box(
      x,
      y + 1.53,
      z,
      7.37,
      1.93,
      9.69,
      (index + l) % 4 === 0 ? 0x8e7163 : 0xf5bb76,
      f.slat,
    );
    q.box(x, y + 2.9, z, 7.83, 0.27, 11.1, beams, f.wood);
    q.box(x - s * 0.61, y + 0.079, z, 8.84, 0.19, 11.47, beams, f.wood);
    q.box(face - s * 1.21, y + 0.73, z, 0.11, 0.096, 11.13, vermilion, f.wood);
    for (let a = -3; a <= 3; a++) {
      const zz = z + a * 1.775;
      q.box(face, y + 1.59, zz, 0.22, 3.24, 0.19, beams, f.wood);
      q.box(face - s * 1.21, y + 0.397, zz, 0.113, 0.82, 0.11, beams, f.wood);
      if (Math.abs(a) === 2) {
        q.box(face - s * 0.83, y + 2.92, zz, 0.08, 0.82, 0.085, ink);
        lantern(
          q,
          face - s * 0.83,
          y + 2.21,
          zz,
          0.298,
          7,
          index % 2 === 0,
          true,
        );
      }
    }
    roof(q, x, y + 3.19, z, 10.25, 12.18, l === levels - 1 ? 2.16 : 1.19, true);
  }
  if (index % 4 === 3) {
    q.box(x - s * 7.41, 0.544, z, 6.66, 0.23, 4.12, beams, f.wood);
    for (const dz of [-1.91, 1.91]) {
      const xx = x - s * 10.6;
      q.box(xx, 0.68, z + dz, 0.22, 1.43, 0.214, ink);
      q.box(xx, 1.52, z + dz, 0.33, 0.46, 0.33, 0xffae53, f.lamp);
      q.box(xx, 1.8, z + dz, 0.44, 0.13, 0.44, ink);
    }
  }
}
export function japan({ q, detail: a, z, e, i, r, actor }) {
  const bridge = i === 1 || i === 2 || i === 8 || i === 9;
  const village = i >= 3 && i <= 6;
  for (const s of [-1, 1]) {
    const town = village || (i === 7 && s === 1);
    const grove = (!bridge && s < 0) || village || [0, 10, 11].includes(i);
    const x = s * (e + 0.163);
    for (let j = -21; j <= 21; j += 6) {
      if (bridge) railing(q, x, z + j, 3);
      else if (s > 0 && !grove) railing(q, x, z + j, 4);
      else kerb(q, x, z + j);
    }
    if (grove) {
      q.box(
        x + s * (town ? 11 : 2.78),
        0.032,
        z,
        town ? 22 : 5.56,
        0.222,
        48.024,
        0xb69987,
        f.steel,
      );
      q.box(x + s * 1.19, 0.18, z, 1.83, 0.19, 48.004, 0x766047);
      q.box(x + s * 1.2, 0.31, z, 1.42, 0.26, 48.01, 0x63713e);
      const count = town ? 2 : i === 0 ? (s > 0 ? 1 : 3) : 5;
      for (let j = 0; j < count; j++) {
        const cz = z + 21 - (j * 48) / count + r() * 2.1 - 1;
        const nearTrain = i === 7 && s < 0;
        const setback = nearTrain
          ? 4.58 + r() * 0.55
          : (i === 0 ? 2.34 : 1.19) + r() * 1.16;
        cherry(
          q,
          s * (e + setback),
          cz,
          (nearTrain ? 5.97 : i === 0 ? 4.79 : 5.38) + r() * 1.91,
          r,
          j === 1 && i % 3 === 2 && !town,
        );
      }
      for (let j = 0; j < 28; j++) {
        const zz = z - 22 + j * 1.67;
        clump(
          a,
          [x + s * (0.48 + r() * 0.4), 0.61, zz],
          0.82 + r() * 0.47,
          0x606b33,
          r,
          true,
        );
        if (j % 2 === 0) clump(a, [x + s * 0.58, 0.96, zz], 0.523, 0xff4198, r);
      }
    }
    if (town) {
      for (let j = 0; j < 4; j++) {
        stores(
          q,
          a,
          s * (e + 9.98 + r() * 1.53),
          z + 18 - 12 * j,
          i * 4 + j + (s > 0 ? 1 : 4),
          r,
          j === 0 ? 1 : j === 3 ? -1 : 0,
        );
      }
    }
    if (s < 0)
      for (const off of [-12, 12]) utility(q, -(e + 1.3), z + off, e, i);
    if (!town && bridge) {
      for (let j = 0; j < 3; j++) {
        const cz = z + j * 16 - 16;
        q.box(x, 0.88, cz, 0.331, 1.46, 0.33, vermilion);
        q.box(x, 1.72, cz, 0.46, 0.19, 0.47, ink);
        q.lathe(
          x,
          1.8,
          cz,
          [
            [0.28, 0],
            [0.19, 0.13],
            [0.23, 0.29],
            [0.17, 0.38],
            [0, 0.57],
          ],
          7,
          0x806947,
          f.rail,
        );
        if (j === 1) {
          q.rod([x, 1.66, cz], [x, 3.46, cz], 0.089, ink);
          q.box(x, 3.47, cz, 0.57, 0.81, 0.55, 0xffbd68, f.lamp);
          q.box(x, 3.11, cz, 0.7, 0.13, 0.7, ink);
          q.lathe(
            x,
            3.9,
            cz,
            [
              [0.58, 0],
              [0.14, 0.28],
              [0, 0.42],
            ],
            8,
            0x4c4140,
          );
        }
      }
    }
    for (let j = 0; j < 3; j++) {
      const xx = s * (e + 38 + r() * 23),
        cz = z + 15 - j * 16;
      ryokan(q, xx, cz, i * 3 + j + (s > 0 ? 3 : 0));
      cherry(a, xx - s * 5.09, cz + 6.1, 5 + r() * 4, r, true);
    }
  }
  if (i === 0) cherry(q, e + 4.49, -20.2, 7.43, r);
  if (i === 1 || i === 8) {
    const x = -(e + 14.63);
    q.box(x, 0.25, z - 2, 17, 0.876, 21, 0x434454, f.steel);
    pagoda(q, x, z - 2, 5, 1.04, true);
    for (let j = -2; j <= 2; j++)
      cherry(q, x + 6, z - 2 + 4 * j, 4 + r() * 1.9, r);
    torii(q, e + 10.3, z - 8, 14.32, -0.48);
  }
  if (i === 5 || i === 3) sign(q, -e - 0.137, z + 1);
  if (i === 7) railway(q, e, -361, actor, "japan");
  if (i === 9)
    for (let k = 0; k < 7; k++)
      torii(q, e + 11.07 + k * 0.64, z + 18 - k * 6.65, 6.4, 0.11);
}
