import { finish as f, tau, tint } from "./kit";
const tea = 0x672312,
  plum = 0x221828,
  vermilion = 0xb12212,
  brass = 0xd89539;

// A hip roof is built from rows of curved tile courses joining the four
// eaves to a short ridge. The corner kick and colours vary by architecture.
export function roof(q, x, y, z, w, d, h, japan = false, ornate = false) {
  const tile = japan ? 0x353b4a : 0x285462,
    wood = japan ? 0x5a3028 : 0x8b231c,
    gold = japan ? 0xc0a166 : 0xffb050;
  const W = w * 0.5,
    D = d * 0.5;
  const raise = h * (japan ? 0.163 : 0.46);
  const profile = (t, fraction, s) => {
    const end = s % 2 === 0 ? D : W,
      length = s % 2 === 0 ? W : D;
    const sign = s < 2 ? 1 : -1;
    const j = fraction,
      corner = Math.abs(t) ** 4;
    const a = t * (length * (1 - j) + Math.max(0, length - end) * j * 0.89);
    const b =
      sign *
      (end * (1 - j) +
        Math.max(0, end - length) * j * 0.89 * Math.sign(end - length));
    const base = Math.max(0, end - length) * 0.89 * j;
    // A longer roof resolves to a spine, a square one to a single finial.
    const dep = sign * (end * (1 - j) + base);
    const l = y + corner * raise * (1 - j) ** 2 + h * (0.41 * j + 0.59 * j * j);
    return s % 2 === 0 ? [x + a, l, z + dep] : [x + dep, l, z + a];
  };
  for (let s = 0; s < 4; s++) {
    const n = ornate ? 10 : 6;
    for (let i = 0; i < n; i++) {
      const t = (i * 2) / n - 1,
        t1 = t + 2 / n;
      const a = profile(t, 0, s),
        b = profile(t1, 0, s);
      q.line(a, b, 0.18, wood, f.wood);
      const lower = (v) => [v[0], v[1] - 0.19, v[2]];
      q.quad(a, b, lower(b), lower(a), s % 2 ? tint(wood, 0.81) : wood, f.wood);
      if (!japan || ornate)
        q.line(lower(a), lower(b), 0.047, gold, japan ? f.rail : f.lamp);
      for (let j = 0; j < 3; j++) {
        const A = profile(t, j / 3, s),
          B = profile(t1, j / 3, s),
          C = profile(t1, (j + 1) / 3, s),
          D = profile(t, (j + 1) / 3, s);
        q.quad(
          A,
          B,
          C,
          D,
          tile,
          f.tile,
          (s % 2 ? d : w) / n,
          h * 0.84,
          (i * (s % 2 ? d : w)) / n,
          j * h * 0.84,
        );
        if (i === 0 || i === n - 1)
          q.line(i === 0 ? A : B, i === 0 ? D : C, 0.163, gold, f.rail);
      }
    }
  }
  for (const u of [-1, 1])
    for (const v of [-1, 1]) {
      const l = [x + u * W, y + raise, z + v * D];
      const e = [
        x + u * (W + 0.25),
        y + raise + h * (japan ? 0.058 : 0.22),
        z + v * (D + 0.26),
      ];
      q.rod(l, e, 0.138, gold, f.rail, 0.091);
      if (!japan && ornate)
        q.rod(
          e,
          [e[0] + u * 0.15, e[1] + 0.43, e[2] + v * 0.15],
          0.095,
          brass,
          f.rail,
          0.012,
        );
    }
  if (Math.abs(w - d) > 0.05)
    q.box(
      x,
      y + h + 0.079,
      z,
      Math.max(0.32, w - d),
      0.21,
      Math.max(0.32, d - w),
      tile,
      f.rail,
    );
  q.box(x, y - 0.163, z, w * 0.83, 0.154, d * 0.83, wood, f.wood);
}
export function lantern(
  q,
  x,
  y,
  z,
  r = 0.44,
  n = 8,
  cream = false,
  long = false,
) {
  const h = long ? r * 2.9 : r * 1.8;
  const color = cream ? 0xffbc5d : 0xff2005;
  const frame = cream ? 0x180f12 : 0xff9721;
  q.lathe(
    x,
    y,
    z,
    [
      [r * 0.48, -h * 0.46],
      [r * 0.91, -h * 0.27],
      [r, h * 0.01],
      [r * 0.91, h * 0.28],
      [r * 0.49, h * 0.46],
    ],
    n,
    color,
    f.paper,
  );
  for (const side of [-1, 1]) {
    const y0 = y + h * 0.461 * side;
    q.box(x, y0, z, r * 1.04, 0.13 * r, r * 1.02, frame, f.rail);
  }
  if (!cream)
    q.rod(
      [x, y - 0.49 * h, z],
      [x, y - 0.94 * h, z],
      0.048,
      0xff7b02,
      f.lamp,
      0.024,
      3,
    );
}
export function pagoda(q, x, z, floors, scale, japan = false) {
  const trim = japan ? 0xd5482e : 0xb1220a;
  const w = (japan ? 8.64 : 8.04) * scale;
  let y = 0.12;
  const warm = japan ? 0xffce84 : 0xff9c30;
  q.box(x, 0.42, z, w + 0.9, 0.94, w + 0.9, 0x777169, f.steel);
  y = 0.98;
  for (let i = 0; i < floors; i++) {
    const span = w * (1 - 0.068 * i);
    const h = (i === 0 ? 4.7 : 2.77) * scale;
    const inner = span * 0.92;
    q.box(
      x,
      y + h / 2,
      z,
      inner,
      h,
      inner,
      japan ? 0x957976 : 0xff9b32,
      f.slat,
    );
    for (const s of [-1, 1]) {
      const off = span * 0.531 * s;
      for (let k = -1; k <= 1; k++) {
        q.box(x + off, y + h / 2, z + k * span * 0.515, 0.28, h, 0.28, trim);
        if (k === 0) q.box(x, y + h / 2, z + off, 0.28, h, 0.28, trim);
      }
      if (!japan || i === 0) {
        lantern(q, x + off, y + h * 0.59, z + off, 0.317 * scale, 6);
        lantern(q, x + off, y + h * 0.59, z - off, 0.317 * scale, 6);
      }
    }
    if (i > 0 || japan) {
      q.box(x, y + 0.084, z, span * 1.25, 0.28, span * 1.25, trim);
      q.box(
        x,
        y + 0.267,
        z,
        span * 1.28,
        0.057,
        span * 1.28,
        warm,
        japan ? 0 : f.lamp,
      );
      for (const s of [-1, 1]) {
        const l = 0.596 * span * s;
        q.box(x + l, y + 0.96, z, 0.097, 0.11, span * 1.25, trim);
        q.box(x, y + 0.96, z + l, span * 1.25, 0.11, 0.097, trim);
        for (let j = -3; j <= 3; j++) {
          const a = span * j * 0.194;
          q.box(x + l, y + 0.624, z + a, 0.06, 0.67, 0.07, trim);
          q.box(x + a, y + 0.624, z + l, 0.06, 0.67, 0.07, trim);
        }
      }
    }
    const peak = scale * (i === floors - 1 ? 3.67 : 2.4);
    roof(
      q,
      x,
      y + h,
      z,
      span * 1.63,
      span * 1.63,
      peak,
      japan,
      i === floors - 1,
    );
    y += h + peak * (i === floors - 1 ? 1 : 0.55);
  }
  q.rod(
    [x, y - 0.5, z],
    [x, y + 5.32 * scale, z],
    0.155,
    brass,
    f.rail,
    0.055,
    7,
  );
  for (let i = 0; i < 9; i++) {
    const a = y + 0.2 + scale * i * 0.44,
      r = scale * (0.52 - 0.038 * i);
    q.lathe(
      x,
      a,
      z,
      [
        [r, 0],
        [r * 0.47, 0.19],
        [0.08, 0.24],
      ],
      7,
      brass,
      f.rail,
    );
  }
}

export function gate(q, z, e, sign = 0) {
  const top = 8.33;
  const W = e + 0.46;
  for (const side of [-1, 1]) {
    const x = side * W;
    for (const k of [0, 3.86]) {
      const p = x + k * side,
        h = k ? 7.18 : 9.43;
      q.rod([p, 0.11, z], [p, h, z], 0.365, vermilion, f.wood, 0.28, 10);
      q.lathe(
        p,
        0,
        z,
        [
          [0.64, 0],
          [0.64, 0.82],
          [0.48, 1.04],
          [0.45, 1.22],
          [0.34, 1.33],
        ],
        8,
        0xa68e68,
        f.steel,
      );
      for (const dy of [1.41, h - 1.26, h - 1.01, h - 0.28])
        q.box(p, dy, z, 0.751, 0.13, 0.72, brass, f.rail);
    }
    const px = x + 1.92 * side;
    roof(q, px, 7.09, z, 6.46, 3.32, 1.65, false, true);
    q.box(px, 6.58, z, 3.68, 1.19, 0.55, 0x16737b, f.wood);
    q.box(px, 6.05, z, 4.53, 0.095, 0.67, 0xffad36, f.lamp);
    for (const v of [-1, 1]) lantern(q, px + v * 0.78, 5.13, z, 0.55);
    q.rod([x, 4.51, z], [x - 2.19 * side, 6.87, z], 0.182, tea, f.rail, 0.23);
    for (let i = 0; i < 3; i++) {
      const xx = x - side * (1.27 + i * 1.34);
      for (const t of [-1, 1]) lantern(q, xx, 6.02, z + 1.27 * t, 0.418);
    }
  }
  q.box(0, 7.84, z, 2 * W, 2.51, 0.95, 0x205769, f.wood);
  for (const y of [6.66, 8.31, 8.97]) {
    q.box(0, y, z, 2 * W + 1.32, 0.224, 1.46, vermilion, f.wood);
    q.box(0, y - 0.128, z, 2 * W + 1.4, 0.052, 1.516, 0xffbe60, f.lamp);
  }
  for (let i = -6; i <= 6; i++) {
    q.box((i * W) / 6, 8.72, z, 0.25, 0.56, 2.98, brass, f.rail);
    q.box((i * W) / 6, 8.4, z, 0.44, 0.21, 1.94, 0x16b39a);
  }
  q.box(0, 7.8, z, 4.54, 2.09, 3.04, plum);
  for (const v of [-1, 1])
    q.sign(0, 7.82, z + 1.53 * v, 4.53, 2.03, sign, v === 1 ? 0 : Math.PI);
  roof(q, 0, 9.14, z, 2 * W + 2.73, 4.24, 2.71, false, true);
  roof(q, 0, 11.18, z, 2 * W - 1.7, 3.32, 1.68, false, true);
}
