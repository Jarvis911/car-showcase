import { finish as f, tint, tau } from "./kit";
import { arc, railing, lamp } from "./props";
const { cos, sin } = Math;
const red = 0xff164e,
  cyan = 0x00eaff,
  magenta = 0xfb22cd,
  blue = 0x387cff,
  amber = 0xff8711,
  violet = 0x9f54ff;
const alloy = 0x273a5b,
  basalt = 0x11152b;
const lights = [red, cyan, magenta, blue, amber, violet, cyan];
function mega(q, x, z, h, k, r, w = 17, d = 16) {
  const s = Math.sign(x),
    color = lights[k % lights.length];
  const warm = k % 2 === 1;
  const base = [0x102a4d, 0x263152, 0x1d1641, 0x0a2a50][k % 4];
  // Stacked banks of inset floors with deep cantilevers, service spines
  // and an irregular crown. Preserve a black level between signs.
  let y = 0;
  for (let i = 0; i < 4; i++) {
    const height = h * (i === 3 ? 0.19 : 0.27),
      ww = w * (1 - i * 0.097);
    const face = x - s * ww * 0.5;
    q.box(
      x,
      y + height * 0.5,
      z,
      ww,
      height,
      d,
      base,
      i === 1 && warm ? f.display : f.glass,
    );
    q.box(x, y + height, z, ww + 0.9, 0.8, d + 0.91, alloy, f.steel);
    q.box(
      x,
      y + height + 0.5,
      z,
      ww + 0.46,
      0.139,
      d + 0.43,
      i % 2 === 0 ? color : 0x467baa,
      f.lamp,
    );
    q.box(
      face - 0.19 * s,
      y + height * 0.5,
      z + 0.31 * d,
      0.79,
      height,
      2.2,
      alloy,
      f.display,
    );
    for (const u of [-1, 1]) {
      const off = z + u * d * 0.446;
      q.box(
        face - 0.27 * s,
        y + height * 0.5,
        off,
        0.69,
        height,
        0.84,
        alloy,
        f.steel,
      );
      q.box(
        face - 0.669 * s,
        y + height * 0.5,
        off,
        0.16,
        height - 0.38,
        0.138,
        color,
        f.lamp,
      );
      q.box(
        x + s * ww * (warm ? 0.34 : -0.38),
        y + height * 0.5,
        z + 0.514 * u * d,
        0.15,
        height,
        0.15,
        warm ? 0x3164ff : color,
        f.lamp,
      );
    }
    y += height;
  }
  q.box(x, y + 2.42, z, w * 0.41, 5.2, d * 0.68, basalt, f.display);
  for (let i = 0; i < 3; i++) {
    const dx = x + i * 1.32,
      top = y + r() * 13 + 4;
    q.rod([dx, h, z], [dx, top, z], 0.18, 0x414264, f.rail, 0.053, 4);
    q.box(dx, top, z, 0.36, 0.22, 0.3, red, f.aero);
  }
}
function display(q, x, y, z, w, h, slot, angle) {
  const slat = (v, t) => [
    x + v * cos(angle) + t * sin(angle),
    z - v * sin(angle) + t * cos(angle),
  ];
  const c = lights[slot === 0 ? 0 : slot === 1 ? 1 : slot === 2 ? 3 : 2];
  q.box(x, y, z, w + 0.67, h + 0.84, 0.57, basalt, f.steel, angle);
  const [u, v] = slat(0, 0.296);
  q.panel(
    u,
    y,
    v,
    w,
    h,
    0xffffff,
    f.poster,
    angle,
    0.246,
    0.986,
    slot * 0.25 + 0.002,
    0.007,
  );
  for (const t of [-1, 1]) {
    const [X, Z] = slat(t * w * 0.52, 0.315);
    q.box(X, y, Z, 0.089, h + 0.63, 0.087, c, f.lamp, angle);
    const [a, b] = slat(0, 0.31);
    q.box(a, y + t * h * 0.506, b, w + 0.47, 0.075, 0.083, c, f.lamp, angle);
  }
  // Maintenance catwalk under the screen and parallel safety rail.
  const [a, b] = slat(0, 0.48);
  q.box(a, y - h * 0.5 - 0.48, b, w + 1.6, 0.26, 1.01, alloy, f.display, angle);
  const [l, k] = slat(-w * 0.5, 1.08),
    [m, n] = slat(w * 0.5, 1.08);
  q.line([l, y - h * 0.5 + 0.49, k], [m, y - h * 0.5 + 0.49, n], 0.09, basalt);
  for (let j = -3; j <= 3; j++) {
    const [l, k] = slat((w * j) / 6, 1.08);
    q.line([l, y - h * 0.5 - 0.52, k], [l, y - h * 0.5 + 0.5, k], 0.047, alloy);
  }
}
function street(q, a, x, z, index, r) {
  const s = Math.sign(x),
    c = s < 0 ? cyan : red,
    ink = lights[(index + 1) % 7];
  const side = (offs, y, depth, w, h, k, m) =>
    q.box(x + s * offs, y, z, w, h, depth, k, m);
  side(4.41, 2.49, 23.94, 8.62, 4.99, 0x0a1c37, f.room);
  side(4.28, 6.41, 23.6, 8.98, 2.94, 0x202745, f.display);
  side(4.12, 4.18, 23.64, 10.53, 0.58, alloy);
  for (let i = 0; i < 3; i++)
    side(
      -1.204 + i * 0.06,
      3.91 + i * 0.231,
      23.772,
      0.13,
      0.083,
      i === 0 ? ink : c,
      f.lamp,
    );
  for (const off of [-9, -4, 1, 6, 11]) {
    q.box(x - s * 0.22, 2.06, z + off, 0.4, 4.12, 0.64, basalt);
    q.box(x - s * 0.43, 2.18, z + off, 0.087, 3.07, 0.087, ink, f.lamp);
    q.box(x + s * 0.32, 0.7, z + off - 0.66, 1.68, 1.33, 0.84, alloy, f.steel);
    const p = x - s * 0.66,
      zz = z + off - 0.99;
    q.sign(p, 2.59, zz, 1.51, 1.99, (index * 3 + off + 36) % 24, s * 0.25);
  }
  q.sign(x - s * 0.2, 6.2, z, 19.1, 2.1, index % 24, -s * Math.PI * 0.5);
  const angle = -s * 0.91;
  if (index % 3 !== 1)
    display(
      q,
      x + s * 2.2,
      16.3,
      z - 1,
      8.04,
      15.8,
      (index + Math.floor(index / 4) + 1) % 4,
      angle,
    );
  else {
    side(2.21, 11.84, 19.22, 5.74, 7.09, 0x111933, f.display);
    q.panel(
      x - s * 0.72,
      11.42,
      z,
      20.34,
      2.35,
      ink,
      f.led,
      -s * Math.PI * 0.5,
      11,
      1,
    );
    for (let j = 0; j < 4; j++)
      q.box(x, 14.71, z + j * 4.3 - 7, 1.96, 1.6, 2.07, c, f.lamp);
  }
  for (let i = 0; i < 3; i++) {
    const position = x - s * (0.61 + i * 0.333);
    const h = 5.1 + i * 0.38;
    q.rod(
      [position, h, z - 12],
      [position, h, z + 12],
      0.147,
      i === 2 ? c : alloy,
      i === 2 ? f.lamp : f.rail,
      0.147,
      7,
    );
    for (const j of [-6, 0, 6])
      a.box(position, h, z + j, 0.36, 0.31, 0.14, 0x33343d);
  }
  for (let i = 0; i < 2; i++) {
    const zz = z + 10.36 - i * 19.75;
    q.box(x, 10.16, zz, 2.49, 20.11, 1.16, basalt, f.display);
    q.box(x - s * 1.28, 9.04, zz, 0.25, 17.97, 0.58, c, f.lamp);
    const width = 1.74 + r() * 1.77;
    const cx = x - s * 1.74;
    q.box(cx, 10.93, zz, width, 7.86, 0.69, alloy, f.rail);
    for (const t of [-1, 1])
      q.sign(
        cx,
        10.86,
        zz + 0.36 * t,
        width - 0.18,
        7.64,
        24 + ((index * 5 + i + 1) % 8),
        t < 0 ? Math.PI : 0,
      );
    q.box(cx, 7.03, zz, width, 0.27, 0.74, ink, f.lamp);
  }
}
function portal(q, e, z, k) {
  const radius = e + 2.03,
    cy = 3.48;
  const power = k % 2 === 0 ? red : cyan;
  for (const t of [-1, 1]) {
    const x = radius * t;
    q.box(x, cy * 0.5, z, 1.78, cy + 0.32, 2.42, alloy, f.display);
    q.box(x - t * 0.583, cy * 0.5, z, 0.165, cy + 0.35, 2.48, power, f.lamp);
  }
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * i) / 16,
      b = (Math.PI * (i + 1)) / 16;
    const at = (t, r, d) => [r * cos(t), cy + r * sin(t), z + d];
    const c = i % 4 === 0 ? 0x241738 : 0x3b446c;
    for (const s of [-1, 1]) {
      q.quad(
        at(a, radius, s),
        at(b, radius, s),
        at(b, radius + 1.24, s),
        at(a, radius + 1.24, s),
        c,
        f.display,
        2.56,
        1.37,
      );
      q.line(
        at(a, radius - 0.1, s * 1.08),
        at(b, radius - 0.1, s * 1.08),
        0.215,
        power,
        f.lamp,
      );
      q.line(
        at(a, radius + 1, s * 1.03),
        at(b, radius + 1, s * 1.03),
        0.09,
        0xecddff,
        f.lamp,
      );
    }
    q.quad(
      at(a, radius, -1),
      at(b, radius, -1),
      at(b, radius, 1),
      at(a, radius, 1),
      0x161127,
      f.steel,
    );
    q.quad(
      at(a, radius + 1.24, -1),
      at(b, radius + 1.24, -1),
      at(b, radius + 1.24, 1),
      at(a, radius + 1.24, 1),
      alloy,
      f.steel,
    );
  }
}
function underpass(q, e, z, j) {
  const width = e + 1.5;
  for (const s of [-1, 1]) {
    const x = s * width,
      c = s < 0 ? 0x1e61ff : red;
    q.box(x, 4.31, z, 0.68, 8.76, 48.12, 0x121431, f.display);
    q.box(x - s * 0.41, 1.19, z, 0.082, 0.069, 47.94, c, f.lamp);
    for (let i = -22; i <= 22; i += 4) {
      q.rod(
        [x - s * 0.54, 0, z + i],
        [x - s * 0.54, 6.4, z + i],
        0.23,
        0x212140,
        0,
        0.28,
        4,
      );
      q.rod(
        [x - s * 0.54, 6.4, z + i],
        [x - s * 3.46, 8.15, z + i],
        0.28,
        0x292938,
      );
      q.line(
        [x - s * 0.81, 0.34, z + i],
        [x - s * 0.81, 6.19, z + i],
        0.123,
        c,
        f.lamp,
      );
      q.line(
        [x - s * 0.81, 6.19, z + i],
        [x - s * 3.85, 7.96, z + i],
        0.118,
        c,
        f.lamp,
      );
      q.line(
        [x - s * 3.85, 7.96, z + i],
        [x * 0.236, 7.96, z + i],
        0.135,
        0xacffff,
        f.lamp,
      );
      q.panel(
        x - s * 0.44,
        2.93,
        z + i + 2,
        3.46,
        1.83,
        c,
        f.led,
        (-s * Math.PI) / 2,
        3,
        1,
      );
    }
    for (let i = 0; i < 3; i++)
      q.box(
        x * 0.182 * s + i * 0.36 * s,
        7.95,
        z,
        0.128,
        0.156,
        48.02,
        i % 2 ? 0x522647 : c,
        i % 2 ? f.rail : f.lamp,
      );
  }
  q.box(0, 8.87, z, 2 * width + 0.96, 0.93, 48.19, 0x201a34, f.display);
  if (j === 4 || j === 5) {
    const target = z + (j === 4 ? 24 : -24);
    q.box(0, 13.27, target, 2 * width + 1.88, 10.77, 1.03, 0x261d40, f.display);
    q.box(0, 8.51, target, 2 * width + 0.79, 0.11, 1.51, 0xf22f70, f.lamp);
    q.box(0, 11, target, 2 * width + 0.58, 0.17, 1.31, 0xffce64, f.lamp);
    const dir = j === 4 ? 1 : -1;
    q.sign(
      0,
      9.8,
      target + 0.55 * dir,
      9.05,
      2.12,
      17,
      dir === 1 ? 0 : Math.PI,
    );
  }
}

function flyer(q) {
  // Civilian shuttle on four ducted fans, with a lit passenger cabin.
  q.box(0, 0, 0, 3.14, 0.53, 1.56, 0x394157, f.rail);
  q.box(0, 0.31, 0, 1.88, 0.49, 1.33, 0x264365, f.glass);
  q.box(0, 0.615, 0, 1.36, 0.15, 0.988, basalt);
  for (const s of [-1, 1]) {
    q.box(0, 0.047, s * 0.786, 2.63, 0.081, 0.047, s < 0 ? red : cyan, f.lamp);
    for (const v of [-1, 1]) {
      q.rod([s * 1.02, 0, v * 0.444], [s * 1.34, 0.04, v * 1.22], 0.137, alloy);
      const x = s * 1.32,
        z = v * 1.032;
      q.lathe(
        x,
        -0.107,
        z,
        [
          [0.21, 0],
          [0.422, 0.042],
          [0.47, 0.28],
          [0.36, 0.34],
          [0.22, 0.11],
        ],
        12,
        basalt,
        f.rail,
      );
      q.lathe(
        x,
        -0.126,
        z,
        [
          [0, 0.11],
          [0.398, 0.04],
          [0.419, 0.083],
        ],
        12,
        cyan,
        f.lamp,
      );
    }
    q.box(s * 1.573, 0, 0, 0.06, 0.095, 0.97, s === 1 ? 0x9defff : red, f.aero);
  }
}
function concourse(q, z, e, color) {
  q.box(0, 12, z, 102, 4.62, 6.18, 0x23263d, f.display);
  q.box(0, 11.48, z, 102, 2.16, 6.32, 0x214277, f.room);
  for (const v of [-1, 1]) {
    q.box(0, 9.58, z + 3.25 * v, 102, 0.131, 0.127, color, f.lamp);
    for (let k = -8; k < 8; k++) {
      q.rod(
        [k * 3, 9.72, z + 3.34 * v],
        [k * 3 + 3, 14.3, z + 3.34 * v],
        0.166,
        basalt,
      );
      q.line(
        [k * 3, 9.86, z + 3.5 * v],
        [k * 3 + 3, 14.41, z + 3.5 * v],
        0.066,
        color,
        f.lamp,
      );
    }
    q.box(v * (e + 0.83), 5, z, 1.62, 10, 4.12, 0x1e2843, f.display);
    q.box(v * (e + 0.83), 4, z + 2.11, 1.016, 7.61, 0.087, color, f.lamp);
  }
  for (let j = -5; j <= 5; j++)
    q.box(j * 2, 9.54, z, 0.37, 0.22, 5.42, j % 2 ? 0x8ef5ff : color, f.lamp);
}
function hub(q, x, z, angle) {
  const pos = (u, y, v) => [
    x + u * cos(angle) + v * sin(angle),
    y,
    z + v * cos(angle) - u * sin(angle),
  ];
  for (const t of [-1, 1])
    q.rod(pos(7 * t, 0, 0), pos(5 * t, 29, 0), 1.021, alloy, f.display);
  for (const slot of [0.6, 0.81, 1]) {
    const c = slot === 1 ? cyan : slot === 0.81 ? red : 0xff6cf9;
    let prev;
    for (let i = 0; i <= 64; i++) {
      const phi = (tau * i) / 64,
        at = pos(12 * slot * cos(phi), 29 + 12 * slot * sin(phi), 0);
      if (i) {
        q.rod(prev, at, 0.233, c, f.lamp);
        if (i % 2 === 0)
          q.line(
            at,
            pos(
              (12 * slot + 1.83) * cos(phi),
              29 + (12 * slot + 1.83) * sin(phi),
              0,
            ),
            0.14,
            c,
            f.lamp,
          );
      }
      prev = at;
    }
  }
  q.sign(x, 29, z, 10.93, 5.41, 15, angle);
}
export function cyberpunk({ q, detail: a, z, e, i, r, actor }) {
  const tunnel = i === 4 || i === 5;
  const gates = {
    1: [-68, 0],
    3: [-174, 1],
    6: [-310, 0],
    8: [-388, 1],
    9: [-456, 0],
    11: [-547, 1],
  };
  if (gates[i]) portal(q, e, ...gates[i]);
  if (tunnel) underpass(q, e, z, i);
  if (i === 2 || i === 10) concourse(q, z, e, i === 10 ? red : cyan);
  for (const s of [-1, 1]) {
    const k = s > 0 ? 1 : 0,
      bank = i === 6 || i === 7 || (i === 8 && s < 0);
    const x = s * (e + 0.195);
    for (let j = -21; j <= 21; j += 6) railing(q, x, z + j, 1);
    if (!bank && !tunnel)
      q.box(x + 10 * s, 0.033, z, 20, 0.18, 48, 0x332d42, f.steel);
    if (!tunnel) {
      for (let j = 0; j < 2; j++) {
        const index = i * 4 + j * 2 + k,
          cz = z + 12 - j * 24;
        if (!bank) {
          mega(
            q,
            s * (e + 14.72 + r() * 4.6),
            cz,
            58 + r() * 96,
            index,
            r,
            16,
            17 + r() * 6,
          );
          street(q, a, s * (e + 4.78), cz, index, r);
          if (j && i % 3 === 1)
            display(
              q,
              s * (e + 7.71),
              38,
              cz + 5,
              12.4,
              22.8,
              (index + 1) % 4,
              -s * 0.83,
            );
        }
        lamp(q, x, cz + 5.13, 1);
        if (i !== 6)
          mega(
            q,
            s * (e + 38.8 + r() * 16),
            cz,
            79 + r() * 104,
            index + 2,
            r,
            23.53,
            23,
          );
        if (!bank) {
          for (let g = 0; g < 3; g++) {
            const y = 7.11 + g * 0.24;
            a.cable(
              [x + s * 0.49, y, cz + 12],
              [x + s * 0.49, y, cz - 12],
              1.29 + g * 0.45,
              0.06,
              0x1a1626,
            );
          }
        }
      }
    }
    if (bank) {
      if (i === 7) hub(q, s * (e + 17), z, -s * 0.76);
      for (let j = 0; j < 6; j++) {
        const cx = s * (e + 16 + r() * 19),
          cz = z + r() * 39 - 18;
        q.box(cx, 0.67, cz, 1.3, 1.43, 3.9, alloy, f.display);
        q.box(cx, 1.43, cz, 1.23, 0.15, 4.31, k ? red : cyan, f.lamp);
      }
    }
  }
  if (!tunnel) {
    for (let j = 0; j < 4; j++) {
      const speed = 1 + (j % 2),
        phase = tau * r(),
        height = 11 + r() * 22;
      actor("air-taxi", flyer, -z - 14 + j * 9.61, (o, t) => {
        o.position.x = 30 * sin(phase + (t * tau * speed) / 15);
        o.position.y = height + sin(phase + (t * tau) / 15) * 1.33;
        o.rotation.y = Math.atan2(
          0.14 * sin(phase + (t * tau * speed) / 15),
          cos(phase + (t * tau * speed) / 15),
        );
        o.rotation.z = 0.093 * cos((t * tau * 2) / 15 + phase);
      });
    }
  }
}
