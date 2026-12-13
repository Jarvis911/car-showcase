import * as T from "three";

// Continuous studio cyclorama, overhead strip lights and flagged walls.
export function studio(renderer, scene) {
  const w = 1024,
    h = 512,
    data = new Uint16Array(w * h * 4);
  const half = T.DataUtils.toHalfFloat;
  const soft = (v, r) => Math.exp(-((v / r) ** 2));
  for (let j = 0; j < h; j++) {
    const phi = (j / h - 0.5) * Math.PI,
      y = Math.sin(phi),
      c = Math.cos(phi);
    for (let i = 0; i < w; i++) {
      const t = (i / w - 0.5) * Math.PI * 2,
        x = c * Math.cos(t),
        z = c * Math.sin(t);
      let l = y < 0 ? 0.08 + 0.44 * soft(y + 0.45, 0.32) : 0.09 + 0.6 * y;
      l += 0.92 * soft(y - 0.13, 0.09) * (0.54 + 0.46 * Math.cos(5 * t));
      if (y > 0) {
        const a = x / y,
          b = z / y;
        l += 3.6 * soft(a + 0.74, 0.24) * soft(b, 1.8);
        l += 2.7 * soft(a - 1.15, 0.35) * soft(b + 0.3, 2.1);
        l += 2.9 * soft(b + 1.34, 0.2) * soft(a, 1.6);
        l += 1.8 * soft(b - 1.6, 0.45) * soft(a, 2.4);
        if (
          Math.abs(b) < 1.55 &&
          (Math.abs(a + 0.64) < 0.078 || Math.abs(a - 0.89) < 0.07)
        )
          l += 4.3;
        if (Math.abs(a) < 1.2 && Math.abs(b - 0.32) < 0.21) l += 2.6;
        if (Math.abs(y - 0.28) < 0.05 && Math.cos(t * 4 + 0.4) > 0.1) l += 2.4;
      }
      const o = 4 * (j * w + i);
      data[o] = half(l * 0.99);
      data[o + 1] = half(l);
      data[o + 2] = half(l * 1.027);
      data[o + 3] = half(1);
    }
  }
  const map = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(map).texture;
  pm.dispose();
  map.dispose();
  const sky = new T.HemisphereLight(0xffffff, 0xc6cfdd, 0.52);
  scene.add(sky);
  const key = new T.DirectionalLight(0xfffaff, 1.12);
  key.position.set(-4, 6, -4);
  scene.add(key);
  return (dark) => {
    scene.environmentIntensity = dark ? 0.52 : 1;
    sky.intensity = dark ? 0.28 : 0.52;
    key.intensity = dark ? 0.62 : 1.12;
  };
}

export function shadow(parent, w, h, power, shape = 2) {
  const n = 256,
    d = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const r =
        ((Math.abs(i / n - 0.5) * 2) ** shape +
          (Math.abs(j / n - 0.5) * 2) ** shape) **
        (1 / shape);
      d[4 * (j * n + i) + 3] =
        255 *
        Math.exp(-5 * r ** shape) *
        (1 - T.MathUtils.smoothstep(r, 0.78, 1));
    }
  const tex = new T.DataTexture(d, n, n);
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: power,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  mesh.renderOrder = -2;
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.001;
  parent.add(mesh);
  return mesh;
}
