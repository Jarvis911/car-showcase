import * as T from "three";
import { kit, up, tau } from "../engine/parts.js";

export const sides = [-1, 1];
export function child(parent, p, angle = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(...p);
  g.rotation.x = angle;
  return g;
}
export function hose(k, m, points, r, boots = []) {
  const line = k.pipe(m.rubber, r, points, 32, 14);
  for (const t of [0.065, 0.935]) {
    k.band(m.polymer, line, t, r + 2, 21);
    k.band(m.steel, line, t, r + 3, 10);
    k.band(m.chrome, line, t + 0.012, r + 3.3, 1.7);
  }
  for (const [start, stop] of boots)
    for (let t = start; t < stop; t += 7 / line.getLength())
      k.band(m.black, line, t, r + 1.6, 4, 12);
  return line;
}

export function filler(k, m, p, r, color) {
  const [x, y, z] = p;
  k.cyl(m.rubber, [x, y - 28, z], r + 6, 54);
  k.cyl(m.steel, [x, y - 8, z], r + 7, 6);
  k.cyl(color, p, r, 16, undefined, 40);
  k.cyl(m.black, [x, y + 8, z], 0.78 * r, 3);
  k.box(color, [x, y + 11, z], [1.75 * r, 9, 11], 3);
  for (let i = 0; i < 20; i++) {
    const a = (tau * i) / 20;
    k.box(color, [x + r * Math.cos(a), y, z + r * Math.sin(a)], [4, 14, 5], 0, [
      0,
      -a,
      0,
    ]);
  }
}

// Curved blade planform with twist from the hub to the tip.
function blade(angle) {
  const positions = [],
    faces = [];
  for (let i = 0; i <= 9; i++) {
    const t = i / 9,
      r = 26 + 111 * t;
    for (let j = 0; j <= 4; j++) {
      const v = j / 4 - 0.5,
        a = angle + 0.47 * t * t - 0.13 * t + v * (0.92 - 0.4 * t);
      positions.push(
        Math.cos(a) * r,
        v * (19 - 9 * t) + 4 * Math.cos(Math.PI * v),
        Math.sin(a) * r,
      );
      const k = i * 5 + j;
      if (i && j) faces.push(k - 6, k - 5, k, k - 6, k, k - 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

export function coolingFan(parent, m, p, r) {
  const frame = child(parent, p),
    spindle = child(frame, [0, 0, 0]);
  frame.scale.setScalar(r / 146);
  const fan = kit(spindle, m),
    cage = kit(frame, m);
  const bladeMat = m.polymer.clone();
  bladeMat.onBeforeCompile = m.polymer.onBeforeCompile;
  bladeMat.customProgramCacheKey = m.polymer.customProgramCacheKey;
  bladeMat.side = T.DoubleSide;
  for (let i = 0; i < 9; i++)
    fan.add(bladeMat, blade((i * tau) / 9), [0, 0, 0]);
  fan.cyl(m.iron, [0, 0, 0], 34, 22);
  fan.ring(m.black, [0, 0, 0], 136, 3, up, 56);
  fan.finish();
  cage.ring(m.black, [0, 4, 0], 146, 9, up, 64);
  cage.ring(m.iron, [0, 12, 0], 146, 2, up, 64);
  for (let i = 1; i <= 4; i++)
    cage.ring(m.black, [0, 17, 0], 29 + i * 23, 2, up, 56);
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7,
      point = (r, y, angle) => [Math.cos(angle) * r, y, Math.sin(angle) * r];
    cage.pipe(
      m.polymer,
      4.6,
      [point(26, 22, a), point(83, 20, a + 0.19), point(147, 13, a + 0.27)],
      10,
      8,
    );
  }
  cage.cyl(m.black, [0, 21, 0], 38, 14);
  cage.cyl(m.alloy, [0, 29, 0], 30, 4);
  cage.cyl(m.iron, [0, 32, 0], 18, 6);
  cage.bolt([0, 36, 0], up, 7);
  for (let j = 0; j < 3; j++) {
    const a = (j * tau) / 3;
    cage.bolt([24 * Math.cos(a), 32, 24 * Math.sin(a)], up, 3.6);
  }
  const feed = cage.pipe(m.black, 6, [
    [0, 25, 0],
    [-14, 25, -61],
    [-18, 22, -119],
    [-45, 16, -146],
    [-61, 0, -154],
  ]);
  for (const t of [0.32, 0.65]) cage.band(m.alloy, feed, t, 7.2, 6);
  cage.finish();
  return spindle;
}
