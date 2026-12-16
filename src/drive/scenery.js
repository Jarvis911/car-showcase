import * as T from "three";

export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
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
