import * as T from "three";
import { batch, label } from "./mechanics";
import { shadow } from "./studio";

// Illustrative boxer engine. Each cylinder uses its own mirrored crank throw.
export function buildEngine(scene) {
  const group = new T.Group(),
    cover = new T.Group(),
    crank = new T.Group();
  scene.add(group);
  group.add(cover, crank);
  group.visible = false;
  shadow(group, 1.92, 1.32, 0.44, 3).position.y = 0.125;
  const finish = (color, metalness = 0.7, roughness = 0.34) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const cast = finish(0x989798),
    alloy = finish(0x4d5054),
    bright = finish(0xd6d4ca, 0.91, 0.2),
    red = finish(0xba0717, 0.4),
    rubber = finish(0x1b1b1d, 0.08, 0.55),
    black = finish(0x151619, 0.37),
    gold = finish(0xb28557),
    bronze = finish(0x785d45),
    blue = finish(0x285893, 0.4);
  const { box, pipe, cyl, ring, bolt, finish: merge } = batch(cover);
  const fixed = batch(group),
    shaft = batch(crank);
  const axisZ = [Math.PI / 2, 0, 0],
    axisX = [0, 0, Math.PI / 2],
    ringZ = [0, 0, 0];
  const pistons = [],
    pulleys = [];
  const tau = 2 * Math.PI;
  crank.position.y = 0.458;
  shaft.cyl(alloy, [0, 0, 0], 0.023, 0.677, 40, axisZ);
  fixed.box(alloy, [0, 0.236, 0], [0.36, 0.108, 0.54], 0.025);
  fixed.box(black, [0, 0.183, 0], [0.31, 0.04, 0.51], 0.014);
  for (let j = -10; j <= 10; j++)
    fixed.box(cast, [0, 0.225, j * 0.024], [0.37, 0.066, 0.006], 0.003);
  fixed.box(cast, [0, 0.297, 0], [0.51, 0.04, 0.544], 0.012);
  box(alloy, [0, 0.452, 0], [0.51, 0.297, 0.518], 0.03);
  box(cast, [0, 0.57, 0], [0.44, 0.12, 0.535], 0.016);
  box(rubber, [0, 0.714, 0], [0.25, 0.128, 0.527], 0.033);
  box(black, [0, 0.781, 0], [0.213, 0.031, 0.455], 0.014);
  for (const s of [-1, 1]) {
    box(alloy, [s * 0.3, 0.452, 0], [0.168, 0.27, 0.529], 0.018);
    for (let i = 0; i < 6; i++)
      box(
        cast,
        [s * (0.223 + 0.021 * i), 0.452, 0],
        [0.011, 0.297, 0.547],
        0.005,
      );
    box(black, [s * 0.365, 0.452, 0], [0.038, 0.307, 0.559], 0.011);
    box(red, [s * 0.402, 0.452, 0], [0.073, 0.277, 0.541], 0.027);
    box(black, [s * 0.441, 0.452, 0], [0.012, 0.087, 0.487], 0.005);
    for (let k = -2; k <= 2; k++)
      box(alloy, [s * 0.448, 0.452 + k * 0.011, 0], [0.004, 0.003, 0.45]);
    for (const y of [0.35, 0.554]) {
      for (let k = -3; k <= 3; k++) {
        cyl(bright, [s * 0.439, y, k * 0.073], 0.011, 0.012, 6, axisX);
        cyl(black, [s * 0.446, y, k * 0.073], 0.005, 0.004, 6, axisX);
      }
    }
    box(black, [s * 0.341, 0.603, 0], [0.06, 0.048, 0.512], 0.017);
    pipe(bright, 0.01, [
      [s * 0.32, 0.632, -0.252],
      [s * 0.323, 0.65, 0],
      [s * 0.32, 0.632, 0.253],
    ]);
    for (let j = -1; j <= 1; j++) {
      const z = 0.156 * j + s * 0.032;
      const phase = (tau * j) / 3 + (s < 0 ? Math.PI : 0);
      const x = 0.041 * Math.cos(phase),
        y = 0.041 * Math.sin(phase);
      shaft.cyl(bright, [x, y, z], 0.021, 0.044, 36, axisZ);
      for (const k of [-1, 1]) {
        shaft.box(alloy, [0, 0, z + k * 0.024], [0.141, 0.062, 0.014], 0.007, [
          0,
          0,
          phase,
        ]);
        shaft.cyl(cast, [-x, -y, z + k * 0.024], 0.042, 0.018, 36, axisZ);
      }
      const piston = new T.Group(),
        rod = new T.Group();
      group.add(piston, rod);
      const top = batch(piston);
      top.cyl(bright, [0, 0, 0], 0.051, 0.072, 60, axisX);
      for (let i = 0; i < 3; i++)
        top.cyl(
          black,
          [s * (0.011 + i * 0.008), 0, 0],
          0.0518,
          0.0035,
          60,
          axisX,
        );
      top.cyl(alloy, [s * 0.036, 0, 0], 0.043, 0.003, 48, axisX);
      top.cyl(alloy, [0, 0, 0], 0.014, 0.106, 30, axisZ);
      top.finish();
      const link = batch(rod);
      link.cyl(gold, [0, 0, 0], 0.031, 0.032, 40, axisZ);
      link.box(cast, [0.083, 0, 0], [0.165, 0.032, 0.023], 0.005);
      link.box(alloy, [0.089, 0, 0], [0.097, 0.016, 0.024], 0.007);
      link.cyl(bright, [0.165, 0, 0], 0.021, 0.025, 30, axisZ);
      link.finish();
      pistons.push({ phase, s, z, piston, rod });
      pipe(black, 0.047, [
        [s * 0.27, 0.53, z],
        [s * 0.249, 0.678, z],
        [s * 0.195, 0.717, z],
        [s * 0.083, 0.723, z * 0.86],
      ]);
      for (let i = 0; i < 3; i++)
        ring(alloy, [s * (0.14 + 0.012 * i), 0.72, z * 0.915], 0.047, 0.004, [
          0,
          Math.PI / 2,
          0,
        ]);
      cyl(bright, [s * 0.26, 0.614, z], 0.05, 0.014, 44);
      cyl(gold, [s * 0.292, 0.636, z + 0.033], 0.012, 0.05, 6);
      pipe(red, 0.006, [
        [s * 0.292, 0.665, z + 0.033],
        [s * 0.338, 0.676, z + 0.043],
        [s * 0.366, 0.617, z + 0.01],
        [s * 0.358, 0.613, 0.26],
      ]);
      pipe(rubber, 0.012, [
        [s * 0.366, 0.592, z],
        [s * 0.465, 0.577, z],
        [s * 0.471, 0.516, z],
        [s * 0.444, 0.452, z],
      ]);
      cyl(rubber, [s * 0.453, 0.452, z], 0.026, 0.035, 32, axisX);
      fixed.pipe(bronze, 0.029, [
        [s * 0.32, 0.331, z],
        [s * 0.323, 0.221, z],
        [s * 0.239, 0.191, z - 0.04],
        [s * 0.222, 0.204, -0.31],
        [s * 0.216, 0.25, -0.392],
      ]);
      fixed.cyl(gold, [s * 0.322, 0.304, z], 0.038, 0.021, 20);
    }
    for (let j = -4; j <= 4; j++) bolt([s * 0.093, 0.798, j * 0.05], 0.005);
    for (let j = -3; j <= 3; j++) fixed.bolt([s * 0.166, 0.322, j * 0.071]);
    fixed.cyl(alloy, [s * 0.216, 0.25, -0.4], 0.048, 0.05, 36, axisZ);
    fixed.cyl(black, [s * 0.216, 0.25, -0.426], 0.039, 0.005, 36, axisZ);
    pipe(rubber, 0.021, [
      [s * 0.325, 0.48, 0.24],
      [s * 0.28, 0.55, 0.33],
      [s * 0.18, 0.637, 0.327],
      [s * 0.08, 0.69, 0.237],
    ]);
    for (let i = 0; i < 3; i++) {
      pipe([blue, rubber, red][i], 0.005, [
        [s * 0.342, 0.628, -0.21],
        [s * 0.35, 0.646 + i * 0.012, -0.257],
        [s * 0.299, 0.645 + i * 0.012, -0.299],
        [s * 0.204, 0.58, -0.316],
        [s * 0.133, 0.457, -0.289],
      ]);
    }
    for (let j = -1; j <= 1; j++) bolt([s * 0.334, 0.63, j * 0.21]);
  }
  const pulleysAt = [
    [0, 0, 0.087],
    [-0.189, 0.059, 0.054],
    [0.17, 0.092, 0.065],
    [0.04, 0.193, 0.041],
  ];
  for (const [x, y, r] of pulleysAt) {
    const g = new T.Group();
    cover.add(g);
    g.position.set(x, y + 0.458, -0.334);
    const wheel = batch(g);
    wheel.cyl(black, [0, 0, 0], r, 0.041, 64, axisZ);
    wheel.cyl(alloy, [0, 0, -0.02], r * 0.89, 0.012, 48, axisZ);
    wheel.ring(bright, [0, 0, -0.027], r * 0.81, 0.003, ringZ);
    wheel.cyl(bright, [0, 0, -0.028], r * 0.29, 0.017, 6, axisZ);
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8;
      wheel.cyl(
        black,
        [r * 0.57 * Math.sin(a), r * 0.57 * Math.cos(a), -0.026],
        r * 0.14,
        0.004,
        24,
        axisZ,
      );
    }
    wheel.finish();
    pulleys.push({ g, r });
    cyl(cast, [x, y + 0.458, -0.284], r * 0.77, 0.117, 48, axisZ);
  }
  for (let i = -2; i <= 2; i++)
    pipe(
      rubber,
      0.0048,
      [
        [-0.04, 0.38, -0.336 + i * 0.008],
        [-0.226, 0.476, -0.336 + i * 0.008],
        [-0.231, 0.548, -0.336 + i * 0.008],
        [0.022, 0.685, -0.336 + i * 0.008],
        [0.2, 0.608, -0.336 + i * 0.008],
        [0.23, 0.533, -0.336 + i * 0.008],
        [0.04, 0.38, -0.336 + i * 0.008],
      ],
      60,
    );
  shaft.cyl(cast, [0, 0, 0.312], 0.158, 0.04, 84, axisZ);
  shaft.cyl(alloy, [0, 0, 0.335], 0.124, 0.02, 72, axisZ);
  for (let i = 0; i < 48; i++) {
    const a = (tau * i) / 48;
    shaft.box(
      bright,
      [0.157 * Math.cos(a), 0.157 * Math.sin(a), 0.312],
      [0.014, 0.011, 0.032],
      0.001,
      [0, 0, a],
    );
  }
  label(cover, "4.0", [0, 0.8, 0], 0.148, 0.066, "#f5f5f5", [
    -Math.PI / 2,
    0,
    -Math.PI / 2,
  ]);
  merge();
  fixed.finish();
  shaft.finish();
  let angle = 0;
  function animate(dt) {
    angle = (angle + dt * 3.2) % tau;
    crank.rotation.z = angle;
    for (const { g, r } of pulleys) g.rotation.z += (dt * 3.2 * 0.087) / r;
    for (const { piston, rod, z, s, phase } of pistons) {
      const x = 0.041 * Math.cos(angle + phase),
        y = 0.041 * Math.sin(angle + phase);
      const reach = s * Math.sqrt(0.165 ** 2 - y ** 2);
      piston.position.set(x + reach, 0.458, z);
      rod.position.set(x, 0.458 + y, z);
      rod.rotation.z = Math.atan2(-y, reach);
    }
  }
  animate(0);
  return { group, cover, animate };
}
