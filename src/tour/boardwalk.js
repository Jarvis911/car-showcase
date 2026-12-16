import { finish as f, tau } from "./kit";
const black = 0x282735,
  ivory = 0xfff1d2,
  gold = 0xffb62b;
const aqua = 0x1cc6d5,
  coral = 0xff3e5e;
const { cos, sin } = Math;

// Miami's horizontal yellow signal housings and mast arms. Enough
// clearance under the center span for the highest tracking position.
export function signalBridge(q, e, z) {
  const pole = -e - 0.55;
  q.rod([pole, 0, z], [pole, 8.34, z], 0.153, 0x64616a, f.rail, 0.092, 9);
  q.lathe(
    pole,
    0,
    z,
    [
      [0.33, 0],
      [0.33, 0.25],
      [0.226, 0.49],
      [0.19, 0.98],
      [0.14, 1.1],
    ],
    8,
    0x41424b,
    f.rail,
  );
  q.rod([pole, 6.82, z], [e * 0.87, 6.82, z], 0.128, 0x414453, f.rail, 0.074);
  q.line([pole, 8.23, z], [3.13, 6.82, z], 0.049, 0x273143);
  q.box(pole, 1.19, z, 0.37, 0.43, 0.41, gold);
  for (let index = -1; index <= 1; index++) {
    const x = index * e * 0.593;
    q.box(x, 6.6, z + 0.13, 0.09, 0.51, 0.12, black);
    q.box(x, 6.21, z + 0.11, 1.49, 0.58, 0.27, gold, f.rail);
    q.box(x, 6.21, z + 0.262, 1.376, 0.487, 0.057, black);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * 0.429;
      q.rod(
        [xx, 6.21, z + 0.292],
        [xx, 6.21, z + 0.344],
        0.162,
        i === 1 ? 0x11eb8e : i === 0 ? 0x5c3315 : 0x5f1f21,
        i === 1 ? f.lamp : f.rail,
        0.161,
        14,
      );
      const face = (t) => [
        xx + 0.162 * cos(t),
        6.21 + 0.162 * sin(t),
        z + 0.345,
      ];
      for (let k = 0; k < 14; k++) {
        const center = [xx, 6.21, z + 0.345];
        q.quad(
          center,
          face((tau * k) / 14),
          face((tau * (k + 1)) / 14),
          center,
          i === 1 ? 0x11eb8e : i === 0 ? 0x4a3315 : 0x5f1f21,
          i === 1 ? f.lamp : f.rail,
        );
      }
      q.box(xx, 6.41, z + 0.369, 0.347, 0.031, 0.17, black);
      q.box(xx, 6.21, z - 0.058, 0.325, 0.358, 0.072, 0xde8726);
    }
  }
  q.box(pole + 0.11, 3.29, z + 0.16, 0.67, 0.86, 0.516, gold, f.steel);
  q.box(pole + 0.11, 3.29, z + 0.43, 0.566, 0.747, 0.053, black);
  q.rod(
    [pole + 0.11, 3.29, z + 0.46],
    [pole + 0.11, 3.29, z + 0.503],
    0.182,
    coral,
    f.lamp,
  );
}

// A raised, pastel lifeguard hut, with slatted shutters, a ramp, a shaded
// deck, rescue float and two-colour warning flag above the roof.
export function beachHut(q, a, x, z, mirror) {
  const sea = mirror ? coral : aqua;
  const trim = mirror ? 0xffc438 : 0xff586f;
  const rotation = -0.48;
  const at = (u, y, w) => [
    x + cos(rotation) * u + sin(rotation) * w,
    y,
    z - sin(rotation) * u + cos(rotation) * w,
  ];
  const box = (u, y, w, b, h, d, c, m = 0) =>
    q.box(...at(u, y, w), b, h, d, c, m, rotation);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      q.rod(
        at(1.32 * s, 0.04, 1.33 * t),
        at(0.97 * s, 1.87, 0.94 * t),
        0.174,
        0x7c4e38,
        f.wood,
      );
      q.rod(
        at(1.28 * s, 0.41, 1.19 * t),
        at(0.92 * s, 1.91, -0.89 * t),
        0.089,
        0xf1d39c,
        f.wood,
      );
    }
    for (const t of [-1, 0, 1]) {
      q.rod(
        at(2.14 * s, 1.74, t * 2.27),
        at(2.14 * s, 2.93, t * 2.27),
        0.056,
        ivory,
        f.steel,
      );
    }
    for (const y of [2.32, 2.92])
      box(2.14 * s, y, 0, 0.091, 0.089, 4.68, ivory);
    box(s * 1.31, 2.93, 2.23, 1.81, 0.088, 0.089, ivory);
    box(s * 0.57, 2.45, 2.29, 0.093, 1.11, 0.093, ivory);
  }
  box(0, 1.82, 0, 4.64, 0.36, 4.87, sea, f.wood);
  box(0, 2.65, -0.38, 3.34, 1.36, 2.99, trim, f.wood);
  box(0, 3.99, -0.38, 3.34, 1.38, 2.92, 0x225566, f.room);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1])
      box(1.67 * s, 4.03, 1.46 * t - 0.38, 0.152, 1.69, 0.152, ivory);
    box(1.68 * s, 4, -0.38, 0.12, 1.53, 0.132, ivory);
    box(0.78 * s, 4, 1.11, 0.117, 1.42, 0.128, ivory);
  }
  for (const y of [3.25, 4.69]) box(0, y, -0.38, 3.64, 0.192, 3.29, ivory);
  box(0, 4.93, -0.39, 4.53, 0.32, 4.25, sea);
  box(0, 5.12, -0.39, 4.71, 0.096, 4.37, trim, f.lamp);
  for (let j = 0; j < 10; j++)
    box(0, 1.92 - j * 0.18, 2.51 + j * 0.257, 1.15, 0.135, 0.28, ivory, f.wood);
  for (const side of [-1, 1])
    q.rod(
      at(side * 0.61, 2.86, 2.29),
      at(side * 0.61, 1.09, 4.88),
      0.052,
      sea,
      f.rail,
    );
  q.rod(at(0.89, 5, 0), at(0.89, 7.81, 0), 0.045, black);
  for (let k = 0; k < 3; k++) {
    const p = (u) =>
      at(0.89 + u * 0.59, 7.76 - u * 0.084, 0.13 * sin(u * 1.67));
    const b = (u) => {
      const v = p(u);
      v[1] -= 0.81;
      return v;
    };
    q.quad(p(k), p(k + 1), b(k + 1), b(k), k === 2 ? gold : trim, f.foil);
  }
  for (let k = 0; k < 24; k++) {
    const t = (k * tau) / 24,
      r = (a, b) => at(-1.67 + 0.397 * cos(a), 2.65 + 0.397 * sin(a), 1.31 + b);
    a.rod(
      r(t, 0),
      r(t + tau / 24, 0),
      0.109,
      Math.floor(k / 3) % 2 ? ivory : coral,
      f.rail,
    );
  }
}

export function streetLife(a, s, x, z, k) {
  // Bicycle parked against a U-shaped rack.
  const X = x + s * 0.92;
  for (const t of [-1, 1]) {
    const cz = z + t * 0.61;
    const at = (p, r) => [X, 0.538 + r * cos(p), cz + r * sin(p)];
    for (let i = 0; i < 18; i++) {
      const p = (i * tau) / 18;
      a.line(at(p, 0.354), at(p + tau / 18, 0.354), 0.051, black);
      a.line(at(p, 0.323), [X, 0.538, cz], 0.013, 0xccb9ad);
    }
    a.rod(
      [X, 0.541, cz],
      [X, 1.111, z + t * 0.326],
      0.032,
      k ? coral : aqua,
      f.rail,
    );
    a.rod([X, 0.541, cz], [X, 0.58, z - 0.091], 0.033, black);
    a.rod(
      [X, 1.111, z + t * 0.326],
      [X, 0.58, z - 0.091],
      0.028,
      k ? coral : aqua,
      f.rail,
    );
  }
  a.line([X, 1.05, z - 0.32], [X, 1.05, z + 0.32], 0.062, k ? coral : aqua);
  a.rod(
    [X - 0.23, 1.147, z + 0.326],
    [X + 0.23, 1.147, z + 0.326],
    0.027,
    black,
  );
  a.box(X, 1.14, z - 0.336, 0.22, 0.094, 0.28, 0x31232c);
  const bx = x + s * 1.19,
    bz = z + 3.11;
  for (let i = 0; i < 4; i++) {
    a.box(bx + i * s * 0.15, 0.58, bz, 0.124, 0.095, 2.59, 0xb57040, f.wood);
    a.box(
      bx + 0.49 * s,
      0.79 + i * 0.13,
      bz,
      0.098,
      0.098,
      2.59,
      0xc48344,
      f.wood,
    );
  }
  for (const t of [-1, 1])
    a.box(bx + 0.27 * s, 0.43, bz + t * 0.88, 0.53, 0.55, 0.095, black);
  const xx = x + s * 0.65,
    cz = z + 6.42;
  a.lathe(
    xx,
    0.15,
    cz,
    [
      [0.21, 0],
      [0.22, 0.183],
      [0.14, 0.224],
      [0.14, 0.622],
      [0.217, 0.656],
      [0.122, 0.834],
      [0, 0.859],
    ],
    9,
    0xd91916,
    f.steel,
  );
  a.rod([xx - 0.245, 0.637, cz], [xx + 0.232, 0.637, cz], 0.077, 0xc32c20);
}
