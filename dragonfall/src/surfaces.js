import * as T from "three";
import { tau, clamp, lerp, mat } from "./forge";

// Periodic noise keeps the cylindrical seam closed. Reuse the maps for all three species.
function noise(seed) {
  let state = seed;
  const random = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const grid = Float32Array.from({ length: 65536 }, random);
  return (u, v, n, m = n) => {
    const x = (u + 8) * n,
      y = (v + 8) * m,
      a = Math.floor(x),
      b = Math.floor(y);
    const tap = (i, j) => grid[((i % n) * 239 + (j % m) * 697) & 65535];
    const f = x - a,
      g = y - b;
    const l = f * f * (3 - 2 * f),
      r = g * g * (3 - 2 * g);
    return lerp(
      lerp(tap(a, b), tap(a + 1, b), l),
      lerp(tap(a, b + 1), tap(a + 1, b + 1), l),
      r,
    );
  };
}
function canvas(size) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c.getContext("2d");
}
function field(n, fn) {
  const ctx = canvas(n),
    pixels = ctx.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const f = fn((i % n) / n, Math.floor(i / n) / n);
    pixels.data[4 * i] =
      pixels.data[4 * i + 1] =
      pixels.data[4 * i + 2] =
        f * 255;
    pixels.data[4 * i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return ctx;
}
function map(ctx, u = 1, v = 1) {
  const m = new T.CanvasTexture(ctx.canvas);
  m.wrapS = m.wrapT = T.RepeatWrapping;
  m.anisotropy = 4;
  m.repeat.set(u, v);
  return m;
}
// Tangent-space relief is baked once, so the microscopic details survive close inspection.
function normals(texture, strength) {
  const img = texture.image,
    w = img.width,
    c = canvas(w),
    out = c.createImageData(w, w);
  const h = img.getContext("2d").getImageData(0, 0, w, w).data;
  for (let i = 0; i < w * w; i++) {
    const j = i * 4,
      dx = h[j + 4 < w * w * 4 ? j + 4 : 0] - h[j >= 4 ? j - 4 : 0];
    const dy = h[(j + 4 * w) % h.length] - h[(j + h.length - 4 * w) % h.length];
    const z = 1 / strength,
      d = 127 / Math.hypot(dx, dy, z);
    out.data[j] = 128 - dx * d;
    out.data[j + 1] = 128 + dy * d;
    out.data[j + 2] = 128 + z * d;
    out.data[j + 3] = 255;
  }
  c.putImageData(out, 0, 0);
  return map(c, texture.repeat.x, texture.repeat.y);
}
function makeMaps() {
  const N = noise(846);
  const { cos, sin, abs, pow, floor } = Math;
  const rough = (x, y) =>
    0.42 * N(x, y, 13) +
    0.28 * N(x, y, 37) +
    0.18 * N(x, y, 81) +
    0.12 * N(x, y, 213);
  const skin = field(768, (x, y) => {
    const n = rough(x, y);
    const X = x * 16 + 0.45 * (N(x, y, 7) - 0.5),
      Y = y * 16 + 0.46 * (N(x, y, 9) - 0.5);
    let d = 2;
    for (let i = -1; i <= 1; i++) {
      const a = floor(X) + i;
      const b = Y + (a % 2) * 0.5;
      const r = b - Math.round(b);
      d = Math.min(d, Math.abs(X - a + 0.24 * r * r) + 1.53 * Math.abs(r));
    }
    const f = clamp((0.714 - d + (n - 0.5) * 0.34) * 7.6, 0, 1);
    return (0.09 + f * (0.67 - d * 0.63)) * (n + 0.64) + 0.12 * N(x, y, 161);
  });
  const scute = field(512, (u, v) => {
    const n = rough(u, v),
      x = u + (n - 0.5) * 0.047,
      y = v + 0.05 * sin(x * 5) + 0.023 * n;
    const edge = Math.pow(Math.abs(Math.sin(v * tau)), 8);
    const grooves =
      0.42 * N(x, y, 5, 115) + 0.38 * N(x, y, 18, 66) + 0.2 * N(x, y, 7, 202);
    const ring = cos(x * 65 + sin(v * tau) * 5 + n * 1.23);
    return (
      (0.078 + 0.76 * x + 0.23 * edge + 0.102 * ring) *
        (0.19 + 0.74 * grooves + 0.75 * n) +
      0.118 * pow(grooves, 3)
    );
  });
  const horn = field(512, (u, v) => {
    const n = rough(u, v);
    const a = u + 0.009 * sin(tau * 5 * v + u * 3) + 0.018 * n;
    const rings = pow(0.5 + 0.5 * sin(117 * a + 4 * sin(a * 4)), 6);
    const grain = N(u, v + 0.004 * n, 5, 196);
    return (
      (0.088 + Math.pow(u, 0.74) * 0.95) *
      (0.38 +
        0.47 * n +
        0.53 * grain +
        0.135 * N(u, v, 61, 16) -
        0.29 * rings * (1 - u))
    );
  });
  const web = field(1024, (u, v) => {
    const a = rough(u, v),
      fold = Math.min(v, 1 - v),
      w = v + sin(7 * u) * 0.007 + a * 0.009;
    const silk = 0.4 * N(u, w, 5, 116) + 0.16 * N(u, w, 22, 250) + 0.36 * a;
    const tissue =
      0.11 + 1.28 * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.9)), 0.64);
    const edge = 1 - Math.exp(-fold * 17);
    return (
      (0.19 + edge * 0.81) *
        tissue *
        (0.12 + silk * 0.76 + 0.38 * N(u, v, 7) + 0.19 * a) +
      0.09 * Math.pow(sin(v * 27), 10) * u
    );
  });
  // Arteries split into finer, tapering capillaries between the wing fingers.
  let s = 718;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  function branch(x, y, angle, len, width, depth) {
    const pts = [[x, y]];
    for (let i = 0; i < 11; i++) {
      angle += 0.38 * (random() - 0.5);
      x += (cos(angle) * len) / 11;
      y += (sin(angle) * len) / 11;
      pts.push([x, y]);
    }
    for (const [w, c] of [
      [width * 3.8, "rgba(39,12,9,.18)"],
      [width, "rgba(16,6,7,.82)"],
      [width * 0.26, "rgba(200,142,94,.31)"],
    ]) {
      web.beginPath();
      web.moveTo(...pts[0]);
      for (const p of pts) web.lineTo(...p);
      web.strokeStyle = c;
      web.lineWidth = w;
      web.stroke();
    }
    if (depth) {
      branch(x, y, angle * 0.78 + 0.1, len * 0.81, width * 0.7, depth - 1);
      branch(
        ...pts[7],
        angle + (random() > 0.5 ? 0.64 : -0.61),
        len * 0.61,
        width * 0.53,
        depth - 1,
      );
    }
  }
  for (let i = 0; i < 26; i++)
    branch(
      random() * 835,
      i % 2 ? 1024 : 0,
      (i % 2 ? -1 : 1) * (0.6 + random() * 0.76),
      90 + random() * 97,
      2.1 + random() * 6.3,
      5,
    );
  const maps = {
    skin: map(skin, 2.6, 2),
    shell: map(scute),
    keratin: map(horn),
    sail: map(web),
  };
  for (const [name, intensity] of Object.entries({
    skin: 0.0061,
    shell: 0.012,
    keratin: 0.008,
    sail: 0.0055,
  })) {
    const t = maps[name];
    t.relief = normals(t, intensity);
  }
  return maps;
}
let textures;
export function materials(type, scale, armor, band, bone, web, glow) {
  const { skin, shell, keratin, sail } = (textures ??= makeMaps());
  function organic(tint, map, bumpScale, metal, roughness, extra = {}) {
    return mat(tint, metal, roughness, {
      map,
      normalMap: map.relief,
      normalScale: new T.Vector2(bumpScale * 6, bumpScale * 6),
      ...extra,
    });
  }
  const hide = organic(scale, skin, 0.22, 0.19, 0.51);
  const metal = organic(armor, shell, 0.171, 0.38, 0.401);
  const bronze = organic(band, shell, 0.103, 0.42, 0.37);
  const horn = organic(bone, keratin, 0.115, 0.28, 0.32);
  const ridge = organic(scale, shell, 0.162, 0.34, 0.379);
  const ivory = organic(0xe1c396, keratin, 0.058, 0.14, 0.32);
  const membrane = organic(web, sail, 0.18, 0.08, 0.59, {
    side: T.DoubleSide,
    emissive: web,
    emissiveMap: sail,
    emissiveIntensity: 0.48,
  });
  const hot = mat(0x481111, 0.06, 0.34, {
    map: skin,
    emissive: glow,
    emissiveMap: skin,
    emissiveIntensity: 1,
  });
  const gum = mat(0x390d14, 0.01, 0.35, {
    bumpMap: skin,
    bumpScale: 0.047,
    emissive: glow,
    emissiveIntensity: 0.06,
  });
  return { hide, metal, bronze, horn, ridge, ivory, membrane, hot, gum };
}
