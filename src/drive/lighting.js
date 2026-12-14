import * as T from "three";
import { random } from "./scenery";

// An HDR strip of shop lights, glass facades and skylight in the directions
// actually seen by the bodywork. Independent of the studio day/night toggle.
function reflections(renderer) {
  const w = 1024,
    h = 512;
  const pixels = new Uint16Array(w * h * 4);
  const half = T.DataUtils.toHalfFloat;
  const rand = random(735);
  const soft = (x, s) => Math.exp(-((x / s) ** 2));
  const buildings = Array.from({ length: 80 }, () => [
    0.2 + rand() * 0.59,
    rand(),
    rand() * 0.85,
  ]);
  for (let x = 0; x < w; x++) {
    const t = (x / w - 0.5) * Math.PI * 2;
    const sx = Math.cos(t),
      sz = Math.sin(t);
    const side = Math.abs(sx);
    const [roof, warm, glass] = buildings[Math.floor((x / w) * 80)];
    for (let j = 0; j < h; j++) {
      const y = Math.sin((j / h - 0.5) * Math.PI);
      let r, g, b;
      if (y < 0) {
        const t = soft(y + 0.42, 0.31);
        r = 0.035 + 0.13 * t;
        g = 0.04 + 0.15 * t;
        b = 0.074 + 0.24 * t;
      } else {
        const sky = 0.67 + 0.55 * (1 - y);
        const sun = soft(sx, 0.45) * soft(y - 0.22, 0.31) * (sz < 0 ? 1 : 0.56);
        r = sky * 0.82 + 3.3 * sun;
        g = sky * 0.67 + 2.02 * sun;
        b = sky * 1.19 + 0.77 * sun;
        if (y < roof * side) {
          const cell = x % 5 !== 0 && j % 7 > 2 && rand() > 0.6 ? 1 : 0;
          const lit = glass * (0.21 + 0.37 * y) + cell * warm;
          r = 0.05 + 0.79 * lit;
          g = 0.054 + 0.62 * lit;
          b = 0.13 + lit * 0.82;
          if (x % 37 === 0) {
            r += 2.7;
            g += 2.86;
            b += 3.5;
          }
        }
        const edge = soft(y - roof * side, 0.021);
        const ribbon = soft(y - 0.165, 0.017) * (0.25 + warm) * side;
        const fill = soft(y - 0.045, 0.041) * (0.32 + glass) * side;
        const key = soft(y - 0.57, 0.12) * soft(sx, 0.25);
        r += edge * 1.8 + ribbon * 4.5 + fill * 4.1 + key * 2;
        g += edge * 1.95 + ribbon * 2.7 + fill * 2.5 + key * 1.9;
        b += edge * 2.8 + ribbon * 1.2 + fill * 1.5 + key * 2.1;
      }
      const i = (x + j * w) * 4;
      pixels[i] = half(r);
      pixels[i + 1] = half(g);
      pixels[i + 2] = half(b);
      pixels[i + 3] = half(1);
    }
  }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  const pm = new T.PMREMGenerator(renderer);
  const env = pm.fromEquirectangular(map).texture;
  pm.dispose();
  map.dispose();
  return env;
}

export function lightCity(renderer, world) {
  const sun = new T.DirectionalLight(0xffc391, 3.6);
  sun.position.set(-6, 4, -11);
  const fill = new T.DirectionalLight(0xffbfdc, 1.4);
  fill.position.set(3, 4, 6);
  const sky = new T.HemisphereLight(0xffeeff, 0x5c5183, 0.92);
  world.add(sun, fill, sky);
  world.environment = reflections(renderer);
  world.fog = new T.FogExp2(0xff967c, 0.0068);
  return (d, frame) => {
    const passing = Math.cos((d * Math.PI) / 12);
    const warmth = 0.4 + 0.6 * Math.sin(d * 0.045);
    const light = 1 - 0.42 * Math.max(0, Math.sin(d * 0.153)) ** 4;
    world.environmentRotation.y = frame.slope + Math.sin(d * 0.087) * 0.089;
    world.environmentIntensity = light * (0.89 + 0.05 * passing);
    sun.intensity = light * 3.5;
    fill.intensity = 1.18 + passing * 0.37;
    fill.color.setRGB(
      1 - 0.11 * warmth,
      0.59 + 0.14 * warmth,
      0.74 - 0.2 * warmth,
    );
  };
}
