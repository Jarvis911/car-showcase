import { tau, finish as f, tint } from "./kit";
const { sin, cos } = Math;

// Steel posts, protective glass or stone balusters and inset cat's eyes.
export function railing(q, x, z, style = 0) {
  const s = Math.sign(x);
  const c = [0x735d70, 0x243e5b, 0xcdb783, 0xc03d28, 0xbbb5b0][style];
  const lit = [0xffae56, 0x0edffc, 0xff712a, 0xffae59, 0xdddfff][style];
  q.box(x, 0.1, z, 0.34, 0.21, 6.01, c, f.steel);
  if (style === 2) {
    for (let k = -1; k <= 1; k++) {
      const a = z + k * 2;
      q.box(x, 0.49, a, 0.14, 0.63, 1.77, 0xcab18a, f.steel);
      q.box(x, 0.6, a, 0.212, 0.09, 1.85, 0xb9a16b, f.rail);
      q.box(x, 0.59, a + 1, 0.33, 1.08, 0.32, c, f.steel);
      q.lathe(
        x,
        1.08,
        a + 1,
        [
          [0.17, 0],
          [0.09, 0.14],
          [0.155, 0.22],
          [0.13, 0.31],
          [0, 0.41],
        ],
        7,
        0xbb9b66,
      );
    }
    q.box(x, 0.84, z, 0.22, 0.108, 6.018, 0xffdf95, f.rail);
    return;
  }
  if (style === 3)
    for (let j = 0; j < 12; j++)
      q.box(x, 0.48, z + j * 0.5 - 2.77, 0.053, 0.64, 0.076, c, f.rail);
  for (const zz of [z - 1.5, z + 1.5]) {
    q.box(x, 0.505, zz, 0.11, 0.88, 0.152, c, f.rail);
    q.box(x, 0.236, zz, 0.161, 0.12, 0.21, 0x413845);
  }
  for (let i = 0; i < 2; i++) {
    const y = 0.495 + 0.39 * i;
    q.box(
      x,
      y,
      z,
      0.16,
      i ? 0.107 : 0.07,
      6.015,
      style === 3 ? 0xde411d : c,
      f.rail,
    );
  }
  if (style === 1) {
    q.box(
      x - s * 0.093,
      0.88,
      z,
      0.041,
      0.052,
      5.71,
      s < 0 ? 0x0bcdfd : 0xfa1d51,
      f.lamp,
    );
    q.box(x, 0.52, z, 0.24, 0.48, 5.97, 0x2d3950, f.display);
  } else if (style === 0 || style === 4) {
    q.line([x, 0.34, z + 3], [x, 0.34, z - 3], 0.026, 0xbb997c);
    q.line([x, 0.69, z + 3], [x, 0.69, z - 3], 0.026, 0x967b70);
  }
  q.box(x - s * 0.085, 0.81, z + 1.5, 0.052, 0.093, 0.25, lit, f.lamp);
}
export function kerb(q, x, z, c = 0xbab19e) {
  q.box(x, 0.099, z, 0.41, 0.23, 6, c, f.steel);
  q.box(x, 0.202, z, 0.414, 0.037, 5.968, tint(c, 1.1), f.rail);
}
export function lamp(q, x, z, kind = 0) {
  const s = Math.sign(x),
    c = kind === 0 ? 0x685965 : 0x283546;
  const h = kind === 1 ? 7 : 6;
  q.lathe(
    x,
    0,
    z,
    [
      [0.235, 0],
      [0.23, 0.3],
      [0.115, 0.51],
      [0.09, 1],
      [0.066, h],
      [0.001, h + 0.022],
    ],
    7,
    c,
    f.steel,
  );
  for (const i of [0.28, 0.6, 1.02, h - 0.14])
    q.box(x, i, z, 0.251, 0.083, 0.25, 0x2e2d40);
  if (kind === 1) {
    const color = s < 0 ? 0x0cf4ff : 0xff135c;
    q.box(x - s * 0.131, h * 0.5, z, 0.043, h - 0.65, 0.07, color, f.lamp);
    for (let i = 0; i < 2; i++) {
      const y = h - 0.88 * i;
      q.rod([x, y - 0.55, z], [x - s * 2.86, y + 0.31, z], 0.087, c);
      q.line(
        [x - s * 0.18, y - 0.59, z],
        [x - s * 2.79, y + 0.22, z],
        0.07,
        color,
        f.lamp,
      );
    }
  } else {
    for (const a of [-1, 1]) {
      const t = z + a * 0.51;
      q.rod([x, h - 0.38, z], [x, h + 0.14, t], 0.04, c);
      q.lathe(
        x,
        h,
        t,
        [
          [0.09, 0.05],
          [0.27, 0.46],
          [0.21, 0.62],
          [0.06, 0.73],
          [0, 0.78],
        ],
        8,
        0xffc785,
        f.lamp,
      );
      q.lathe(
        x,
        h,
        t,
        [
          [0.31, 0.48],
          [0.21, 0.68],
          [0.07, 0.74],
          [0, 0.79],
        ],
        8,
        0x3c333f,
        f.rail,
      );
      q.rod([x, h - 0.24, t], [x, h + 0.066, t], 0.079, c);
    }
    q.box(x, h - 2.39, z, 0.16, 0.118, 0.154, 0xede6c5);
    for (const j of [-0.8, 0.8])
      q.rod([x, h - 1.52 + j, z], [x - s * 0.88, h - 1.52 + j, z], 0.031, c);
    q.sign(
      x - s * 0.45,
      h - 1.52,
      z,
      0.77,
      1.52,
      24 + (Math.floor(Math.abs(z) / 24) % 8),
    );
  }
}
export function trunk(q, x, z, m, h, r) {
  const theta = r() * tau,
    lean = 0.18 + r() * 0.77;
  function pos(t) {
    return [
      x + Math.sin(t * 2) * lean * cos(theta),
      0.16 + t * h,
      z + Math.sin(t * 2) * lean * sin(theta),
    ];
  }
  let a = pos(0);
  for (let k = 1; k <= 5; k++) {
    const b = pos(k * 0.2);
    q.rod(
      a,
      b,
      m * (1.21 - 0.11 * (k - 1)),
      0x79513d,
      f.tree,
      m * (1.21 - 0.11 * k),
      7,
    );
    a = b;
  }
  return a;
}
export function palm(q, x, z, h, r) {
  const [cx, cy, cz] = trunk(q, x, z, 0.203, h, r);
  const angle = r() * tau;
  for (let i = 0; i < 18; i++) {
    const t = angle + 2.399963 * i;
    const d = (2.57 + 1.91 * r()) * Math.min(1, h / 7);
    const width = (0.74 + r() * 0.39) * Math.min(1, h / 8);
    const dy = (i % 6) * 0.84 - 2.46 + r() * 0.65;
    const arch = 0.89 + r() * 0.43;
    const shade = tint(0x92b186, 0.77 + r() * 0.52);
    let previous;
    const u0 = (i % 2) * 0.5 + 0.003;
    // Each side folds down from the midrib. The narrow rounded base
    // stays in the crown while the tip sags with each older leaf.
    for (let j = 0; j <= 7; j++) {
      const a = j / 7,
        spread = width * (0.86 + 0.21 * sin(a * Math.PI));
      const reach = d * a * (1 + 0.24 * (1 - a));
      const bx = cx + cos(t) * reach,
        by = cy + dy * a + arch * 4 * a * (1 - a),
        bz = cz + sin(t) * reach;
      const m = sin(t) * spread,
        n = cos(t) * spread,
        o = sin(t + j * 0.41) * 0.28;
      const sag = spread * (0.25 + 0.32 * sin(a * Math.PI));
      const strip = [
        [bx - m, by - sag - o, bz + n],
        [bx, by, bz],
        [bx + m, by - sag + o, bz - n],
      ];
      if (j)
        for (let k = 0; k < 2; k++)
          q.quad(
            previous[k],
            previous[k + 1],
            strip[k + 1],
            strip[k],
            shade,
            f.frond,
            0.247,
            0.07,
            u0 + k * 0.247,
            0.503 + (j - 1) * 0.07,
          );
      previous = strip;
    }
  }
  q.lathe(
    cx,
    cy - 0.57,
    cz,
    [
      [0.134, 0],
      [0.39, 0.39],
      [0.47, 0.72],
      [0, 0.97],
    ],
    7,
    0x6f561e,
    f.tree,
  );
  for (let k = 0; k < 7; k++) {
    const a = angle + (k * tau) / 7,
      y = cy - 0.08 + 0.11 * sin(k * 3);
    q.lathe(
      cx + 0.36 * sin(a),
      y,
      cz + 0.36 * cos(a),
      [
        [0.068, 0],
        [0.137, 0.15],
        [0.096, 0.28],
        [0.035, 0.31],
      ],
      6,
      0x73541b,
      f.wood,
    );
  }
}

export function clump(q, p, size, c, r, green = false) {
  // Interleaving petals at different angles leave a natural, uneven
  // silhouette in both the windshield and profile shots.
  const a = r() * tau;
  for (let j = 0; j < 3; j++) {
    const angle = a + j * 1.0472,
      dx = cos(angle) * size,
      dz = sin(angle) * size;
    const [x, y, z] = p;
    const d = size * 0.86,
      h = d * (j === 1 ? 0.48 : 0.88);
    const nx = (j === 1 ? 0.72 : 0.27) * sin(angle) * d,
      nz = (j === 1 ? 0.72 : 0.27) * cos(angle) * d;
    q.quad(
      [x - dx - nx, y - h, z - dz + nz],
      [x + dx - nx, y - h, z + dz + nz],
      [x + dx + nx, y + h, z + dz - nz],
      [x - dx + nx, y + h, z - dz - nz],
      c,
      f.leaves,
      0.493,
      0.491,
      green ? 0.503 : 0.003,
      0.005,
    );
  }
}
export function cherry(q, x, z, h, r, green = false) {
  const base = [x, 0.04, z],
    height = h * 0.49;
  const top = [x + r() - 0.5, height, z + r() - 0.5];
  q.rod(base, top, 0.275, 0x583636, f.tree, 0.162, 8);
  const start = r() * tau;
  for (let i = 0; i < 7; i++) {
    const a = i * 2.399963 + start;
    const d = h * (0.24 + 0.28 * r());
    const r1 = h * (0.29 + r() * 0.24);
    const root = [
      top[0] + cos(a) * d * 0.46,
      height + 0.55 * r1,
      top[2] + sin(a) * d * 0.46,
    ];
    q.rod(top, root, 0.132, 0x502f33, f.tree, 0.074, 5);
    const end = [top[0] + cos(a) * d, height + r1, top[2] + sin(a) * d];
    q.rod(root, end, 0.082, 0x713c3a, f.tree, 0.03, 5);
    const c = green
      ? 0x60743c
      : [0xffe6ed, 0xffceec, 0xffedf5, 0xffaace][i % 4];
    clump(q, end, h * (0.31 + r() * 0.125), c, r, green);
    for (const j of [-1, 1]) {
      const ex = [
        end[0] + cos(a + 0.96 * j) * d * 0.41,
        end[1] - 0.74 + 1.6 * r(),
        end[2] + sin(a + 0.96 * j) * d * 0.41,
      ];
      q.line(root, ex, 0.052, 0x58323d, f.tree);
      clump(
        q,
        ex,
        h * (0.16 + r() * 0.112),
        tint(c, 0.87 + 0.19 * r()),
        r,
        green,
      );
    }
  }
  clump(q, [x, h + 0.69, z], h * 0.46, green ? 0x779152 : 0xffe6ef, r, green);
}
export function ball(q, x, y, z, w, h, c, m = 0, k = 9) {
  q.lathe(
    x,
    y,
    z,
    [
      [0, -0.5],
      [0.35, -0.39],
      [0.5, 0],
      [0.35, 0.39],
      [0, 0.5],
    ].map(([a, b]) => [w * a, h * b]),
    k,
    c,
    m,
  );
}
export function birds(q, r) {
  for (let i = 0; i < 14; i++) {
    const x = i * 2.46 - 16 + r() * 8,
      z = r() * 12 - 5,
      y = 3 * r() - 0.052 * Math.abs(x);
    for (let s of [-1, 1]) {
      const tip = [x + s * 0.57, y + 0.125, z + 0.023];
      q.quad([x, y, z + 0.14], [x, y + 0.015, z - 0.14], tip, tip, 0x433345);
      q.line(tip, [x + s * 0.93, y - 0.039, z + 0.03], 0.039, 0x2d2130);
    }
  }
}
export function arc(q, x, y, z, rx, ry, w, start, end, n, c, m = 0) {
  let prev;
  for (let i = 0; i <= n; i++) {
    const a = start + ((end - start) * i) / n,
      p = [x + rx * cos(a), y + ry * sin(a), z];
    if (i) q.line(prev, p, w, c, m);
    prev = p;
  }
}
