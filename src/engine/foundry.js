import * as T from "three";
import { tau, up, X, Z } from "./parts.js";

// Cross-sections along each plenum. The height, crown, draft and end
// radii are independent of the runners, throttle bores and badge pads.
const profiles = {
  porsche: [0.67, 0.14, 0.08, 0.04],
  supra: [0.73, 0.22, 0.14, 0.07],
  p1: [0.63, 0.19, 0.12, 0.11],
  centenario: [0.55, 0.16, 0.05, 0.08],
  laferrari: [0.81, 0.11, 0.12, 0.04],
};
export function casting(k, m, id, mat, origin, width, height, length) {
  const [exponent, fillet, taper, slope] = profiles[id];
  const power = (x) => Math.sign(x) * Math.abs(x) ** exponent;
  const slices = 48,
    steps = 44,
    vertices = [],
    indices = [];
  const section = (z, scale) => {
    const base = vertices.length / 3;
    for (let j = 0; j < slices; j++) {
      const a = (tau * j) / slices,
        top = power(Math.sin(a)),
        across = power(Math.cos(a));
      const x =
        across *
        width *
        0.5 *
        scale *
        (1 - taper * ((z - 1) / 2) ** 2) *
        (1 - 0.074 * Math.max(0, top));
      const y = height * 0.5 * (top * scale * (1 - slope * z * z) + 0.055 * z);
      vertices.push(x, y, (z * length) / 2);
      if (base) {
        const p = base + j,
          q = base + ((j + 1) % slices);
        indices.push(p - slices, q - slices, p, q - slices, q, p);
      }
    }
  };
  for (let j = 0; j <= steps; j++) {
    const z = (2 * j) / steps - 1;
    const t = Math.max(0, (Math.abs(z) - 1 + fillet) / fillet);
    const scale = 1 - 0.53 * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
    section(z, scale);
  }
  for (const d of [-1, 1]) {
    const base = d === 1 ? slices * steps : 0;
    for (let j = 1; j < slices - 1; j++)
      indices.push(
        base,
        base + j + (d < 0 ? 1 : 0),
        base + j + (d > 0 ? 1 : 0),
      );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  k.add(mat, geo, origin);
  const [x, y, z] = origin;
  if (id === "supra") {
    // Broad reinforcing webs connect the six runners to the surge tank.
    for (let j = 0; j < 6; j++) {
      const a = z + (j - 2.5) * 73;
      k.pipe(
        m.cast,
        3.1,
        [
          [x - 15, y + 45, a],
          [x - 46, y + 32, a - 3],
          [x - 56, y + 11, a - 6],
          [x - 55, y - 22, a - 9],
          [x - 35, y - 38, a - 12],
        ],
        18,
      );
      k.box(m.cast, [x - 46, y - 27, a - 10], [22, 21, 14], 4);
      k.cyl(m.steel, [x - 52, y - 29, a - 10], 6, 14, X, 6);
    }
    for (const sign of [-1, 1]) {
      k.box(m.zinc, [x + sign * 20, y + 49.7, z - 26], [2, 3, 301], 0.7);
      k.cyl(m.brass, [x + sign * 28, y + 40, z + 72], 6, 14, undefined, 6);
    }
    return;
  }
  const s = Math.sign(x),
    h = length / 2;
  const point = (a, b, c) => [x + s * a, y + b, z + c];
  const shell = id === "p1" ? m.carbon : mat;
  // Molded ribs fan out from the top cover onto the fastener rail.
  const count = id === "porsche" ? 3 : id === "p1" ? 4 : 6;
  for (let j = 0; j < count; j++) {
    const c = ((j - (count - 1) / 2) * (length - 94)) / (count - 1);
    for (const d of [-1, 1]) {
      if (id === "porsche") {
        k.box(m.polymer, point(57 * d, 30, c), [11, 44, 5], 2, [
          0,
          0,
          -0.27 * s * d,
        ]);
        k.box(m.iron, point(65 * d, 14, c), [15, 4, 10], 1);
      } else if (id === "centenario") {
        k.plate(
          shell,
          [
            [-5, 0],
            [8, 0],
            [5, 28],
            [-1, 36],
            [-5, 29],
          ],
          point(68 * d, 1, c),
          9,
          1.6,
          [0, 0, 0.23 * s * d],
        );
        k.box(m.alloy, point(67 * d, 15, c), [4, 33, 3], 1, [
          0,
          0,
          0.24 * s * d,
        ]);
      } else if (id === "laferrari") {
        k.pipe(
          m.red,
          3.6,
          [
            point(35 * d, 46, c),
            point(55 * d, 38, c),
            point(71 * d, 23, c),
            point(75 * d, 4, c),
          ],
          15,
        );
      } else {
        k.box(m.polymer, point(64 * d, 23, c), [19, 36, 15], 5, [
          0,
          0,
          0.23 * s * d,
        ]);
        k.cyl(m.steel, point(61 * d, 42, c), 4, 4, undefined, 8);
      }
    }
  }
  if (id === "porsche") return;
  // Balance connections, hose ends and capillary clips on the intake cover.
  const front = h - 34;
  for (const d of [-1, 1]) {
    const pt = point(50, 38, d * front);
    k.cyl(shell, pt, 12, 23);
    k.cyl(m.iron, point(50, 49, d * front), 9, 6, undefined, 12);
    k.cyl(m.brass, point(50, 53, d * front), 7.5, 5, undefined, 6);
  }
  const vent = k.pipe(
    m.rubber,
    4.3,
    [
      point(50, 54, front),
      point(57, 65, front - 11),
      point(67, 57, front - 50),
      point(70, 49, -15),
      point(67, 55, -front + 39),
      point(52, 65, -front + 13),
      point(50, 54, -front),
    ],
    58,
    14,
  );
  for (const t of [0.019, 0.049, 0.94, 0.98]) k.band(m.steel, vent, t, 5.8, 3);
  for (const t of [0.26, 0.7]) {
    const p = vent.getPointAt(t);
    k.box(m.polymer, [p.x, p.y - 12, p.z], [10, 32, 9], 2);
    k.band(m.iron, vent, t, 7, 9);
  }
}

// Flexible lead with a bound branch, strain relief and a tape index.
// The ferrules are normal to the actual curve even on inclined banks.
export function lead(k, m, line, radius, tag) {
  const path = k.pipe(m.rubber, radius, line, 25, 12);
  for (let j = 0; j < 6; j++)
    k.band(m.polymer, path, 0.028 + 0.031 * j, radius * 1.23, 1.8, 12);
  for (const t of [0.23, 0.83, 0.9])
    k.band(m.black, path, t, radius * 1.16, 5, 14);
  k.band(tag, path, 0.71, radius * 1.06, 3, 14);
  k.band(tag, path, 0.75, radius * 1.06, 1.4, 14);
}
