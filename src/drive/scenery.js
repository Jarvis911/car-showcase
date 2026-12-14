import * as T from "three";
import { cityLength } from "./run";

export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function mesh(scene, geometry, params) {
  const m = new T.Mesh(geometry, new T.ShaderMaterial(params));
  m.frustumCulled = false;
  scene.add(m);
  return m;
}

export function texture(w, h, paint) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  paint(cv.getContext("2d"), w, h);
  const tex = new T.CanvasTexture(cv);
  tex.anisotropy = 4;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}

// Noise in the fine channel and a seamless multi-octave cloud field in the
// coarse channel. Both are filtered by mipmaps for distant road surfaces.
export function noiseMap() {
  const rand = random(204);
  const n = 512,
    data = new Uint8Array(n * n * 4);
  const grid = new Float32Array(n * n).map(() => rand());
  const blend = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t);
  function noise(x, y, m) {
    const i = x | 0,
      j = y | 0,
      s = x - i,
      t = y - j;
    const l = (i + 1) % m,
      k = (j + 1) % m;
    return blend(
      blend(grid[i + n * j], grid[l + n * j], s),
      blend(grid[i + n * k], grid[l + n * k], s),
      t,
    );
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let c = 0,
        a = 0.47;
      for (let i = 8; i <= 512; i *= 2) {
        c += a * noise((x * i) / n, (y * i) / n, i);
        a *= 0.54;
      }
      const j = (y * n + x) * 4;
      data[j] = (rand() + rand() + rand()) * 85;
      data[j + 1] = Math.min(255, c * 255);
      data[j + 2] = rand() * 255;
      data[j + 3] = 255;
    }
  const tex = new T.DataTexture(data, n, n);
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = tex.needsUpdate = true;
  return tex;
}

export const bend = `
 uniform vec4 frame;
 float sweep(float z) {
   return 26.*sin(frame.x-z*${(4 * Math.PI) / cityLength})+
     4.7*sin(frame.y-z*${(10 * Math.PI) / cityLength})-frame.z+frame.w*z;
 }
`;

// Colours in the art direction are sRGB. Compose the moving scene in linear
// light so windows, headlights and sunlit clouds can exceed display white.
export const haze = `
 vec3 linearLight(vec3 c) {
   return pow(max(c,vec3(0.)),vec3(2.2));
 }
 vec3 mist(vec3 color,vec3 p) {
   float d=abs(p.z);
   float r=length(vec2(p.x,p.y-22.));
   float glow=exp(-r*.019);
   vec3 air=mix(vec3(.75,.49,.722), vec3(1.174,.72,.52),glow);
   float f=1.-exp(-d*(.00177+.000012*d));
   return mix(color,air,f);
 }
`;

// Indexed, per-block batches. Passing absolute facade coordinates through
// adjoining strips lets the glazing continue around a curved corner.
export function batch() {
  const pos = [],
    uv = [],
    colors = [],
    style = [],
    indexes = [],
    sides = [];
  function quad(points, tint, kind = 0, w = 1, h = 1, u = 0, v = 0, normal) {
    const n = pos.length / 3;
    const r = (tint >> 16) & 255,
      g = (tint >> 8) & 255,
      b = tint & 255;
    const dx = points[1][0] - points[0][0],
      dz = points[1][2] - points[0][2];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    const nx = normal ? normal[0] : Math.abs(dz * inv);
    const nz = normal ? normal[1] : Math.abs(dx * inv);
    for (let i = 0; i < 4; i++) {
      pos.push(...points[i]);
      uv.push(u + (i === 1 || i === 2 ? w : 0), v + (i >= 2 ? h : 0));
      colors.push(r, g, b);
      style.push(kind);
      sides.push(nx, nz);
    }
    indexes.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  function box(x, y, z, w, h, d, c, k = 0) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2,
      f = z + d / 2,
      a = z - d / 2;
    quad(
      [
        [l, b, f],
        [r, b, f],
        [r, t, f],
        [l, t, f],
      ],
      c,
      k,
      w,
      h,
    );
    for (const s of [l, r]) {
      if ((l > 9 && s === r) || (r < -9 && s === l)) continue;
      quad(
        [
          [s, b, f],
          [s, b, a],
          [s, t, a],
          [s, t, f],
        ],
        c,
        k,
        d,
        h,
      );
    }
    if (t < 4)
      quad(
        [
          [l, t, f],
          [r, t, f],
          [r, t, a],
          [l, t, a],
        ],
        c,
        k,
        w,
        d,
      );
    if (b > 0)
      quad(
        [
          [l, b, f],
          [r, b, f],
          [r, b, a],
          [l, b, a],
        ],
        c,
        k,
        w,
        d,
      );
  }
  function face(x, y, z, w, h, color, kind = 0) {
    quad(
      [
        [x - w / 2, y, z],
        [x + w / 2, y, z],
        [x + w / 2, y + h, z],
        [x - w / 2, y + h, z],
      ],
      color,
      kind,
    );
  }
  function beam(a, b, w, color, kind = 0) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const q = Math.hypot(dx, dy);
    const x = q > 0.001 ? (-dy * w) / (2 * q) : w / 2,
      y = q > 0.001 ? (dx * w) / (2 * q) : 0;
    quad(
      [
        [a[0] - x, a[1] - y, a[2]],
        [b[0] - x, b[1] - y, b[2]],
        [b[0] + x, b[1] + y, b[2]],
        [a[0] + x, a[1] + y, a[2]],
      ],
      color,
      kind,
      len,
      w,
    );
    if (Math.abs(dy) > w)
      quad(
        [
          [a[0], a[1], a[2] - w / 2],
          [b[0], b[1], b[2] - w / 2],
          [b[0], b[1], b[2] + w / 2],
          [a[0], a[1], a[2] + w / 2],
        ],
        color,
        kind,
        len,
        w,
      );
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setIndex(indexes);
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute("tint", new T.Uint8BufferAttribute(colors, 3, true));
    geo.setAttribute("kind", new T.Uint8BufferAttribute(style, 1));
    geo.setAttribute("facade", new T.Float32BufferAttribute(sides, 2));
    return geo;
  }
  return { quad, box, face, beam, finish };
}

export const cityVertex =
  bend +
  `
 attribute vec3 tint;
 attribute float kind;
 attribute vec2 facade;
 varying vec3 p,base; varying vec2 st;
 flat varying float type; flat varying vec2 side;
 void main(){
   type=kind;st=uv;base=tint;side=facade;
   p=(modelMatrix*vec4(position,1.)).xyz;
   p.x+=sweep(p.z);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
