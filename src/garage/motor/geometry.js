// Local millimetres, +Y up, +Z toward the accessory drive.
import * as T from "three";
import { kit, tau, Z, up } from "../../engine/parts.js";
export { kit, tau, X, Z, up } from "../../engine/parts.js";
export const sides = [-1, 1],
  front = [0, 0, 1],
  back = [0, 0, -1];
export const radians = Math.PI / 180;
export function pivot(p, name, x = 0, y = 0, z = 0, angle = 0) {
  const g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  g.rotation.z = angle;
  g.name = name;
  return g;
}
export function build(p, name, m, draw, ...args) {
  const g = pivot(p, name, ...args),
    k = kit(g, m);
  draw(k);
  k.finish();
  return g;
}
export function annulus(k, m, p, profile, n = 48, orientation = Z) {
  k.add(
    m,
    new T.LatheGeometry(
      [...profile, profile[0]].map((v) => new T.Vector2(...v)),
      n,
    ),
    p,
    orientation,
  );
}
export function radial(n, fn) {
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n;
    fn(Math.cos(a), Math.sin(a), a, i);
  }
}
export function nipple(k, m, p, r, dir = up) {
  const vec = new T.Vector3(...dir).normalize(),
    rot = new T.Quaternion().setFromUnitVectors(new T.Vector3(...up), vec);
  for (const [h, w, d, mat, n] of [
    [1, 1.24, 3, m.steel, 18],
    [6, 1.1, 7, m.brass, 6],
    [11, 0.79, 5, m.chrome, 18],
    [14, 0.88, 3, m.iron, 12],
  ]) {
    k.cyl(
      mat,
      p.map((c, i) => c + dir[i] * h),
      r * w,
      d,
      rot,
      n,
    );
  }
}
export function hose(
  k,
  m,
  mat,
  r,
  points,
  { ribs = 0, clamps = [0.06, 0.94], bands = [] } = {},
) {
  const path = k.pipe(
    mat,
    r,
    points,
    Math.max(22, points.length * 4),
    r > 18 ? 20 : 9,
  );
  for (let j = 1; j <= ribs; j++)
    k.band(
      m.polymer,
      path,
      j / (ribs + 1),
      r * 1.082,
      Math.min(4, r * 0.58),
      12,
    );
  for (const t of bands) k.band(m.rubber, path, t, r * 1.09, 9, 16);
  for (const t of clamps) {
    k.band(m.steel, path, t, r + 1.75, Math.min(10, r), r > 18 ? 24 : 12);
    if (r > 14) {
      const c = path.getPointAt(t),
        d = path.getTangentAt(t);
      c.addScaledVector(
        Math.abs(d.y) > 0.87 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0),
        r + 1,
      );
      k.box(m.alloy, c.toArray(), [13, 7, 8], 2);
      k.cyl(m.chrome, c.toArray(), 3, 19, [0, 0, Math.PI / 2], 8);
    }
  }
  return path;
}
export function plug(k, m, x, y, z, s) {
  k.box(m.black, [x, y, z], [22, 18, 21], 4);
  k.box(m.polymer, [x + s * 11, y, z], [16, 16, 17], 2);
  k.box(m.red, [x + s * 6, y + 9, z], [9, 3, 12], 1);
  for (const d of sides) k.box(m.iron, [x, y, z + 10 * d], [14, 9, 3]);
  for (let j = -1; j <= 1; j++) {
    k.cyl(m.rubber, [x + s * 21, y, z + j * 5], 2.6, 7, [0, 0, Math.PI / 2], 8);
    k.pipe(
      [m.teal, m.rubber, m.wire][j + 1],
      1.38,
      [
        [x + s * 23, y, z + j * 5],
        [x + s * 32, y + 2, z + j * 5],
        [x + s * 41, y - 1, z + j * 4 - 6],
        [x + s * 47, y - 6, z - 17 + j * 2],
      ],
      8,
      6,
    );
  }
}
