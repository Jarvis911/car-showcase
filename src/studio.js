import * as T from "three";

// Continuous studio cyclorama, overhead strip lights and flagged walls.
function environment(renderer, dark) {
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
      // Long softboxes reflect down the shoulder line. A narrow opposite
      // kicker picks out the wing edges and the polished faces of the wheels.
      const cool =
        soft(y - 0.39, 0.067) * soft(z + 0.3, 0.78) * Math.max(0, -x);
      const warm = soft(y - 0.28, 0.13) * soft(x - 0.48, 0.42) * Math.max(0, z);
      if (dark) l *= 0.34 + 0.42 * Math.max(0, y);
      const edge = cool * (dark ? 5.4 : 1.2),
        rim = warm * (dark ? 4.3 : 1.1);
      data[o] = half(l * 0.99 + edge * 0.66 + rim);
      data[o + 1] = half(l + edge * 0.81 + rim * 0.86);
      data[o + 2] = half(l * 1.027 + edge + rim * 0.72);
      data[o + 3] = half(1);
    }
  }
  const map = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  const pm = new T.PMREMGenerator(renderer);
  const env = pm.fromEquirectangular(map).texture;
  pm.dispose();
  map.dispose();
  return env;
}
export function studio(renderer, scene) {
  const maps = new Map();
  const sky = new T.HemisphereLight(0xffffff, 0xc6cfdd, 0.52);
  scene.add(sky);
  const key = new T.DirectionalLight(0xfffaff, 1.12);
  key.position.set(-4, 6, -4);
  scene.add(key);
  return (dark) => {
    if (!maps.has(dark)) maps.set(dark, environment(renderer, dark));
    scene.environment = maps.get(dark);
    scene.environmentIntensity = dark ? 0.76 : 0.96;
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

// Reuse the soft falloff of the contact shadow with additive colour.
export function lightSpill(root, side, front) {
  const patch = shadow(
    root,
    front ? 2.1 : 1.58,
    front ? 4.55 : 1.55,
    front ? 0.39 : 0.19,
  );
  patch.position.set(side * (front ? 0.78 : 0.62), 0.003, front ? 3.52 : -2.37);
  const pixels = patch.material.map.image.data;
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = pixels[i + 1] = pixels[i + 2] = 255;
  }
  patch.material.color.set(front ? 0xc7e0ff : 0xff1827);
  patch.material.blending = T.AdditiveBlending;
  patch.renderOrder = -1;
  return patch;
}
