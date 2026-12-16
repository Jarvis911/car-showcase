import { finish as f, tint, tau } from "./kit";
import { railing, clump } from "./props";
import { gate, pagoda, roof, lantern } from "./eaves";
const red = 0xa7190b,
  gold = 0xffae3b,
  wood = 0x672813;
const { cos, sin } = Math;

function hall(q, a, x, z, levels, seed, width = 10.6) {
  const s = Math.sign(x);
  const w = 8,
    h = 3.65,
    index = seed % 32;
  q.box(x, 0.33, z, w + 0.72, 0.71, width + 0.28, 0x8f715b, f.steel);
  for (let level = 0; level < levels; level++) {
    const y = 0.68 + level * h,
      b = w - 0.73 * level;
    q.box(x, y + h * 0.5, z, b, h, width - 0.12, wood, f.wood);
    q.box(
      x,
      y + 0.6 * h,
      z,
      b + 0.042,
      0.59 * h,
      width,
      index % 2 ? 0xff933e : 0xffbd65,
      f.slat,
    );
    for (let j = 0; j <= 5; j++) {
      const zz = z + (j / 5 - 0.5) * width;
      q.box(x - b * 0.543 * s, y + 1.75, zz, 0.23, 3.61, 0.22, red, f.wood);
      q.box(x - b * 0.553 * s, y + 2.92, zz, 0.53, 0.244, 0.38, 0x254543);
      q.box(x - b * 0.563 * s, y + 3.12, zz, 0.82, 0.16, 0.56, red);
      if (j % 2 === 0) {
        const xx = x - s * (b * 0.5 + 1.09);
        q.line([xx, y + 3.49, zz], [xx, y + 2.52, zz], 0.032, wood);
        lantern(q, xx, y + 2.33, zz, 0.386, 7);
      }
    }
    q.box(x, y + 0.094, z, b + 1.98, 0.221, width + 0.43, red, f.wood);
    for (const j of [0, 0.56]) {
      q.box(x, y + 3.07 + j, z, b + 1.17, 0.14, width + 0.48, red);
      q.box(x, y + 3.155 + j, z, b + 1.19, 0.035, width + 0.54, gold, f.lamp);
    }
    if (level) {
      for (const j of [0.43, 0.94])
        q.box(
          x - s * (b * 0.5 + 0.91),
          y + j,
          z,
          0.14,
          0.116,
          width + 0.44,
          red,
        );
      for (let j = 0; j < 21; j++)
        a.box(
          x - s * (b * 0.5 + 0.91),
          y + 0.51,
          z + (j * width) / 20 - width * 0.5,
          0.06,
          0.91,
          0.078,
          red,
        );
    }
    if (level === levels - 1)
      roof(q, x, y + 3.61, z, b + 3.28, width + 1.81, 2.25, false, true);
    else roof(q, x, y + 3.59, z, b + 2.91, width + 1.15, 1.78, false);
  }
  const ax = x - (w * 0.5 + 1.35) * s,
    az = z + width * 0.33;
  q.box(ax, 3.18, az, 1.42, 2.26, 0.24, wood, f.rail);
  for (const side of [-1, 1])
    q.sign(
      ax,
      3.18,
      az + 0.131 * side,
      1.31,
      2.12,
      24 + (seed % 8),
      side < 0 ? Math.PI : 0,
    );
  q.sign(
    x - s * (w * 0.5 + 0.42),
    3.39,
    z,
    4.32,
    1.12,
    index % 24,
    s < 0 ? Math.PI / 2 : -Math.PI / 2,
  );
  for (const u of [-1, 1])
    for (let j = 0; j < 7; j++)
      a.rod(
        [x + (j - 3) * 0.93, 0.51, z + u * width * 0.51],
        [x + (j - 3) * 0.93, 3.8, z + u * width * 0.51],
        0.071,
        red,
        f.wood,
      );
}

// River junk with curved gunwales, battened sails, a deckhouse and lamps.
function junk(q, x, z, scale, heading, r) {
  const local = (u, h, v) => [
    x + (u * cos(heading) + v * sin(heading)) * scale,
    h * scale,
    z + (v * cos(heading) - u * sin(heading)) * scale,
  ];
  for (const side of [-1, 1]) {
    const high = (t) =>
      local(side * (1.36 - t * t * 0.78), 1.06 + 1.12 * t * t, t * 6.9);
    for (let i = -5; i < 5; i++) {
      const t = i / 5,
        k = t + 0.2;
      q.quad(
        high(t),
        high(k),
        local(0.77 * side, 0, k * 6.03),
        local(0.77 * side, 0, t * 6.03),
        0x762923,
        f.wood,
      );
      q.line(high(t), high(k), 0.089, gold, f.lamp);
    }
  }
  q.box(
    ...local(0, 1.63, -2.37),
    2.41 * scale,
    1.38 * scale,
    4.61 * scale,
    0xffc259,
    f.slat,
    heading,
  );
  q.box(
    ...local(0, 2.31, -2.37),
    2.76 * scale,
    0.21 * scale,
    5.01 * scale,
    0x35162d,
    0,
    heading,
  );
  for (const t of [2.31, -3.78]) {
    const h = t < 0 ? 9.6 : 13,
      rate = h / 12.1;
    q.rod(local(0, 0.1, t), local(0, h, t), 0.083, wood);
    const path = (j, k) =>
      local(
        Math.sin(j * 0.47) * 0.69 + j * 0.093,
        2.81 + (h - 3.6) * k + (0.11 - 0.24 * k) * j,
        t + (j - 0.9) * rate * (1 - k * 0.21),
      );
    for (let i = -1; i < 4; i++)
      for (let j = 0; j < 6; j++) {
        const a = j / 6,
          b = (j + 1) / 6;
        q.quad(
          path(i, a),
          path(i + 1, a),
          path(i + 1, b),
          path(i, b),
          tint(0xee4a19, 0.84 + r() * 0.28),
          f.foil,
        );
        q.line(path(i, a), path(i + 1, a), 0.054, 0x812009);
      }
    q.line(local(0, h - 0.41, t), local(0, 1.72, t + 3.8), 0.043, 0x33162b);
    q.line(local(0, h - 0.41, t), local(0, 1.72, t - 2), 0.04, 0x33162b);
  }
}
// The shallow water reflects the underside of this stone moon bridge.
// The voussoirs follow a circular arch, while the steps rise more gently
// from the two landings. Both banks are visible in the tracking shot.
function moonBridge(q, e, z) {
  const center = -(e + 18.5),
    halfSpan = 17.8,
    depth = 2.07;
  const stone = 0x907469,
    pale = 0xc6a782;
  const top = (t) => 0.77 + 7.94 * Math.cos(t * Math.PI * 0.5) ** 1.35;
  const arch = (t) => Math.sqrt(Math.max(0, 7.2 ** 2 - (t * halfSpan) ** 2));
  const point = (t, y, side) => [center + t * halfSpan, y, z + side * depth];
  for (let i = -24; i < 24; i++) {
    const t = i / 24,
      u = (i + 1) / 24;
    const xx = center + (t + u) * halfSpan * 0.5;
    const y = top((t + u) * 0.5);
    q.box(
      xx,
      y - 0.25,
      z,
      halfSpan / 24 + 0.006,
      0.55,
      depth * 2 + 0.28,
      pale,
      f.steel,
    );
    q.quad(
      point(t, arch(t), -1),
      point(t, arch(t), 1),
      point(u, arch(u), 1),
      point(u, arch(u), -1),
      0x532e28,
      f.steel,
    );
    for (const s of [-1, 1]) {
      const zz = z + s * depth;
      q.quad(
        point(t, arch(t), s),
        point(t, top(t), s),
        point(u, top(u), s),
        point(u, arch(u), s),
        tint(stone, 0.84 + 0.064 * (i % 3)),
        f.steel,
      );
      q.line(
        point(t, top(t) - 0.38, s * 1.09),
        point(u, top(u) - 0.38, s * 1.09),
        0.073,
        gold,
        f.lamp,
      );
      q.line(
        point(t, top(t) + 1.16, s),
        point(u, top(u) + 1.16, s),
        0.17,
        red,
        f.wood,
      );
      q.line(
        point(t, top(t) + 0.54, s),
        point(u, top(u) + 0.54, s),
        0.091,
        pale,
      );
      q.box(xx, y + 0.59, zz, 0.116, 1.19, 0.118, red);
      if (i % 3) continue;
      const x = center + t * halfSpan,
        l = top(t);
      q.box(x, l + 0.66, zz, 0.329, 1.5, 0.298, pale, f.steel);
      q.lathe(
        x,
        l + 1.39,
        zz,
        [
          [0.23, 0],
          [0.14, 0.16],
          [0.19, 0.31],
          [0, 0.48],
        ],
        7,
        gold,
        f.rail,
      );
      if (i % 6) continue;
      q.rod([x, l + 1.41, zz], [x, l + 3.3, zz], 0.089, red);
      q.box(x, l + 3.29, zz + s * 0.38, 0.17, 0.166, 1.42, wood);
      q.line(
        [x, l + 3.21, zz + s * 0.88],
        [x, l + 2.93, zz + s * 0.88],
        0.04,
        gold,
      );
      lantern(q, x, l + 2.64, zz + s * 0.88, 0.41, 9);
    }
  }
  for (let i = 0; i < 36; i++)
    for (const s of [-1, 1]) {
      const ring = (j, r) => [
        center + cos((j * Math.PI) / 36) * r,
        sin((j * Math.PI) / 36) * r,
        z + s * (depth + 0.03),
      ];
      q.quad(
        ring(i, 7.12),
        ring(i, 7.77),
        ring(i + 1, 7.77),
        ring(i + 1, 7.12),
        i % 2 ? pale : stone,
        f.steel,
      );
      q.line(ring(i, 7.15), ring(i + 1, 7.15), 0.108, gold, f.lamp);
    }
  q.box(center - halfSpan - 5, 0.44, z, 11, 1.14, 7.21, stone, f.steel);
}
function festival(q, e, z, height, index) {
  const x = e + 0.95;
  for (const s of [-1, 1]) {
    q.rod([x * s, 0.04, z], [x * s, height + 0.46, z], 0.117, wood, f.tree);
    q.box(x * s, height + 0.46, z, 0.317, 0.24, 0.32, gold, f.lamp);
  }
  const count = e > 8 ? 21 : 13;
  q.cable(
    [-x, height, z],
    [x, height, z],
    2.1,
    0.037,
    0x250e17,
    0,
    count,
    (p, i) => {
      if (i === 0 || i === count) return;
      const r = (index + i) % 3 === 0 ? 0.447 : 0.313;
      const drop = 0.24 + (i % 2) * 0.24;
      q.line(p, [p[0], p[1] - drop, p[2]], 0.028, 0x431b13);
      lantern(
        q,
        p[0],
        p[1] - drop - r * 0.86,
        p[2],
        r,
        8,
        index === 1 && i % 3 === 1,
      );
    },
  );
}
function willow(q, x, z, r) {
  const h = 6.5 + r() * 3.61;
  q.rod([x, 0.1, z], [x - 0.6, h * 0.78, z], 0.344, 0x584531, f.tree, 0.142);
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10;
    const p = [x + cos(a) * 2.62, h * (0.78 + r() * 0.23), z + sin(a) * 2.62];
    q.line([x - 0.46, h * 0.71, z], p, 0.16, 0x402932);
    clump(q, p, 2.23, 0x598767, r, true);
    for (let j = 0; j < 6; j++) {
      const end = [
        p[0] + r() * 1.53 - 0.76,
        p[1] - r() * 3 - 3,
        p[2] + r() * 1.48 - 0.72,
      ];
      q.rod(p, end, 0.17, 0x4c7763, f.tree, 0.013, 3);
    }
  }
}
export function china({ q, detail: a, z, e, i, r, actor }) {
  const gates = { 0: [-42, 0], 5: [-272, 17], 10: [-509, 19] };
  if (gates[i]) gate(q, gates[i][0], e, gates[i][1]);
  const bridge = [2, 3, 4, 8, 9].includes(i);
  for (const s of [-1, 1]) {
    const quay = !bridge && (s < 0 || [5, 6, 7, 11].includes(i));
    const x = (e + 0.21) * s;
    for (let j = -21; j <= 21; j += 6) railing(q, x, z + j, 2);
    if (quay) {
      q.box((e + 12) * s, 0.138, z, 23.85, 0.316, 48.04, 0xa27f66, f.steel);
      for (let k = 0; k < 4; k++) {
        const cz = z + 18 - k * 12;
        if (k === 2 && i % 2 === 0) willow(q, s * (e + 2.41), cz, r);
        hall(
          q,
          a,
          s * (e + 7.4 + r() * 1.7),
          cz,
          1 + Math.floor(r() * 3.62),
          i * 4 + k + (s < 0 ? 3 : 7),
        );
      }
    } else {
      for (let k = 0; k < 21; k++) {
        const x = s * (e + 2.27 + r() * 46),
          cz = z - 23 + r() * 46;
        q.box(x, 0.078, cz, 0.55, 0.112, 0.55, 0xd71a01, f.foil);
        q.lathe(
          x,
          0.14,
          cz,
          [
            [0.18, 0],
            [0.24, 0.45],
            [0.092, 0.544],
            [0, 0.55],
          ],
          6,
          0xffb32a,
          f.flame,
        );
      }
      if (i % 2 === 0 || s > 0)
        junk(
          q,
          s * (e + 10.5 + r() * 8),
          z + 7 * r(),
          0.76 + r() * 0.55,
          0.7 + r() * 1.4,
          r,
        );
      for (let k = 0; k < 2; k++) {
        const cx = s * (e + 41 + r() * 19);
        const cz = z + 12 - 24 * k;
        q.box(cx, 0.47, cz, 22.27, 1.75, 24, 0x514e48, f.steel);
        hall(q, a, cx, cz, 2 + Math.floor(r() * 3), i * 2 + k, 16.2);
      }
    }
    for (const j of [-16, 0, 16]) {
      const cx = x + s * 0.11,
        zz = z + j;
      q.rod([cx, 0.69, zz], [cx, 3.3, zz], 0.076, red, f.wood);
      q.box(cx, 3.42, zz, 0.14, 0.15, 0.82, wood);
      lantern(q, cx, 2.83, zz + 0.37, 0.381, 8);
      q.box(cx, 3.55, zz, 0.54, 0.15, 0.91, gold, f.rail);
      q.lathe(
        cx,
        3.59,
        zz,
        [
          [0.58, 0],
          [0.16, 0.18],
          [0, 0.4],
        ],
        6,
        0x314252,
      );
    }
  }
  if (i === 3) moonBridge(q, e, z + 1);
  if (i === 1 || i === 4 || i === 9 || i === 11) {
    const sign = i === 4 || i === 11 ? -1 : 1,
      x = sign * (e + (i === 1 ? 14.16 : 22.23));
    q.box(x, 0.324, z, 15, 0.81, 16, 0x887356, f.steel);
    pagoda(q, x, z, i === 1 ? 7 : 5, i === 9 ? 1.34 : 1);
  }
  if ([1, 5, 6, 7, 10, 11].includes(i)) {
    for (let j = 0; j < 3; j++)
      festival(q, e, z + 16 - 16 * j, 9.72 + (j % 2) + 0.9 * r(), j);
  }
  // A cluster of floating sky lanterns. The nearest rise independently.
  for (let j = 0; j < 30; j++) {
    const x = (r() - 0.5) * 117,
      y = 8 + 46 * r(),
      cz = z + (r() - 0.5) * 48;
    const h = 0.57 + r() * 1.12;
    q.lathe(
      x,
      y,
      cz,
      [
        [0.23 * h, 0],
        [0.4 * h, 0.42 * h],
        [0.34 * h, 0.94 * h],
        [0, 1.02 * h],
      ],
      6,
      r() > 0.25 ? 0xff7219 : 0xffb444,
      f.flame,
    );
  }
  for (let j = 0; j < 5; j++) {
    const p = z - 20 + 40 * r(),
      x = 7 + r() * 29,
      phase = r() * tau,
      level = 7 + r() * 18;
    actor(
      "lift",
      (l) =>
        l.lathe(
          0,
          0,
          0,
          [
            [0.24, 0],
            [0.52, 0.86],
            [0.41, 1.42],
            [0, 1.53],
          ],
          8,
          0xff711b,
          f.flame,
        ),
      -p,
      (m, t) => {
        m.position.y = level + 4.91 * sin((t * tau) / 15 + phase);
        m.position.x =
          x * (j % 2 ? 1 : -1) + 1.82 * cos((t * tau) / 15 + phase);
      },
      117,
    );
  }
}
