import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const mat = (color, metalness = 0.2, roughness = 0.42) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const black = mat(0x131416),
  hose = mat(0x222329, 0.08, 0.61),
  plastic = mat(0x323338),
  steel = mat(0x93949a, 0.8, 0.31),
  alloy = mat(0x63646a, 0.68, 0.28),
  red = mat(0xbd0018),
  brass = mat(0xc29a52, 0.8, 0.32),
  silver = mat(0xbcbcbb, 0.66, 0.21),
  blue = mat(0x155496),
  yellow = mat(0xf7b309);
const tau = Math.PI * 2;
const V = (p) => new T.Vector3(...p);
export function batch(parent) {
  // Keep individual fasteners and fins in one draw call per finish.
  const bins = new Map();
  function add(m, g, p, rotation) {
    if (rotation)
      g.applyQuaternion(
        rotation.isQuaternion
          ? rotation
          : new T.Quaternion().setFromEuler(new T.Euler(...rotation)),
      );
    g.translate(...p);
    if (!bins.has(m)) bins.set(m, []);
    bins.get(m).push(g.index ? g.toNonIndexed() : g);
  }
  function box(m, p, d, r = 0, rot) {
    add(
      m,
      r ? new RoundedBoxGeometry(...d, 2, r) : new T.BoxGeometry(...d),
      p,
      rot,
    );
  }
  function cyl(m, p, r, h, segments = 32, rot) {
    add(m, new T.CylinderGeometry(r, r, h, segments), p, rot);
  }
  function ring(m, p, r, t, rot = [Math.PI / 2, 0, 0]) {
    add(m, new T.TorusGeometry(r, t, 8, 72), p, rot);
  }
  function pipe(m, r, points, n = 24) {
    add(
      m,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map(V)),
        n,
        r,
        10,
        false,
      ),
      [0, 0, 0],
    );
  }
  function bolt(p, r = 0.006) {
    cyl(alloy, p, r * 1.4, 0.004);
    cyl(silver, [p[0], p[1] + 0.003, p[2]], r, 0.006, 6);
    cyl(black, [p[0], p[1] + 0.0061, p[2]], r * 0.5, 0.0005, 6);
  }
  function finish() {
    for (const [m, geo] of bins) {
      parent.add(new T.Mesh(mergeGeometries(geo), m));
      geo.forEach((g) => g.dispose());
    }
  }
  return { box, cyl, pipe, ring, bolt, finish };
}
export function label(
  parent,
  text,
  p,
  w,
  h,
  color = "#e6e6e6",
  rot = [-Math.PI / 2, 0, 0],
) {
  const el = document.createElement("canvas");
  el.width = 512;
  el.height = 96;
  const ctx = el.getContext("2d");
  ctx.font = "italic 900 72px sans-serif";
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.fillText(text, 256, 75, 500);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  mesh.position.set(...p);
  mesh.rotation.set(...rot);
  parent.add(mesh);
}
function rotor(parent, x, y, z, r) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const { box, cyl, finish } = batch(g);
  for (let j = 0; j < 9; j++) {
    const a = (j * tau) / 9;
    box(
      plastic,
      [Math.sin(a) * r * 0.57, 0, Math.cos(a) * r * 0.57],
      [0.36 * r, 0.007, r * 0.82],
      0.003,
      [0.1, a + 0.19, 0.36, "YXZ"],
    );
  }
  cyl(black, [0, 0, 0], r * 0.29, 0.022);
  cyl(alloy, [0, 0.012, 0], r * 0.17, 0.004);
  cyl(black, [0, 0.015, 0], r * 0.084, 0.004, 6);
  finish();
  return g;
}
function radiator(group, fans) {
  const { box, cyl, pipe, ring, finish, bolt } = batch(group);
  const core = new T.Group();
  core.position.set(0, 0.56, 1.716);
  core.rotation.x = 0.27;
  group.add(core);
  const grid = batch(core);
  grid.box(black, [0, -0.045, 0], [0.66, 0.09, 0.45], 0.016);
  for (let i = -51; i <= 51; i++)
    grid.box(alloy, [i * 0.0059, 0.001, 0], [0.0024, 0.006, 0.41]);
  for (let i = -14; i <= 14; i++)
    grid.box(steel, [0, 0.004, i * 0.014], [0.62, 0.002, 0.0015]);
  for (const s of [-1, 1]) {
    grid.box(plastic, [s * 0.321, 0.006, 0], [0.038, 0.046, 0.46], 0.007);
    grid.box(hose, [0, 0.015, s * 0.214], [0.63, 0.04, 0.029], 0.007);
    for (let i = -4; i <= 4; i++) grid.bolt([s * 0.32, 0.03, i * 0.05], 0.004);
    const x = s * 0.153;
    grid.ring(black, [x, 0.026, 0], 0.148, 0.011);
    fans.push(rotor(core, x, 0.029, 0, 0.138));
    for (let i = 1; i < 6; i++)
      grid.ring(plastic, [x, 0.052, 0], i * 0.024, 0.002);
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      grid.box(
        black,
        [x + 0.092 * Math.sin(a), 0.055, 0.092 * Math.cos(a)],
        [0.009, 0.011, 0.13],
        0.002,
        [0, a, 0],
      );
    }
    grid.cyl(plastic, [x, 0.056, 0], 0.038, 0.013);
    grid.bolt([x, 0.064, 0], 0.009);
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3;
      grid.bolt([x + 0.027 * Math.cos(a), 0.064, 0.027 * Math.sin(a)], 0.003);
    }
    grid.pipe(black, 0.009, [
      [x, 0.059, 0],
      [x, 0.054, -0.104],
      [x, 0.05, -0.166],
      [s * 0.28, 0.048, -0.176],
      [s * 0.319, 0.052, -0.18],
    ]);
    pipe(hose, 0.024, [
      [s * 0.316, 0.614, 1.56],
      [s * 0.342, 0.721, 1.49],
      [s * 0.315, 0.77, 1.34],
      [s * 0.282, 0.8, 1.22],
      [s * 0.237, 0.78, 1.135],
    ]);
    for (let i = 0; i < 11; i++)
      ring(
        black,
        [s * (0.324 + i * 0.002), 0.764 - i * 0.003, 1.36 + 0.011 * i],
        0.024,
        0.0026,
        [1.88, 0, 0.14],
      );
    for (const i of [0, 1])
      ring(
        steel,
        [s * (0.313 + 0.027 * i), 0.77 - 0.045 * i, 1.329 + i * 0.156],
        0.024,
        0.0038,
        [1.88, 0, 0.14],
      );
    box(plastic, [s * 0.407, 0.771, 1.267], [0.103, 0.043, 0.157], 0.01);
    for (let j = 0; j < 5; j++)
      box(
        black,
        [s * 0.407, 0.795, 1.22 + j * 0.022],
        [0.083, 0.009, 0.009],
        0.002,
      );
    for (let j = 0; j < 4; j++) {
      const path = [
        [s * 0.39, 0.78, 1.29],
        [s * (0.37 + j * 0.007), 0.79, 1.36],
        [s * (0.38 + j * 0.006), 0.75, 1.46],
        [s * (0.37 + j * 0.007), 0.716, 1.616],
        [s * 0.31, 0.63, 1.65],
      ];
      pipe([red, black, blue, yellow][j], 0.003, path);
    }
    for (const z of [1.39, 1.49, 1.55])
      box(
        black,
        [s * 0.39, 0.772 - (z - 1.39) * 0.38, z],
        [0.044, 0.018, 0.011],
        0.003,
      );
    cyl(black, [s * 0.477, 0.786, 1.129], 0.055, 0.035);
    cyl(alloy, [s * 0.477, 0.805, 1.129], 0.04, 0.01);
    cyl(black, [s * 0.477, 0.815, 1.129], 0.021, 0.015);
    bolt([s * 0.477, 0.824, 1.129], 0.009);
    for (let j = 0; j < 3; j++)
      bolt(
        [
          s * 0.477 + 0.031 * Math.sin((j * tau) / 3),
          0.81,
          1.129 + 0.031 * Math.cos((j * tau) / 3),
        ],
        0.005,
      );
    pipe(alloy, 0.009, [
      [s * 0.322, 0.55, 1.87],
      [s * 0.326, 0.608, 1.814],
      [s * 0.368, 0.7, 1.723],
      [s * 0.424, 0.71, 1.52],
    ]);
  }
  grid.finish();
  box(black, [0, 0.773, 1.244], [0.47, 0.065, 0.264], 0.018);
  box(plastic, [0, 0.805, 1.227], [0.45, 0.023, 0.19], 0.011);
  box(black, [0, 0.819, 1.23], [0.273, 0.008, 0.154], 0.004);
  label(group, "GT3 RS", [0, 0.824, 1.23], 0.221, 0.055);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      box(
        alloy,
        [s * (0.149 + j * 0.013), 0.819, 1.226],
        [0.006, 0.008, 0.132],
        0.002,
      );
    for (let j = -1; j <= 1; j++)
      bolt([s * 0.214, 0.817, 1.226 + j * 0.072], 0.005);
  }
  for (let j = 0; j < 6; j++) {
    pipe([black, red, black, alloy, black, red][j], 0.004, [
      [0.405, 0.773, 1.31],
      [0.282, 0.776, 1.367 + j * 0.008],
      [0.121, 0.77, 1.387 + j * 0.009],
      [-0.125, 0.77, 1.375 + j * 0.009],
      [-0.27, 0.774, 1.36 + j * 0.008],
      [-0.39, 0.77, 1.305],
    ]);
  }
  for (let i = -2; i <= 2; i++)
    box(
      black,
      [i * 0.107, 0.774, 1.403 - Math.abs(i) * 0.01],
      [0.012, 0.015, 0.063],
      0.003,
    );
  cyl(black, [-0.254, 0.78, 1.158], 0.046, 0.053);
  cyl(blue, [-0.254, 0.811, 1.158], 0.042, 0.017, 18);
  box(blue, [-0.254, 0.82, 1.158], [0.068, 0.012, 0.013], 0.002);
  box(red, [0.262, 0.803, 1.155], [0.06, 0.028, 0.067], 0.006);
  label(group, "+", [0.262, 0.819, 1.155], 0.06, 0.032);
  finish();
}
function brake(parent, s, front) {
  const { cyl, ring, pipe, bolt, finish } = batch(parent);
  const axial = [0, 0, Math.PI / 2],
    side = [0, Math.PI / 2, 0];
  for (let j = 0; j < 28; j++) {
    for (let i = 0; i < 4; i++) {
      const a = ((j + i * 0.18) * tau) / 28,
        r = 0.143 + i * 0.015;
      cyl(
        black,
        [s * 0.048, r * Math.sin(a), r * Math.cos(a)],
        0.0034,
        0.002,
        10,
        axial,
      );
    }
  }
  for (let j = 0; j < 4; j++)
    ring(alloy, [s * 0.048, 0, 0], 0.14 + j * 0.018, 0.0006, side);
  cyl(alloy, [s * 0.056, 0, 0], 0.095, 0.028, 64, axial);
  cyl(black, [s * 0.073, 0, 0], 0.079, 0.009, 64, axial);
  cyl(steel, [s * 0.086, 0, 0], 0.047, 0.02, 48, axial);
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12;
    cyl(
      silver,
      [s * 0.081, 0.064 * Math.sin(a), 0.064 * Math.cos(a)],
      0.006,
      0.013,
      6,
      axial,
    );
    ring(alloy, [s * (0.097 + j * 0.0029), 0, 0], 0.035, 0.0015, side);
  }
  cyl(black, [s * 0.113, 0, 0], 0.034, 0.04, 48, axial);
  cyl(steel, [s * 0.133, 0, 0], 0.03, 0.002, 12, axial);
  cyl(black, [s * 0.134, 0, 0], 0.021, 0.003, 12, axial);
  const curve = [];
  for (let j = 0; j <= 160; j++) {
    const a = (tau * j) / 20;
    curve.push([
      s * (-0.187 + 0.056 * Math.sin(a)),
      0.064 + j * 0.0016,
      0.056 * Math.cos(a),
    ]);
  }
  pipe(red, 0.008, curve, 180);
  cyl(alloy, [-s * 0.187, 0.12, 0], 0.035, 0.21);
  cyl(silver, [-s * 0.187, 0.27, 0], 0.019, 0.18);
  cyl(black, [-s * 0.187, 0.34, 0], 0.074, 0.038);
  pipe(hose, 0.008, [
    [-s * 0.19, 0.28, 0.05],
    [-s * 0.155, 0.22, -0.05],
    [-s * 0.12, 0.116, -0.189],
    [-s * 0.043, 0.06, -0.192],
  ]);
  pipe(brass, 0.003, [
    [s * 0.003, 0.136, -0.156],
    [s * 0.01, 0.12, -0.196],
    [s * 0.047, 0, -0.21],
    [s * 0.015, -0.125, -0.166],
  ]);
  finish();
}
function sidewall(parent, s, rim) {
  const rubber = mat(0x19191b, 0.03, 0.68);
  const g = new T.LatheGeometry(
    [
      [0.274, 0.143],
      [0.276, 0.165],
      [0.282, 0.17],
      [0.29, 0.167],
      [0.307, 0.161],
      [0.328, 0.152],
      [0.343, 0.134],
      [0.348, 0.118],
    ].map(([x, y]) => new T.Vector2(x, y)),
    128,
  );
  rubber.side = T.DoubleSide;
  const o = new T.Mesh(g, rubber);
  o.rotation.z = (-s * Math.PI) / 2;
  parent.add(o);
  const { ring, cyl, finish } = batch(parent);
  for (const [r, x] of [
    [0.29, 0.167],
    [0.295, 0.165],
    [0.324, 0.154],
    [0.328, 0.152],
  ])
    ring(hose, [s * x, 0, 0], r, 0.001, [0, Math.PI / 2, 0]);
  ring(alloy, [s * 0.169, 0, 0], 0.278, 0.002, [0, Math.PI / 2, 0]);
  finish();
  const cap = batch(rim);
  cap.cyl(black, [s * 0.16, 0, 0], 0.029, 0.01, 36, [0, 0, Math.PI / 2]);
  cap.finish();
  label(rim, "RS", [s * 0.166, 0, 0], 0.055, 0.027, "#eee", [
    0,
    (s * Math.PI) / 2,
    0,
  ]);
}
export function mechanics({ root, parts, meshes }) {
  const fans = [];
  const cooling = (parts.cooling = new T.Group());
  root.add(cooling);
  cooling.userData.part = "hood";
  radiator(cooling, fans);
  for (const s of [-1, 1]) {
    for (const front of [false, true]) {
      const id = (front ? "front" : "rear") + (s > 0 ? "L" : "R");
      const w = parts[id];
      const rim = (parts["rim" + id] = new T.Group());
      w.add(rim);
      const tyre = (parts["tyre" + id] = new T.Group());
      w.add(tyre);
      const n = s > 0 ? (front ? 265 : 272) : front ? 279 : 286;
      tyre.attach(meshes[n]);
      rim.attach(meshes[n === 265 ? 75 : n - 2]);
      rim.attach(meshes[n === 265 ? 76 : n - 1]);
      rim.scale.set(1, 0.945, 0.945);
      sidewall(tyre, s, rim);
      brake(parts["brake" + id], s, front);
    }
  }
  const deck = new T.Group();
  parts.fansRear = deck;
  root.add(deck);
  const grate = batch(deck);
  for (const s of [-1, 1]) {
    const x = s * 0.182,
      z = -1.847;
    grate.cyl(black, [x, 0.855, z], 0.103, 0.021, 60);
    grate.ring(plastic, [x, 0.871, z], 0.1, 0.009);
    fans.push(rotor(deck, x, 0.877, z, 0.092));
    for (let k = 1; k <= 4; k++)
      grate.ring(alloy, [x, 0.897, z], k * 0.021, 0.0018);
    for (let k = 0; k < 5; k++) {
      const a = (k * tau) / 5;
      grate.box(
        plastic,
        [x + 0.055 * Math.sin(a), 0.898, z + 0.055 * Math.cos(a)],
        [0.009, 0.007, 0.1],
        0.002,
        [0, a, 0],
      );
    }
    grate.cyl(black, [x, 0.903, z], 0.03, 0.014);
    grate.bolt([x, 0.913, z]);
    for (let i = 0; i < 3; i++)
      grate.pipe(i === 1 ? red : black, 0.004, [
        [x, 0.889, z],
        [s * 0.248, 0.894, -1.92],
        [s * 0.31, 0.883 + i * 0.007, -1.936],
        [s * 0.353, 0.89, -1.88],
        [s * 0.345, 0.864, -1.783],
      ]);
    grate.cyl(hose, [s * 0.39, 0.85, -1.833], 0.046, 0.063);
    grate.cyl(
      s > 0 ? brass : blue,
      [s * 0.39, 0.888, -1.833],
      0.039,
      0.016,
      16,
    );
    grate.pipe(steel, 0.008, [
      [s * 0.36, 0.818, -1.73],
      [s * 0.36, 1, -1.752],
      [s * 0.36, 1.22, -1.784],
    ]);
    grate.pipe(black, 0.014, [
      [s * 0.36, 0.818, -1.73],
      [s * 0.36, 0.99, -1.752],
    ]);
  }
  grate.finish();
  const plate = batch(root);
  plate.box(black, [0, 0.405, -2.253], [0.438, 0.116, 0.014], 0.006);
  plate.finish();
  label(root, "911 GT3 RS", [0, 0.405, -2.261], 0.363, 0.068, "#efeff0", [
    0,
    Math.PI,
    0,
  ]);
  return fans;
}

export function dashboard({ root, meshes }) {
  const display = document.createElement("canvas");
  display.width = 960;
  display.height = 304;
  const ctx = display.getContext("2d");
  const map = new T.CanvasTexture(display);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const screen = new T.Mesh(
    new T.PlaneGeometry(0.324, 0.109),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  );
  screen.rotation.order = "YXZ";
  screen.rotation.y = Math.PI;
  screen.rotation.x = -0.177;
  screen.position.set(-0.044, 0.764, 0.429);
  root.add(screen);
  meshes[125].material = new T.MeshBasicMaterial({
    color: 0xff1a19,
    side: T.DoubleSide,
  });
  function text(str, x, y, style, color = "#f4f4f4") {
    ctx.fillStyle = color;
    ctx.font = style + "px sans-serif";
    ctx.fillText(str, x, y);
  }
  function draw(rpm) {
    ctx.fillStyle = "#07080b";
    ctx.fillRect(0, 0, 960, 304);
    text("GT3 RS", 44, 56, "italic 900 36");
    text("SPORT", 745, 53, "bold 24", "#ef1837");
    text("P", 883, 53, "bold 27");
    ctx.fillStyle = "#2d3036";
    ctx.fillRect(44, 82, 871, 2);
    text("ENGINE SPEED", 48, 137, "bold 20", "#adb1bb");
    text(String(rpm), 44, 221, "bold 66");
    text("rpm", 235, 220, "25", "#adb1bb");
    text("OIL TEMP", 456, 137, "bold 20", "#adb1bb");
    text("92 °C", 454, 215, "bold 43");
    text("COOLANT", 738, 137, "bold 20", "#adb1bb");
    text("89 °C", 738, 215, "bold 43");
    for (let j = 0; j < 45; j++) {
      ctx.fillStyle =
        j * 200 > rpm ? "#292a2d" : j > 35 ? "#e40a28" : "#ebebec";
      ctx.fillRect(46 + j * 19.4, 257, 16, 14);
    }
    map.needsUpdate = true;
  }
  draw(900);
  return draw;
}
