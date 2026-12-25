import * as T from "three";
import { kit, tau, Z, front } from "./parts.js";

// Pulley centres and effective belt radii, in the local plane of the
// front cover. These are packaging studies, not belt service diagrams.
export const routes = {
  porsche: [
    [0, 0, 79],
    [183, 45, 57],
    [69, 149, 31],
    [-108, 142, 36],
    [-205, -5, 46],
  ],
  supra: [
    [0, 0, 84],
    [176, -9, 50],
    [153, 143, 39],
    [0, 221, 64],
    [-145, 147, 43],
    [-178, 22, 38],
  ],
  p1: [
    [0, 0, 67],
    [132, 26, 47],
    [68, 155, 32],
    [-129, 96, 51],
  ],
  centenario: [
    [0, 0, 76],
    [202, 5, 53],
    [189, 143, 38],
    [8, 202, 42],
    [-140, 163, 38],
    [-212, 41, 54],
  ],
  laferrari: [
    [0, 0, 68],
    [153, 32, 44],
    [100, 173, 55],
    [-72, 197, 35],
    [-185, 59, 48],
  ],
};
const specs = {
  porsche: [3, 9, 6, 10],
  supra: [2, 6, 5, 12],
  p1: [-1, 7, 7, 8],
  centenario: [4, 10, 8, 14],
  laferrari: [-1, 8, 6, 16],
};
// Exact common tangents and circular contact arcs keep both belt edges seated.
function belt(k, m, wheels, cover) {
  const angles = wheels.map(([x, y, r], i) => {
    const [u, v, t] = wheels[(i + 1) % wheels.length];
    return (
      Math.atan2(v - y, u - x) - Math.acos((r - t) / Math.hypot(u - x, v - y))
    );
  });
  const outline = (dr) => {
    const points = [];
    wheels.forEach(([x, y, r], i) => {
      const start = angles.at(i - 1),
        sweep = (angles[i] - start + tau) % tau;
      if (sweep >= Math.PI)
        throw Error("Non-convex pulley wrap " + i + " " + sweep);
      const steps = Math.ceil(24 * sweep);
      for (let j = 0; j <= steps; j++) {
        const a = start + (sweep * j) / steps;
        points.push(
          new T.Vector2(x + (r + dr) * Math.cos(a), y + (r + dr) * Math.sin(a)),
        );
      }
    });
    return points;
  };
  const shape = new T.Shape(outline(6));
  shape.holes.push(new T.Path(outline(0).reverse()));
  k.add(
    m.rubber,
    new T.ExtrudeGeometry(shape, {
      depth: 26,
      bevelSize: 0.55,
      bevelThickness: 0.6,
      bevelSegments: 1,
    }),
    [0, 0, -355],
  );
  const line = outline(5);
  // Arc-length sampling keeps the paint indices attached around the bends.
  // Piecewise linear tangents avoid spline overshoot along straight spans.
  const path = new T.CurvePath();
  for (let i = 0; i < line.length; i++) {
    const a = line[i],
      b = line[(i + 1) % line.length];
    path.add(new T.LineCurve(a, b));
  }
  const cord = new T.CurvePath();
  for (const seg of path.curves)
    cord.add(
      new T.LineCurve3(
        new T.Vector3(seg.v1.x, seg.v1.y, -355.5),
        new T.Vector3(seg.v2.x, seg.v2.y, -355.5),
      ),
    );
  k.add(m.alloy, new T.TubeGeometry(cord, 480, 0.49, 5, true), [0, 0, 0]);
  const L = path.getLength();
  const marks = Array.from({ length: 6 }, (_, i) => {
    const g = new T.Group();
    cover.add(g);
    const paint = kit(g, m);
    paint.box(
      i === 0 ? m.gold : m.alloy,
      [0, 0, 0],
      [i === 0 ? 8 : 2.8, 3.5, 0.28],
      0.1,
    );
    paint.box(m.iron, [0, -1, 13], [1.8, 1.1, 24]);
    paint.finish();
    return g;
  });
  return (angle) =>
    marks.forEach((g, i) => {
      const t = ((((angle * wheels[0][2]) / L + i / 6) % 1) + 1) % 1;
      const p = path.getPoint(t),
        d = path.getTangent(t);
      g.position.set(p.x + d.y * -1.8, p.y + d.x * 1.8, -355.83);
      g.rotation.z = Math.atan2(d.y, d.x);
    });
}

function alternator(k, m, x, y) {
  k.cyl(m.iron, [x, y, -245], 75, 122, Z, 48);
  for (let i = 0; i < 9; i++)
    k.ring(m.copper, [x, y, -226 - 5 * i], 76, 2.8, front, 44);
  for (const z of [-206, -218, -271, -292, -303]) {
    k.cyl(m.cast, [x, y, z], 82, 7, Z, 56);
    k.ring(m.zinc, [x, y, z], 81, 2, front, 48);
  }
  k.cyl(m.void, [x, y, -309], 73, 8, Z, 48);
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24,
      c = Math.cos(a),
      s = Math.sin(a);
    const p = (r, z) => [x + c * r, y + s * r, z];
    k.box(m.cast, p(79, -249), [7, 8, 96], 1, [0, 0, a]);
    k.strut(m.zinc, p(80, -303), p(39, -321), 4.4, 8);
    k.strut(m.copper, p(65, -311), p(48, -313), 5, 8);
    if (i % 6 === 0) {
      k.cyl(m.cast, p(81, -266), 10, 100, Z, 16);
      k.bolt(p(81, -316), front, 6);
    }
  }
  k.cyl(m.cast, [x, y, -319], 42, 13, Z, 36);
  k.cyl(m.steel, [x, y, -325], 32, 9, Z, 36);
  k.box(m.black, [x, y + 64, -198], [58, 45, 39], 5);
  k.cyl(m.brass, [x, y + 89, -198], 8, 18, undefined, 6);
  const side = Math.sign(x);
  const power = k.pipe(
    m.wire,
    5,
    [
      [x, y + 91, -198],
      [x + side * 24, y + 104, -209],
      [x + side * 72, y + 61, -226],
      [x + side * 85, y - 8, -200],
      [x + side * 63, y - 63, -177],
      [x * 0.62, y - 69, -184],
    ],
    36,
    12,
  );
  for (let i = 0; i < 30; i++)
    k.band(m.black, power, 0.23 + 0.019 * i, 6.3, 4.3, 10);
  for (const t of [0.14, 0.49, 0.86]) k.band(m.steel, power, t, 7.3, 6);
  k.box(m.rubber, [x * 0.62, y - 69, -184], [26, 24, 25], 5);
}
function pump(k, m, x, y, r, id) {
  const hybrid = id === "p1" || id === "laferrari";
  const tint = hybrid ? m.orange : m.gold;
  const side = Math.sign(x) || 1;
  const p = (d, h, z) => [x + side * d, y + h, z];
  k.cyl(m.cast, p(0, 0, -242), r + 13, 94, Z, 48);
  k.cyl(m.iron, p(0, 0, -237), r + 14, 5, Z, 48);
  for (let i = -3; i <= 3; i++)
    k.cyl(m.alloy, p(0, 0, -236 + i * 10), r + 16, 3, Z, 44);
  k.box(m.iron, p(0, r + 15, -243), [59, 24, 64], 4);
  for (const j of [-1, 1]) {
    const hose = k.pipe(
      hybrid ? tint : m.rubber,
      hybrid ? 5.5 : 7,
      [
        p(j * 15, r + 21, -245),
        p(j * 17, r + 42, -230),
        p(59 + j * 14, r + 32, -211),
        p(87 + j * 11, 21, -201),
        p(68 + j * 9, -45, -170),
        p(33 + j * 8, -61, -150),
      ],
      30,
      12,
    );
    for (const t of [0.03, 0.07, 0.51, 0.95]) k.band(m.iron, hose, t, 9, 6);
    k.box(m.polymer, p(33 + j * 8, -61, -150), [18, 21, 22], 3);
  }
}

export function accessoryDrive(cover, k, m, id = "porsche") {
  const wheels = routes[id],
    [alt, holes, spokes, ribs] = specs[id];
  const drives = [];
  const travel = belt(k, m, wheels, cover);
  for (const [i, [x, y, r]] of wheels.entries()) {
    if (i > 0) {
      const dx = Math.sign(x || 1);
      for (const j of [-1, 1]) {
        k.strut(
          m.cast,
          [x + dx * j * (r - 6), y, -253],
          [x * 0.42 + dx * j * 41, Math.max(y * 0.5, 16), -234],
          10,
          10,
        );
        k.strut(
          m.zinc,
          [x + dx * j * (r - 6), y + 8, -249],
          [x * 0.42 + dx * j * 41, Math.max(y * 0.5, 16) + 8, -230],
          4,
          8,
        );
      }
    }
    if (i === alt) alternator(k, m, x, y);
    else {
      if (i === (id === "p1" ? 3 : id === "laferrari" ? 4 : 1))
        pump(k, m, x, y, r, id);
      k.cyl(m.cast, [x, y, -287], r + 9, 61, Z, 44);
      k.cyl(m.alloy, [x, y, -319], r - 3, 13, Z, 40);
      for (let j = 0; j < ribs; j++) {
        const a = (tau * j) / ribs;
        k.box(
          m.zinc,
          [x + r * Math.cos(a), y + r * Math.sin(a), -288],
          [24, 5, 57],
          1.5,
          [0, 0, a],
        );
      }
    }
    const g = new T.Group();
    cover.add(g);
    g.name =
      i === 0
        ? "Crank pulley"
        : i === alt
          ? "Alternator pulley"
          : "Auxiliary pulley " + i;
    g.userData.travel = [0, 0, -98];
    g.userData.ratio = wheels[0][2] / r;
    g.position.set(x, y, -342);
    const w = kit(g, m);
    w.cyl(m.iron, [0, 0, 0], r, 32, Z, 64);
    for (let j = -3; j <= 3; j++)
      w.ring(m.black, [0, 0, 4 * j], r, 1.4, front, 48);
    w.cyl(m.steel, [0, 0, -16], r, 3, Z, 64);
    w.cyl(i === 0 ? m.iron : m.alloy, [0, 0, -18], r - 4, 5, Z, 56);
    w.ring(m.black, [0, 0, -21], r - 6, 2, front, 48);
    w.ring(m.steel, [0, 0, -21], r * 0.46, 1.4, front, 44);
    if (i !== 2 || alt === i) {
      const n = i === 0 ? holes : spokes;
      for (let j = 0; j < n; j++) {
        const a = (j * tau) / n,
          c = Math.cos(a),
          s = Math.sin(a);
        w.cyl(m.void, [c * r * 0.66, s * r * 0.66, -21], 0.124 * r, 2, Z, 18);
        w.ring(
          m.steel,
          [c * r * 0.66, s * r * 0.66, -21.5],
          0.127 * r,
          0.75,
          front,
          16,
        );
        if (i === 0) w.bolt([c * r * 0.38, s * r * 0.38, -21], front, 4);
      }
    }
    if (!i) {
      for (let j = 0; j < 36; j++) {
        const a = (tau * j) / 36;
        w.box(
          j === 0 ? m.gold : m.alloy,
          [Math.cos(a) * (r - 8), Math.sin(a) * (r - 8), -23],
          [j % 3 === 0 ? 7 : 3, 1.3, 1],
          0.2,
          [0, 0, a],
        );
      }
    }
    w.cyl(m.black, [0, 0, -22], r * 0.32, 8, Z, 32);
    w.cyl(m.steel, [0, 0, -26], r * 0.26, 5, Z, 32);
    w.bolt([0, 0, -28], front, i === 0 ? 14 : 8, m.zinc);
    w.finish();
    drives.push({ g, r });
  }
  return (angle) => {
    travel(angle);
    for (const { g, r } of drives) g.rotation.z = (angle * wheels[0][2]) / r;
  };
}
