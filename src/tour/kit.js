import * as T from "three";

export const tau = 2 * Math.PI;
export const size = 576;
export const block = 48;
export const mod = (x, n) => ((x % n) + n) % n;

// Geometry is laid out in metres along the route, then curved in the vertex
// shader. Merge static pieces per block, including different surface finishes.
export const finish = {
  stone: 0,
  lamp: 1,
  glass: 2,
  room: 3,
  rail: 4,
  wood: 5,
  tile: 6,
  slat: 7,
  paper: 8,
  led: 9,
  hotel: 10,
  steel: 11,
  leaves: 12,
  frond: 13,
  poster: 14,
  flag: 15,
  curved: 16,
  shop: 17,
  flame: 18,
  display: 19,
  foil: 20,
  tree: 21,
  aero: 22,
};
const { sin, cos, hypot } = Math;
export function tint(c, s) {
  const v = (v) => Math.min(255, Math.max(0, Math.round(v * s)));
  return (v(c >> 16) << 16) + (v((c >> 8) & 255) << 8) + v(c & 255);
}
export class SetPieces {
  constructor() {
    this.xyz = [];
    this.uv = [];
    this.palette = [];
    this.ids = [];
  }
  quad(p, q, r, t, c, mat = 0, w = 1, h = 1, u = 0, v = 0) {
    const n = this.xyz.length / 3;
    this.xyz.push(...p, ...q, ...r, ...t);
    this.uv.push(u, v, u + w, v, u + w, v + h, u, v + h);
    const red = (c >> 16) & 255,
      g = (c >> 8) & 255,
      b = c & 255;
    for (let i = 0; i < 4; i++) this.palette.push(red, g, b, mat);
    this.ids.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  // A panel rotated about Y. Width always follows the local X direction.
  panel(x, y, z, w, h, c, k = 0, yaw = 0, sx = 1, sy = 1, u = 0, v = 0) {
    const i = w * 0.5 * cos(yaw),
      j = -w * 0.5 * sin(yaw),
      a = y - h / 2,
      b = y + h / 2;
    this.quad(
      [x - i, a, z - j],
      [x + i, a, z + j],
      [x + i, b, z + j],
      [x - i, b, z - j],
      c,
      k,
      sx,
      sy,
      u,
      v,
    );
  }
  box(x, y, z, w, h, d, c, k = 0, yaw = 0) {
    const a = y - h / 2,
      b = y + h / 2,
      m = cos(yaw),
      n = sin(yaw);
    const ring = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ].map(([u, v]) => [
      x + (u * w * m + v * d * n) / 2,
      a,
      z + (v * d * m - u * w * n) / 2,
    ]);
    const top = ring.map((p) => [p[0], b, p[2]]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.quad(ring[i], ring[j], top[j], top[i], c, k, i % 2 ? d : w, h);
    }
    this.quad(...top, c, k, w, d);
    if (a > 0.02) this.quad(...ring, c, k, w, d);
  }
  // Oriented prisms with independently sized ends also form trunks, railings,
  // struts, roof beams, and tapered masts. A closed cross section works from
  // either tracking camera or its reflection.
  rod(a, b, r, c, k = 0, r2 = r, facets = 5) {
    let x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2];
    const len = hypot(x, y, z) || 1;
    x /= len;
    y /= len;
    z /= len;
    let l = hypot(x, z),
      u = l ? z / l : 1,
      v = l ? -x / l : 0;
    let p, q;
    for (let i = 0; i <= facets; i++) {
      const t = (tau * i) / facets,
        m = cos(t),
        n = sin(t);
      const I = m * u + n * y * v,
        J = n * (z * u - x * v),
        K = m * v - n * y * u;
      const pa = [a[0] + I * r, a[1] + J * r, a[2] + K * r],
        pb = [b[0] + I * r2, b[1] + J * r2, b[2] + K * r2];
      if (i) this.quad(p, pa, pb, q, c, k, (tau * r) / facets, len);
      p = pa;
      q = pb;
    }
  }
  // Inexpensive crossed ribbons for cables and other subpixel details.
  line(a, b, w, c, k = 0) {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2];
    const l = hypot(x, y, z) || 1,
      t = hypot(x, y) || 1;
    const i = ((-y / t) * w) / 2,
      j = ((x / t) * w) / 2;
    const slice = (dx, dy, dz) => {
      this.quad(
        [a[0] - dx, a[1] - dy, a[2] - dz],
        [a[0] + dx, a[1] + dy, a[2] + dz],
        [b[0] + dx, b[1] + dy, b[2] + dz],
        [b[0] - dx, b[1] - dy, b[2] - dz],
        c,
        k,
        w,
        l,
      );
    };
    if (x || y) {
      slice(i, j, 0);
      slice((-j * z) / l, (i * z) / l, (j * x - i * y) / l);
    } else {
      slice(w / 2, 0, 0);
      slice(0, w / 2, 0);
    }
  }
  cable(a, b, sag, w, c, k = 0, count = 10, cb) {
    let prev;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const p = [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t),
        a[2] + (b[2] - a[2]) * t,
      ];
      if (i) this.line(prev, p, w, c, k);
      if (cb) cb(p, i, t);
      prev = p;
    }
  }
  lathe(x, y, z, rings, n, c, k = 0, start = 0, angle = tau) {
    let a;
    for (let i = 0; i <= n; i++) {
      const t = start + (i * angle) / n,
        dx = cos(t),
        dz = sin(t);
      const b = rings.map(([r, h]) => [x + dx * r, y + h, z + dz * r]);
      if (i)
        for (let j = 1; j < b.length; j++)
          this.quad(
            a[j - 1],
            b[j - 1],
            b[j],
            a[j],
            c,
            k,
            1 / n,
            1 / (b.length - 1),
            (i - 1) / n,
            (j - 1) / (b.length - 1),
          );
      a = b;
    }
  }
  // Pre-lit adverts in the vector type atlas, with a real frame and side return.
  sign(x, y, z, w, h, code, yaw = 0, bright = 0xffffff) {
    this.panel(
      x,
      y,
      z,
      w,
      h,
      bright,
      finish.flag,
      yaw,
      0.244,
      0.119,
      (code % 4) * 0.25 + 0.003,
      1 - (Math.floor(code / 4) + 1) * 0.125 + 0.003,
    );
  }
  geometry() {
    const geo = new T.BufferGeometry();
    geo.setIndex(this.ids);
    geo.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute(
      "paint",
      new T.Uint8BufferAttribute(this.palette, 4, false),
    );
    return geo;
  }
}
