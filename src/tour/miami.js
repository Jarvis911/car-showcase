import { Matrix4 } from "three";
import { signalBridge, beachHut, streetLife } from "./boardwalk";
import { finish as f, tau, tint } from "./kit";
import { arc, birds, clump, lamp, kerb, palm, railing } from "./props";
const { sin, cos } = Math;
const pink = 0xff3869,
  mint = 0x33f3f1,
  amber = 0xffae56;
function hotel(q, a, x, z, index, r) {
  const s = Math.sign(x),
    h = 11 + 3.44 * (index % 4),
    w = 10.97;
  const color = [0xffdec0, 0xffa8ae, 0x80bed2, 0xb1e9db, 0xffd196][index % 5];
  const neon = [pink, mint, amber, 0x59bfff, 0xfd519d][index % 5];
  const panel = s * Math.PI * -0.5;
  const facade = (y, offset, ww, hh, d, c, m = 0) =>
    q.box(x + s * offset, y, z, d, hh, ww, c, m);
  facade((h + 4.24) * 0.5, 5.51, w, h - 4.24, 11, color);
  facade(2.15, 5.75, w, 4.26, 10.5, 0x422433, f.room);
  facade(4.16, 1.25, w, 0.26, 6.15, color);
  facade(4.21, -1.83, w, 0.093, 0.1, neon, f.lamp);
  facade(3.99, -1.78, w, 0.052, 0.088, mint, f.lamp);
  facade(h, 5.51, w + 0.35, 0.48, 11.88, tint(color, 0.78));
  facade(h + 0.22, -0.429, w + 0.31, 0.108, 0.092, neon, f.lamp);
  for (let i = 0; i < 3; i++) {
    facade(h + 0.6 + i * 0.62, 2.32, 6.72 - i * 1.04, 0.72, 5.2, color);
    facade(
      h + 0.92 + i * 0.62,
      -0.293,
      6.72 - i * 1.04,
      0.07,
      0.111,
      neon,
      f.lamp,
    );
  }
  for (let i = 5.91; i < h - 1.3; i += 3.22) {
    for (let j = -1; j < 2; j++) {
      let zz = z + j * 3.51;
      q.box(x, i + 0.48, zz, 0.16, 2.24, 2.65, 0x396881, f.room);
      q.box(x - s * 0.115, i + 0.48, zz, 0.095, 2.3, 0.089, 0xe9d5b9);
      q.box(x - s * 0.176, i - 0.67, zz, 0.46, 0.13, 2.98, color);
    }
    facade(i + 1.78, -0.26, w + 0.29, 0.24, 0.81, color);
    facade(i + 1.8, -0.677, w + 0.31, 0.048, 0.079, neon, f.lamp);
    for (const j of [-1, 1]) {
      q.box(
        x + s * 4.6,
        i + 0.4,
        z + j * 5.5,
        7.92,
        2.11,
        0.13,
        0x705264,
        f.room,
      );
      q.box(
        x + s * 4.6,
        i + 1.8,
        z + j * 5.68,
        7.96,
        0.064,
        0.086,
        neon,
        f.lamp,
      );
    }
  }
  for (const j of [-1, 1]) {
    const zz = z + j * 4.93;
    q.lathe(
      x,
      0,
      zz,
      [
        [0.33, 0],
        [0.33, 0.58],
        [0.24, 0.72],
        [0.24, 3.86],
        [0.42, 4.11],
      ],
      10,
      0xffbb9d,
      f.rail,
    );
    q.box(x - s * 0.05, h * 0.5 + 1, zz, 0.46, h + 1.97, 0.76, color);
    q.box(x - s * 0.302, h * 0.5 + 1, zz, 0.046, h + 1.8, 0.103, neon, f.lamp);
    a.box(x - s * 0.244, 1.83, zz, 0.28, 0.73, 0.19, 0xffc75c, f.lamp);
  }
  q.sign(x - s * 0.65, h - 0.79, z, 7.99, 1.64, index % 24, panel);
  q.sign(x - s * 0.24, 3.18, z, 6.98, 0.98, index % 24, panel);
  // Projecting double-sided roof blade with individual neon tubes.
  if (index % 3 !== 2) {
    const xx = x - s * 1.8,
      zz = z + 3.69;
    q.box(xx, 7.42, zz, 2.18, 6.08, 0.56, 0x342037, f.steel);
    for (const sign of [-1, 1]) {
      q.sign(
        xx,
        7.52,
        zz + 0.29 * sign,
        1.89,
        5.58,
        24 + (index % 8),
        sign < 0 ? Math.PI : 0,
      );
      q.box(xx + sign, 7.45, zz, 0.11, 6.31, 0.63, neon, f.lamp);
    }
  }
  // Marquee bulbs, polished door handles and a striped canvas awning.
  for (let j = -9; j <= 9; j++) {
    a.box(x - s * 1.5, 3.96, z + j * 0.552, 0.26, 0.1, 0.18, 0xffda88, f.lamp);
    const k = z + j * 0.466;
    a.quad(
      [x + s * 0.34, 2.98, k],
      [x + s * 0.34, 2.98, k + 0.466],
      [x - s * 0.82, 2.36, k + 0.466],
      [x - s * 0.82, 2.36, k],
      j % 2 ? color : 0xfff1d5,
      f.foil,
    );
  }
  for (const u of [-1, 1]) {
    a.box(
      x + s * 0.457,
      1.47,
      z + u * 0.202,
      0.101,
      0.54,
      0.093,
      0xffbc6a,
      f.rail,
    );
  }
}

function skyline(q, x, z, h, d, r) {
  const s = Math.sign(x),
    w = 10 + r() * 8,
    c = [0x577ca0, 0x72436a, 0x483f6b, 0x685574][Math.floor(r() * 4)];
  const n = r() < 0.41 ? 10 : 4;
  const light = r() > 0.48 ? 0xff8c5b : 0x55c7fd;
  q.box(x + (s * w) / 2, 2.17, z, w, 4.34, d, 0x985366, f.room);
  q.box(x + (s * w) / 2, 4.52, z, w + 0.85, 0.45, d + 0.97, 0x593546);
  q.box(x - s * 0.45, 4.62, z, 0.08, 0.081, d + 0.86, light, f.lamp);
  if (n === 10) {
    const center = x + (s * w) / 2;
    const outline = (scale, y) => {
      const p = [];
      for (let j = 0; j < 16; j++) {
        const a = (tau * (j + 0.5)) / 16;
        p.push([
          center +
            Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.54 * w * 0.5 * scale,
          y,
          z + Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.54 * d * 0.5 * scale,
        ]);
      }
      return p;
    };
    const a = outline(1, 4.8),
      b = outline(1, h);
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length;
      q.quad(
        a[j],
        a[k],
        b[k],
        b[j],
        c,
        f.glass,
        Math.hypot(a[k][0] - a[j][0], a[k][2] - a[j][2]),
        h - 4.8,
      );
      q.line(a[j], b[j], 0.11, 0xa09caf);
      if (j % 4 === 0) q.line(a[j], b[j], 0.126, light, f.lamp);
    }
    for (let y = 5; y < h; y += 3.47) {
      const ring = outline(1.06 + 0.07 * sin(y * 0.184), y);
      for (let j = 0; j < 16; j++) {
        const next = (j + 1) % 16;
        q.line(ring[j], ring[next], 0.22, 0xffdfc5);
        if (y % 14 < 3.5) q.line(ring[j], ring[next], 0.074, light, f.lamp);
      }
    }
  } else {
    q.box(x + (s * w) / 2, (h + 4.8) / 2, z, w, h - 4.8, d, c, f.glass);
    const corner = x - s * 0.07;
    for (let i = 0; i <= 6; i++) {
      const zz = z + d * (i / 6 - 0.5);
      q.box(
        corner,
        (h + 4.8) * 0.5,
        zz,
        0.21,
        h - 4.8,
        0.21,
        i % 3 ? 0x92698e : light,
        i % 3 ? 0 : f.lamp,
      );
    }
    if (r() > 0.4)
      for (let k = 0; k < 4; k++) {
        let y = 6 + k * 12;
        if (y + 12 < h)
          for (const u of [-1, 1])
            q.line(
              [x - s * 0.33, y, z - u * d * 0.49],
              [x - s * 0.33, y + 12, z + u * d * 0.49],
              0.168,
              0xe6ded9,
            );
      }
    for (let y = 8; y < h; y += 6.94)
      q.box(x + (s * w) / 2, y, z, w + 0.16, 0.145, d + 0.19, 0xc8cadf);
  }
  q.box(x + (s * w) / 2, h, z, w + 0.4, 0.29, d + 0.3, light, f.lamp);
  q.box(x + s * w * 0.5, h + 1.7, z, w * 0.63, 3.42, d * 0.62, c, f.glass);
  q.box(
    x + s * w * 0.44,
    h + 3.53,
    z,
    w * 0.58,
    0.11,
    d * 0.58,
    0xff3854,
    f.lamp,
  );
  q.rod([x + s * w * 0.5, h, z], [x + s * w * 0.5, h + 7, z], 0.107, 0x777588);
}

function eye(q, e, z, actor) {
  const radius = 18.5,
    x = e + 17.12,
    y = 22.75,
    rot = -0.76;
  const at = (w, h, d) => [
    x + cos(rot) * w + sin(rot) * d,
    h,
    z - sin(rot) * w + cos(rot) * d,
  ];
  for (const s of [-1, 1]) {
    for (const dx of [-7, 7])
      q.rod(
        at(dx, 0.32, s * 6),
        at(0, y, s * 2.5),
        0.67,
        0xbbc4c8,
        f.rail,
        0.39,
      );
    q.rod(at(0, y, 0), at(0, y, s * 3.24), 1.58, 0x51436a);
  }
  q.box(x, 1.08, z, 19, 2.21, 16, 0x684a5e, f.room, rot);
  actor(
    "bayside-wheel",
    (a) => {
      for (const sign of [-1, 1])
        for (const j of [0, 1, 2]) {
          arc(
            a,
            0,
            0,
            sign * 1.15,
            radius - j * 0.57,
            radius - j * 0.57,
            j === 1 ? 0.21 : 0.122,
            0,
            tau,
            96,
            j === 0 ? 0xff336e : j === 1 ? 0xffc985 : 0x57fff2,
            j !== 1 ? f.lamp : 0,
          );
        }
      for (let i = 0; i < 32; i++) {
        const phi = (tau * i) / 32;
        const edge = [cos(phi) * radius, sin(phi) * radius];
        for (const side of [-1, 1]) {
          a.line([0, 0, 2.12 * side], [...edge, side * 1.12], 0.047, 0xb896a3);
          a.line(
            [1.74 * cos(phi + 0.19), 1.74 * sin(phi + 0.19), 0],
            [...edge, side],
            0.047,
            0xc28d93,
          );
          a.line(
            [edge[0] * 0.21, edge[1] * 0.21, 0],
            [...edge, side],
            0.068,
            i % 2 ? 0xff587f : 0xffd072,
            f.lamp,
          );
          a.line([...edge, side], [...edge, 0], 0.16, 0xc9c5ad);
        }
      }
      arc(a, 0, 0, 2.53, 2.37, 2.37, 0.23, 0, tau, 32, 0xffcb6d, f.lamp);
    },
    -z,
    (m, t) => {
      m.position.x = x;
      m.position.y = y;
      m.rotation.set(0, rot, (tau / 120) * t, "YXZ");
    },
    252,
  );
  // The rim turns while each gondola hangs level on its own pivot.
  const pivot = new Matrix4();
  for (const k of [0, 1]) {
    const color = k ? 0xffbe65 : 0xfb3787,
      count = k ? 24 : 8;
    actor(
      "wheel-cabin" + k,
      (a) => {
        a.box(0, -0.63, 0, 1.81, 1.19, 2.41, 0x254686, f.glass);
        a.box(0, -1.26, 0, 1.84, 0.24, 2.55, 0x44466c, f.steel);
        a.box(0, -0.03, 0, 1.93, 0.126, 2.66, 0xfffde3, f.rail);
        for (const v of [-1, 1]) {
          a.box(0, -1.18, 1.254 * v, 1.79, 0.113, 0.082, color, f.lamp);
          a.box(0, -0.53, 1.23 * v, 1.71, 0.72, 0.068, color, f.paper);
          a.box(0, -0.62, 1.27 * v, 0.062, 1.04, 0.045, 0x30313c);
          for (const u of [-1, 1])
            a.rod(
              [0.77 * u, -1.24, 1.23 * v],
              [0.79 * u, -0.04, 1.23 * v],
              0.046,
              0xe2caab,
              f.rail,
            );
        }
      },
      -z,
      (m, t) => {
        m.position.x = x;
        m.position.y = y;
        m.rotation.y = rot;
        for (let i = 0; i < count; i++) {
          const sector = k ? i + 1 + Math.floor(i / 3) : i * 4;
          const phi = tau * (sector / 32 + t / 120);
          m.setMatrixAt(
            i,
            pivot.makeTranslation(radius * cos(phi), radius * sin(phi), 0),
          );
        }
        m.instanceMatrix.needsUpdate = true;
      },
      252,
      count,
    );
  }
}

function yacht(q, x, z, d, r) {
  const a = 0.13 + r() * 0.7;
  const local = (i, y, k) => [
    x + i * cos(a) + k * sin(a),
    y,
    z - i * sin(a) + k * cos(a),
  ];
  q.box(x, 0.23, z, d * 0.25, 0.6, d, 0xeee2ce, f.rail, a);
  for (const s of [-1, 1]) {
    q.quad(
      local(s * d * 0.13, 0.54, d * 0.499),
      local(s * d * 0.13, 0.54, -d * 0.49),
      local(s * d * 0.11, 0.025, -d * 0.45),
      local(s * d * 0.095, 0.03, d * 0.46),
      0x8cbbcf,
    );
    q.line(
      local(s * d * 0.13, 0.37, d * 0.49),
      local(s * d * 0.13, 0.37, -d * 0.47),
      0.073,
      0xffc597,
      f.lamp,
    );
  }
  q.box(x, 0.81, z, d * 0.22, 0.64, d * 0.67, 0x314375, f.glass, a);
  q.box(x, 1.19, z, d * 0.22, 0.15, d * 0.67, 0xffe9d4, f.rail, a);
  if (r() > 0.46) {
    q.rod([x, 1.13, z], [x, d * 1.52, z], 0.056, 0xe6e3f4);
    for (const s of [-1, 1]) {
      const p = local(0.01, d * (s > 0 ? 1.46 : 1.23), 0);
      q.quad(
        local(0, 1.35, s * 0.22),
        local(s * d * 0.146, 1.56, s * d * 0.43),
        p,
        p,
        s === 1 ? 0xfce3ce : 0xaaa7cb,
        f.foil,
      );
    }
  } else {
    q.box(x, 1.51, z, d * 0.17, 0.59, d * 0.37, 0xffdbca, 0, a);
    q.rod([x, 1.65, z], [x, 3.33, z], 0.069, 0xf2dec1);
    q.box(x, 3.32, z, 0.19, 0.126, 0.2, 0xff4422, f.lamp);
  }
}

function causeway(q, e, z) {
  for (const side of [-1, 1]) {
    const x = side * (e + 1.33),
      top = [x * 1.17, 28, z];
    q.rod([x, 0, z], top, 0.95, 0xeaddda, f.rail, 0.526, 6);
    q.line(
      [x - side * 0.76, 0.01, z],
      [top[0] - side * 0.5, top[1], z],
      0.118,
      0x64f6fc,
      f.lamp,
    );
    q.line(
      [x, 0.1, z + 0.95],
      [top[0], top[1], z + 0.55],
      0.115,
      0xef5a69,
      f.lamp,
    );
    q.box(top[0], 28.36, z, 0.34, 0.41, 0.32, 0xff302c, f.lamp);
    for (const dz of [-1, 1])
      for (let i = 1; i < 12; i++) {
        const y = 15.22 + i * 1.03;
        const b = [x + (0.175 * x * y) / 28, y, z];
        q.rod(b, [x, 0.4, z + dz * (6 + i * 3.58)], 0.072, 0xbba594, f.rail);
      }
  }
  q.box(0, 22, z, e * 2.55, 0.87, 1.07, 0xe5c9cb);
  for (const t of [21.54, 22.4])
    q.box(0, t, z, e * 2.55, 0.048, 1.09, 0xff9271, f.lamp);
}
export function railway(q, e, z, actor, id) {
  const rail = id === "miami";
  const color = rail ? 0x446778 : 0x276988;
  q.box(0, 7.37, z, 88, 1.22, 4.53, 0x85696d, f.steel);
  q.box(0, 6.73, z, 88, 0.26, 4.97, 0x3a3241);
  for (const s of [-1, 1]) {
    const x = s * (e + 1.47);
    q.box(x, 3.5, z, 1.11, 7, 3.12, 0xbdb0a4, f.steel);
    q.box(x, 6.1, z, 2.09, 0.85, 3.25, 0xdad1c8);
    for (let j = 0; j < 3; j++)
      q.box(
        0,
        7.39 + j * 0.37,
        z + 2.31 * s,
        88,
        0.09,
        0.12,
        j === 0 ? 0xe9e6d2 : 0x6e4b5a,
        j === 0 ? f.lamp : f.rail,
      );
    for (let j = -10; j <= 10; j++)
      q.box(j * 3.5, 7.75, z + 2.3 * s, 0.096, 1.46, 0.086, 0xbfb7b3, f.rail);
  }
  for (let j = -9; j <= 9; j += 3) {
    q.box(j, 6.55, z, 1.5, 0.08, 1.22, 0xffb455, f.lamp);
    q.box(j, 6.55, z + 2.42, 0.88, 0.044, 0.11, 0xfe5883, f.lamp);
  }
  actor(
    "local",
    (a) => {
      for (let i = -4; i <= 4; i++) {
        const x = 10.57 * i;
        a.box(x, 9.76, 0, 10.3, 2.73, 2.84, 0xfff2dd, f.rail);
        a.box(x, 8.81, 0, 10.39, 0.26, 2.93, color);
        a.box(x, 10.9, 0, 10.27, 0.18, 2.93, rail ? mint : amber, f.lamp);
        a.box(x, 8.21, 0, 9.36, 0.52, 1.91, 0x322a42);
        for (const s of [-1, 1]) {
          a.box(x + s * 4.2, 9.64, 0, 1.42, 2.42, 2.91, 0xa39796);
          a.box(x + s * 4.2, 9.95, 0, 1.06, 1.09, 2.936, 0x36273d, f.room);
        }
        for (let j = -2; j <= 2; j++)
          a.box(x + j * 1.36, 9.96, 0, 1.18, 1.08, 2.91, 0x416890, f.room);
        a.box(x, 11.27, 0, 7.72, 0.265, 2.57, 0x866f82);
      }
    },
    -z,
    (m, t) => {
      m.position.x = (((t * 16) / 15) % 1) * 10.57 - 5.285;
    },
  );
}
export function miami({ q, detail: a, z, e, i, r, actor }) {
  for (const s of [-1, 1]) {
    const bank = (i <= 2 || i === 11) && s > 0;
    const sea = bank || (i >= 3 && i <= 5);
    const x = (e + 0.17) * s;
    for (let j = -21; j <= 21; j += 6) {
      if (sea) railing(q, x, z + j);
      else kerb(q, x, z + j);
    }
    if (!sea) {
      q.box(s * (e + 13.28), 0.056, z, 26.43, 0.183, 48.015, 0xcbaf9c, f.steel);
      for (let j = 0; j < 2; j++) {
        const n = i * 2 + j,
          zz = z + 11.8 - j * 24;
        if (i < 3 || i >= 10) {
          hotel(q, a, s * (e + 4.9), zz + 0.25, n % 24, r);
          hotel(q, a, s * (e + 5.6), zz - 11.4, (n + 5) % 24, r);
          if (!j)
            skyline(q, s * (e + 29), zz - 6, 29 + r() * 42, 16 + r() * 4, r);
        } else {
          skyline(
            q,
            s * (e + 6.1 + r() * 1.4),
            zz,
            39 + r() * 76,
            17.6 + r() * 6,
            r,
          );
          skyline(q, s * (e + 29), zz + 7, 85 + r() * 66, 19 + r() * 8, r);
        }
        streetLife(a, s, (e + 1.46) * s, zz - 1.82, n % 2);
        for (const dx of [0, 12]) {
          const cz = zz + dx - 4.8;
          palm(q, s * (e + 0.9 + r() * 1.19), cz, 6.44 + r() * 5.55, r);
          a.box(s * (e + 1.4), 0.315, cz, 1.84, 0.37, 7.31, 0xbb8263, f.steel);
          for (let k = 0; k < 6; k++)
            clump(
              a,
              [s * (e + 1.43), 0.83, cz + 1.22 * k - 3.12],
              0.84,
              0x48612e,
              r,
              true,
            );
          a.box(s * (e + 0.46), 0.19, cz, 0.075, 0.095, 7.26, pink, f.lamp);
        }
      }
    }
    if (sea)
      for (let j = 0; j < 5; j++)
        yacht(q, s * (e + 21 + r() * 59), z + 23 - r() * 47, 6.3 + r() * 9, r);
    if (bank) {
      q.box(e + 4.63, 0.031, z, 8.91, 0.18, 48.01, 0xbe8059, f.wood);
      for (let j = 0; j < 3; j++)
        palm(q, e + 2.43 + r() * 2.8, z + 17 - j * 16, 6.45 + r() * 5.96, r);
      for (let j = 0; j < 4; j++) {
        if ((i === 2 || i === 11) && j === 1) continue;
        const xx = e + 6.6,
          zz = z + 18 - j * 12;
        q.rod([xx, 0.05, zz], [xx, 2.36, zz], 0.057, 0x9e7156);
        for (let k = 0; k < 10; k++)
          q.lathe(
            xx,
            2.04,
            zz,
            [
              [1.89, -0.17],
              [0.66, 0.33],
              [0, 0.42],
            ],
            1,
            k % 2 ? 0xf54e44 : 0xffd4b1,
            f.foil,
            (tau * k) / 10,
            tau / 10,
          );
        for (const u of [-1, 1])
          a.box(xx + u * 0.92, 0.36, zz, 0.76, 0.24, 2.07, 0xffebbe);
      }
    }
    for (const j of [-12, 12]) lamp(q, s * (e + 0.27), z + j);
  }
  if (i === 1) eye(q, e, -74, actor);
  if (i === 2 || i === 7) signalBridge(q, e, i === 2 ? -99 : -341);
  if (i === 2 || i === 11) beachHut(q, a, e + 6.49, z + 7, i === 2);
  if (i === 3 || i === 5) causeway(q, e, i === 3 ? -179 : -255);
  if (i === 8) railway(q, e, -424, actor, "miami");
  if (i === 1 || i === 6)
    actor(
      "flock",
      (a) => birds(a, r),
      -z,
      (m, t) => {
        m.position.x = 23 * Math.sin((t * tau) / 15 + i);
        m.position.y = 12 + Math.sin((t * tau * 2) / 15);
      },
    );
}
