import * as T from "three";
// Layered vertical erosion, fissures and lichen, tileable in both directions.
export function limestone(rand) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d"),
    data = ctx.createImageData(512, 512);
  const noise = Float32Array.from({ length: 512 * 512 }, rand);
  function sample(x, y, w, h) {
    x *= w;
    y *= h;
    const a = x | 0,
      b = y | 0;
    const tap = (i, j) => noise[(i % w) + 512 * (j % h)];
    const l = tap(a, b) * (1 - x + a) + tap(a + 1, b) * (x - a);
    const r = tap(a, b + 1) * (1 - x + a) + tap(a + 1, b + 1) * (x - a);
    return l * (1 - y + b) + r * (y - b);
  }
  for (let i = 0; i < 512 * 512; i++) {
    const y = (i >> 9) / 512,
      x = (i % 512) / 512;
    const grain = sample(x, y, 180, 152),
      q = x + 0.036 * sample(x, y, 6, 9) + 0.01 * grain;
    const crack = sample(q, y, 45, 6);
    const value =
      24 +
      sample(q, y, 9, 3) * 74 +
      grain * 32 +
      sample(q, y, 128, 16) * 40 +
      crack * 61 -
      39 * sample(q, y, 34, 2);
    const v = crack < 0.26 ? value * 0.58 : value;
    const green = sample(x, y, 6, 12) + grain * 0.21 > 0.91;
    data.data.set(
      [
        v * (green ? 0.42 : 0.92),
        v * (green ? 0.65 : 0.95),
        v * (green ? 0.57 : 1),
        255,
      ],
      i * 4,
    );
  }
  ctx.putImageData(data, 0, 0);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(2, 2);
  t.anisotropy = 4;
  return t;
}
