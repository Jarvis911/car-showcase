import * as T from "three";
import { shadow } from "./studio";

// First attempt, built from scratch. The pivot coordinates match the studio
// rig so an open door, removed rim or tilted wing survives a comparison.
export function firstBuild(studio, parts) {
  const scene = new T.Scene();
  const lights = studio.children
    .filter((o) => o.isLight)
    .map((o) => {
      const copy = o.clone();
      scene.add(copy);
      return [o, copy];
    });
  const flat = (color) =>
    new T.MeshStandardMaterial({
      color,
      flatShading: true,
      roughness: 0.82,
      side: T.DoubleSide,
    });
  const silver = flat(0xb8bac1),
    black = flat(0x141315),
    rubber = flat(0x242325),
    glass = flat(0x334353),
    tin = flat(0x878589),
    red = flat(0xd30d14),
    yellow = flat(0xffbb29),
    white = flat(0xf6f3de),
    tail = flat(0xef081b),
    lamp = flat(0xffffe5),
    tape = flat(0xb9b5a5);
  const half = Math.PI / 2;
  function add(parent, obj, x = 0, y = 0, z = 0) {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  const group = (p, ...v) => add(p, new T.Group(), ...v);
  function box(p, m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const o = add(p, new T.Mesh(new T.BoxGeometry(w, h, d), m), x, y, z);
    o.rotation.set(rx, ry, rz);
    return o;
  }
  function disc(p, m, x, y, z, r, h, n = 8, axis = "z") {
    const o = add(
      p,
      new T.Mesh(new T.CylinderGeometry(r, r, h, n), m),
      x,
      y,
      z,
    );
    if (axis === "x") o.rotation.z = half;
    if (axis === "z") o.rotation.x = half;
    return o;
  }
  function wire(p, m, points, r = 0.012) {
    const path = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    return add(p, new T.Mesh(new T.TubeGeometry(path, 9, r, 4), m));
  }
  // Marker on tape. Slightly crooked strokes, including the handwritten
  // badge and number plate, stay legible even with no fonts installed.
  function sticker(p, x, y, z, w, h, angle, kind, tilt = 0) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 136;
    const g = c.getContext("2d");
    g.fillStyle = kind === "side" ? "#171619" : "#ece9da";
    g.fillRect(0, 0, 512, 136);
    g.lineWidth = 13;
    g.lineJoin = "round";
    g.lineCap = "round";
    g.strokeStyle = kind === "side" ? "#dcdcdc" : "#1b181b";
    if (kind === "face") {
      for (const x of [169, 336]) {
        g.beginPath();
        g.moveTo(x, 25);
        g.lineTo(x - 2, 57);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(139, 74);
      g.quadraticCurveTo(246, 157, 378, 73);
      g.stroke();
    } else {
      for (const a of [
        [
          [96, 31],
          [57, 24],
          [28, 47],
          [22, 99],
          [76, 110],
          [92, 69],
          [65, 68],
        ],
        [
          [123, 28],
          [192, 21],
        ],
        [
          [159, 26],
          [145, 108],
        ],
        [
          [214, 29],
          [277, 23],
          [242, 60],
          [269, 69],
          [249, 109],
          [196, 103],
        ],
        [
          [316, 111],
          [330, 24],
          [381, 28],
          [370, 57],
          [326, 65],
          [382, 109],
        ],
        [
          [481, 28],
          [434, 25],
          [415, 52],
          [472, 73],
          [454, 105],
          [408, 99],
        ],
      ]) {
        g.beginPath();
        for (const xy of a) g.lineTo(...xy);
        g.stroke();
      }
    }
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const o = add(
      p,
      new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map })),
      x,
      y,
      z,
    );
    o.rotation.set(0, angle, tilt);
  }
  const root = group(scene),
    links = [];
  function hinge(p, id, x, y, z) {
    const o = group(p, x, y, z);
    o.userData.part = id;
    links.push([o, parts[id]]);
    return o;
  }
  // The two rectangular bumpers and oversized wheels are intentionally
  // left square and proud of the body, like a first project in Blender.
  shadow(root, 4, 7.5, 0.36);
  shadow(root, 2.82, 6.35, 0.84, 4);
  box(root, black, 0, 0.176, 0, 1.79, 0.15, 4.29);
  box(root, silver, 0, 0.375, 0, 1.68, 0.33, 4.32);
  box(root, black, 0, 0.52, 0.02, 1.53, 0.08, 1.58);
  box(root, silver, 0, 0.625, -0.84, 1.65, 0.25, 0.23);
  box(root, silver, 0, 0.627, 0.763, 1.64, 0.24, 0.19);
  box(root, silver, 0, 0.56, -2.105, 1.81, 0.39, 0.22);
  box(root, black, 0, 0.223, -2.191, 1.8, 0.18, 0.13);
  box(
    root,
    tail,
    0,
    0.679,
    -2.226,
    1.69,
    0.098,
    0.044,
    0,
    0,
    -0.016,
  ).userData.part = "lights";
  sticker(root, 0.012, 0.438, -2.221, 0.548, 0.152, Math.PI, "face", 0.049);
  box(root, black, 0, 0.325, 2.152, 1.67, 0.236, 0.075);
  box(root, black, 0, 0.146, 2.131, 1.94, 0.069, 0.36);
  box(root, silver, 0, 0.49, 2.104, 1.78, 0.145, 0.179);
  for (let i = -4; i <= 4; i++)
    box(
      root,
      tin,
      i * 0.161,
      0.32,
      2.199,
      0.033,
      0.159,
      0.033,
      0,
      0,
      i * 0.018,
    );
  // Sloping panes and blunt, over-tall roof.
  box(root, silver, 0, 1.31, -0.22, 1.454, 0.099, 1.18);
  box(root, glass, 0, 1.011, 0.602, 1.4, 0.051, 0.805, 0.822);
  box(root, glass, 0, 1.014, -1.09, 1.42, 0.055, 0.849, -0.766);
  const hood = hinge(root, "hood", 0, 0.86, 0.84);
  box(hood, silver, 0, -0.185, 0.676, 1.18, 0.104, 1.36, 0.171);
  for (const side of [-1, 1]) {
    box(hood, black, 0.408 * side, -0.124, 0.631, 0.17, 0.063, 0.368, 0.161);
  }
  box(hood, yellow, 0, -0.202, 1.159, 0.09, 0.024, 0.111, 0.18, 0, 0.18);
  // An AA battery, two leads and a desk fan stand in for the front plumbing.
  box(root, black, 0, 0.54, 1.413, 1.115, 0.054, 1.052);
  box(root, tin, -0.19, 0.602, 1.214, 0.55, 0.081, 0.34);
  box(root, red, -0.19, 0.649, 1.214, 0.55, 0.044, 0.34);
  for (const s of [-1, 1]) {
    const x = -0.19 + 0.178 * s;
    disc(root, tin, x, 0.678, 1.255, 0.044, 0.019, 6, "y");
    box(root, white, x, 0.673, 1.136, 0.089, 0.012, 0.018);
    if (s > 0) box(root, white, x, 0.673, 1.136, 0.018, 0.012, 0.089);
    wire(root, s > 0 ? red : black, [
      [x, 0.685, 1.255],
      [x + 0.02, 0.613, 1.49],
      [0.31 + 0.09 * s, 0.584, 1.64],
      [0.31, 0.57, 1.47],
    ]);
  }
  const fan = group(root, 0.237, 0.585, 1.531);
  for (let j = 0; j < 3; j++)
    box(fan, tin, 0, 0, 0, 0.475, 0.032, 0.077, 0, (j * Math.PI) / 3);
  disc(fan, red, 0, 0.014, 0, 0.056, 0.026, 6, "y");
  const deck = hinge(root, "deck", 0, 0.92, -1.64);
  box(deck, silver, 0, -0.064, -0.071, 1.37, 0.112, 1.02, -0.142);
  for (let i = -4; i <= 4; i++)
    box(deck, black, i * 0.117, -0.002, -0.06, 0.069, 0.031, 0.332, -0.142);
  const wing = hinge(deck, "wing", 0, 0.25, -0.23);
  box(wing, black, 0, 0.179, -0.118, 2.24, 0.097, 0.41, -0.089, 0.03, -0.041);
  for (const s of [-1, 1]) {
    box(
      deck,
      black,
      s * 0.49,
      0.185,
      -0.328,
      0.081,
      0.495,
      0.098,
      0,
      0,
      -s * 0.107,
    );
    box(
      deck,
      tape,
      s * 0.504,
      0.05,
      -0.326,
      0.109,
      0.102,
      0.135,
      0,
      0.05,
      s * 0.036,
    );
    box(
      wing,
      black,
      s * 1.108,
      0.189 - s * 0.043,
      -0.118 - s * 0.03,
      0.071,
      0.23,
      0.507,
      0.088,
      0,
      s * 0.14,
    );
    box(root, silver, s * 0.72, 0.601, -1.433, 0.337, 0.403, 1.265);
    box(root, silver, s * 0.69, 0.577, 1.45, 0.397, 0.273, 1.357, 0.105);
    const lens = group(root, s * 0.689, 0.649 + s * 0.035, 2.015);
    lens.userData.part = "lights";
    lens.rotation.x = -0.49;
    disc(lens, black, 0, 0, 0, 0.228, 0.129, 9);
    disc(lens, lamp, 0, 0, 0.069, 0.183, 0.051, 8);
    box(lens, tin, 0, 0, 0.101, 0.316, 0.023, 0.023, 0, 0, -s * 0.14);
    disc(root, tin, s * 0.173, 0.214, -2.246, 0.105, 0.166, 7);
    disc(root, black, s * 0.173, 0.214, -2.332, 0.076, 0.01, 7);
    box(root, silver, s * 0.72, 1.033, -1.094, 0.071, 0.086, 0.87, -0.766);
    box(root, silver, s * 0.707, 1.052, 0.604, 0.069, 0.083, 0.828, 0.793);
    box(root, silver, s * 0.743, 1.027, -0.749, 0.108, 0.53, 0.11);
    const door = hinge(
      root,
      s > 0 ? "driver" : "passenger",
      s * 0.814,
      0.61,
      0.625,
    );
    box(door, silver, s * 0.027, -0.105, -0.701, 0.104, 0.54, 1.398);
    box(door, black, s * 0.093, 0.041, -1.076, 0.05, 0.049, 0.226, 0, 0.038);
    box(door, black, s * 0.149, 0.236, -0.133, 0.336, 0.092, 0.128);
    box(
      door,
      silver,
      s * 0.263,
      0.296,
      -0.146,
      0.204,
      0.158,
      0.18,
      0,
      0.19 * s,
    );
    sticker(
      door,
      s * 0.082,
      -0.229,
      -0.696,
      1.21,
      0.195,
      s * half,
      "side",
      -0.031 * s,
    );
    const pane = hinge(door, s > 0 ? "glassL" : "glassR", 0, 0, 0);
    box(
      pane,
      glass,
      -s * 0.06,
      0.405,
      -0.807,
      0.047,
      0.502,
      1.037,
      0,
      0,
      0.159 * s,
    );
    box(root, black, s * 0.432, 0.564, -0.364, 0.512, 0.13, 0.615);
    box(root, black, s * 0.432, 0.83, -0.637, 0.515, 0.644, 0.133, 0.187);
    box(root, red, s * 0.432, 1.156, -0.709, 0.342, 0.185, 0.15, 0.187);
    for (const rear of [false, true]) {
      const id = (rear ? "rear" : "front") + (s === 1 ? "L" : "R"),
        z = rear ? -1.211 : 1.24;
      const wheel = hinge(root, id, 0.77 * s, 0.354, z);
      const rim = hinge(wheel, "rim" + id, 0, 0, 0);
      const t = add(
        wheel,
        new T.Mesh(new T.TorusGeometry(0.297, 0.111, 5, 8), rubber),
        s * 0.135,
        0,
        0,
      );
      t.rotation.y = half;
      t.scale.z = 1.65;
      const hub = group(rim, s * 0.252, 0, 0);
      disc(hub, black, 0, 0, 0, 0.242, 0.095, 8, "x");
      for (let j = 0; j < 3; j++)
        box(hub, tin, s * 0.059, 0, 0, 0.036, 0.451, 0.053, j * 1.047 + 0.25);
      disc(hub, yellow, 0.084 * s, 0, 0, 0.068, 0.056, 6, "x");
      disc(root, tin, s * 0.88, 0.354, z, 0.17, 0.041, 8, "x");
      box(root, red, s * 0.91, 0.354, z + 0.132, 0.066, 0.175, 0.088);
      shadow(wheel, 0.98, 0.92, 0.93).position.set(0.125 * s, -0.351, 0);
    }
  }
  // A toy flat six with tin-can cylinders and a wind-up key.
  const motor = group(scene);
  const cover = box(motor, red, 0, 0.174, 0, 0.499, 0.109, 0.492);
  box(motor, tin, 0, 0, 0, 0.405, 0.316, 0.503);
  const cans = [];
  for (const s of [-1, 1])
    for (let j = -1; j <= 1; j++) {
      const tube = disc(
        motor,
        tin,
        0.292 * s,
        0,
        0.183 * j,
        0.083,
        0.231,
        8,
        "x",
      );
      cans.push([tube, s, j]);
      disc(motor, black, 0.409 * s, 0, 0.183 * j, 0.084, 0.064, 8, "x");
      wire(motor, s > 0 ? red : yellow, [
        [0.401 * s, 0.049, 0.183 * j],
        [0.29 * s, 0.232, 0.183 * j],
        [0.15 * s, 0.215, 0.183 * j],
      ]);
    }
  const key = group(motor, 0, 0.229, 0);
  disc(key, yellow, 0, 0.046, 0, 0.015, 0.104, 6, "y");
  for (const s of [-1, 1])
    add(
      key,
      new T.Mesh(new T.TorusGeometry(0.048, 0.011, 4, 8), yellow),
      s * 0.052,
      0.119,
      0,
    );
  // Cockpit made of boxes with a very optimistic speedometer.
  box(root, black, 0, 0.734, 0.602, 1.51, 0.212, 0.308);
  box(root, tin, -0.044, 0.763, 0.442, 0.359, 0.185, 0.026);
  box(root, glass, -0.044, 0.763, 0.424, 0.323, 0.14, 0.016);
  sticker(root, -0.044, 0.763, 0.412, 0.233, 0.097, Math.PI, "face");
  disc(root, white, 0.344, 0.809, 0.434, 0.099, 0.04, 10);
  for (let i = -4; i <= 4; i++) {
    const dial = group(root, 0.344, 0.809, 0.412);
    dial.rotation.z = i * 0.55;
    box(dial, i > 2 ? red : black, 0, 0.082, 0, 0.006, 0.018, 0.005);
  }
  const needle = group(root, 0.344, 0.809, 0.407);
  box(needle, red, 0, 0.042, 0, 0.009, 0.084, 0.01);
  const steering = hinge(root, "steering", 0.344, 0.765, 0.259);
  const hoop = add(
    steering,
    new T.Mesh(new T.TorusGeometry(0.168, 0.024, 5, 8), black),
  );
  hoop.userData.part = "steering";
  box(steering, tin, 0, 0, 0, 0.316, 0.032, 0.02);
  box(steering, tin, 0, -0.079, 0, 0.033, 0.158, 0.021);
  disc(steering, yellow, 0, 0, 0, 0.044, 0.055, 6);
  let phase = 0;
  return {
    scene,
    root,
    update({ model, lit, focused, engine, running, fanOn, rpm, dt }) {
      for (const [a, b] of lights) b.intensity = a.intensity;
      scene.environment = studio.environment;
      scene.environmentIntensity = studio.environmentIntensity;
      silver.color.copy(model.materials[1].color);
      for (const [o, p] of links) {
        o.position.copy(p.position);
        o.quaternion.copy(p.quaternion);
      }
      lamp.emissive.set(lit ? 0xffffab : 0x2b281a);
      tail.emissive.set(lit ? 0xff1000 : 0x520000);
      root.visible = focused !== "engine";
      motor.position.set(
        0,
        root.visible ? 0.556 : 0.46,
        root.visible ? -1.798 : 0,
      );
      motor.scale.setScalar(root.visible ? 0.78 : 1);
      cover.visible = engine?.cover.visible ?? true;
      if (fanOn) fan.rotation.y += dt * 5;
      if (running) {
        phase += dt * 17;
        key.rotation.y = phase * 0.36;
      }
      needle.rotation.z = 2.17 - rpm * 0.00049;
      for (const [tube, s, j] of cans)
        tube.position.x = s * (0.292 + 0.035 * Math.sin(phase + j * 2.09));
    },
  };
}
