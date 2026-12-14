import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Traffic uses a single draw per vehicle. Each silhouette is lofted from
// cross sections, with separate glass, trim and lights baked into the mesh.
function vehicle(paint, van) {
  const shapes = [];
  function shape(g, color) {
    const rgb = new T.Color(color),
      colors = [];
    for (let i = 0; i < g.attributes.position.count; i++)
      colors.push(rgb.r, rgb.g, rgb.b);
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.deleteAttribute("uv");
    shapes.push(g.index ? g.toNonIndexed() : g);
  }
  function box(x, y, z, w, h, d, c) {
    shape(new T.BoxGeometry(w, h, d).translate(x, y, z), c);
  }
  const glass = 0x182138,
    rubber = 0x0e101a;
  const H = van ? 1.94 : 1.46;
  const rear = van ? 2.02 : 1.46;
  const sections = [
    [0.16, 0.81, -1.98, 2.05],
    [0.34, 0.924, -2.19, 2.19],
    [0.72, 0.939, -2.16, 2.16],
    [0.9, 0.88, -1.84, 2.11],
  ];
  function body(layers, c) {
    const xyz = [];
    const rings = layers.map(([y, w, f, b]) => [
      [w - 0.12, y, b],
      [w, y, b - 0.14],
      [w, y, f + 0.14],
      [w - 0.15, y, f],
      [0.15 - w, y, f],
      [-w, y, f + 0.14],
      [-w, y, b - 0.14],
      [0.12 - w, y, b],
    ]);
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1],
        b = rings[k];
      for (let j = 0; j < 8; j++) {
        const n = (j + 1) % 8;
        xyz.push(...a[j], ...b[j], ...a[n], ...a[n], ...b[j], ...b[n]);
      }
    }
    const last = rings.at(-1);
    for (let i = 1; i < 7; i++)
      xyz.push(...last[0], ...last[i], ...last[i + 1]);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.computeVertexNormals();
    shape(g, c);
  }
  body(sections, paint);
  body(
    [
      [0.87, 0.865, -1.32, van ? 2.08 : 1.98],
      [H - 0.076, van ? 0.806 : 0.683, -0.53, rear - 0.13],
    ],
    glass,
  );
  body(
    [
      [H - 0.076, van ? 0.81 : 0.69, -0.55, rear - 0.11],
      [H, van ? 0.75 : 0.58, -0.43, rear - 0.24],
    ],
    paint,
  );
  box(0, H - 0.046, rear - 0.116, 1.43, 0.065, 0.135, paint);
  box(0, 0.325, 2.152, 1.68, 0.145, 0.095, rubber);
  box(0, 0.589, 2.19, 0.52, 0.126, 0.021, 0xdce1dc);
  box(0, 0.78, 2.149, 0.113, 0.064, 0.04, 0xc2b9b4);
  box(0, H - 0.08, rear - 0.045, 0.52, 0.04, 0.032, 0xf0273c);
  for (const s of [-1, 1]) {
    for (const z of [-1.32, 1.37]) {
      for (const [r, l, c] of [
        [0.346, 0.844, rubber],
        [0.2, 0.946, 0x686982],
      ]) {
        shape(
          new T.CylinderGeometry(r, r, r > 0.3 ? 0.212 : 0.02, 14)
            .rotateZ(Math.PI / 2)
            .translate(s * l, 0.348, z),
          c,
        );
      }
    }
    box(s * 0.92, 0.99, -0.68, 0.235, 0.116, 0.16, paint);
    box(s * 0.56, 0.759, 2.167, 0.52, 0.145, 0.063, 0x8d0019);
    box(s * 0.567, 0.789, 2.206, 0.486, 0.044, 0.017, 0xff4054);
    box(s * 0.73, 0.727, 2.207, 0.16, 0.046, 0.016, 0xff8a75);
    box(s * 0.735, 0.3, 2.206, 0.17, 0.064, 0.06, 0x818189);
    if (van) box(s * 0.829, 1.372, 0.52, 0.09, 0.998, 0.098, paint);
  }
  return mergeGeometries(shapes);
}
export function makeTraffic(scene) {
  const palette = [
    0xf4eee8, 0x32416a, 0x913140, 0x8b9ba9, 0xe6c5a3, 0x243043, 0x246798,
    0xdedfe2,
  ];
  const geometry = palette.map((color, i) => vehicle(color, i % 3 === 1));
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.26,
    side: T.DoubleSide,
  });
  const group = new T.Group();
  scene.add(group);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, "#fff");
  glow.addColorStop(0.24, "#ffffff6a");
  glow.addColorStop(1, "#fff0");
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(canvas);
  const light = new T.SpriteMaterial({
    map,
    color: 0xff192c,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.86,
  });
  const shade = new T.MeshBasicMaterial({
    map,
    color: 0x00000a,
    transparent: true,
    depthWrite: false,
  });
  const base = new T.PlaneGeometry(4.7, 8.5);
  base.rotateX(-Math.PI / 2);
  const cars = Array.from({ length: 18 }, (_, i) => {
    const car = new T.Mesh(geometry[i % geometry.length], mat);
    group.add(car);
    const shadow = new T.Mesh(base, shade);
    shadow.position.y = 0.004;
    car.add(shadow);
    for (const s of [-1, 1]) {
      const lamp = new T.Sprite(light);
      lamp.position.set(s * 0.567, 0.789, 2.28);
      lamp.scale.set(1.42, 0.72, 1);
      car.add(lamp);
    }
    return car;
  });
  return { cars, map };
}
