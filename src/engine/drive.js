import * as T from "three";
import { kit, tau, Z, front } from "./parts.js";

const wheels = [
  [0, 0, 79],
  [183, 45, 57],
  [69, 149, 31],
  [-108, 142, 36],
  [-205, -5, 46],
];
// Exact common tangents and circular contact arcs keep both belt edges seated.
function belt(k, m) {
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
  k.add(
    m.alloy,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(
        line.map((p) => new T.Vector3(p.x, p.y, -355.5)),
        true,
      ),
      420,
      0.52,
      5,
      true,
    ),
    [0, 0, 0],
  );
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
  k.pipe(m.wire, 6, [
    [x, y + 91, -198],
    [-142, 236, -212],
    [-201, 203, -233],
    [-214, 141, -219],
  ]);
}

export function accessoryDrive(cover, k, m) {
  const drives = [];
  belt(k, m);
  for (const [i, [x, y, r]] of wheels.entries()) {
    if (i === 3) alternator(k, m, x, y);
    else {
      k.cyl(m.cast, [x, y, -287], r + 9, 61, Z, 44);
      k.cyl(m.alloy, [x, y, -319], r - 3, 13, Z, 40);
      for (let j = 0; j < 10; j++) {
        const a = (tau * j) / 10;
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
    g.position.set(x, y, -342);
    const w = kit(g, m);
    w.cyl(m.iron, [0, 0, 0], r, 32, Z, 64);
    for (let j = -3; j <= 3; j++)
      w.ring(m.black, [0, 0, 4 * j], r, 1.4, front, 48);
    w.cyl(m.steel, [0, 0, -16], r, 3, Z, 64);
    w.cyl(i === 0 ? m.iron : m.alloy, [0, 0, -18], r - 4, 5, Z, 56);
    w.ring(m.black, [0, 0, -21], r - 6, 2, front, 48);
    w.ring(m.steel, [0, 0, -21], r * 0.46, 1.4, front, 44);
    if (i !== 2) {
      const n = i === 0 ? 9 : 6;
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
        if (i === 0) w.bolt([c * 29, s * 29, -21], front, 4);
      }
    }
    w.cyl(m.black, [0, 0, -22], r * 0.32, 8, Z, 32);
    w.cyl(m.steel, [0, 0, -26], r * 0.26, 5, Z, 32);
    w.bolt([0, 0, -28], front, i === 0 ? 14 : 8, m.zinc);
    w.finish();
    drives.push({ g, r });
  }
  return (angle) => {
    for (const { g, r } of drives) g.rotation.z = (angle * wheels[0][2]) / r;
  };
}
