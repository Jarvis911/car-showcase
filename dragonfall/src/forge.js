import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const V = (...a) => new T.Vector3(...a),
  tau = Math.PI * 2,
  clamp = T.MathUtils.clamp,
  lerp = T.MathUtils.lerp;
export const asset = (n) => window.pack?.[n] || "./" + n;
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent?.add(g);
  g.position.set(x, y, z);
  return g;
}
export function mesh(g, geo, m, p = [0, 0, 0], rot = [0, 0, 0]) {
  const o = new T.Mesh(geo, m);
  o.position.set(...p);
  o.rotation.set(...rot);
  g.add(o);
  return o;
}
export function batch(g) {
  const map = new Map();
  for (const o of [...g.children]) {
    if (!o.isMesh) continue;
    o.updateMatrix();
    const a = o.geometry.clone();
    if (!a.index)
      a.setIndex(
        Array.from({ length: a.attributes.position.count }, (_, i) => i),
      );
    a.applyMatrix4(o.matrix);
    if (!map.has(o.material)) map.set(o.material, []);
    map.get(o.material).push(a);
    g.remove(o);
  }
  for (const [m, arr] of map) mesh(g, mergeGeometries(arr), m);
}
export const mat = (color, metalness = 0.16, roughness = 0.52, params = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...params });
export const lit = (color) => new T.MeshBasicMaterial({ color });
export function oval(g, m, p, s, r, detail = 12) {
  const o = mesh(
    g,
    new T.SphereGeometry(1, detail, Math.max(5, detail / 2)),
    m,
    p,
    r,
  );
  o.scale.set(...s);
  return o;
}
export function box(g, m, p, s, r) {
  return mesh(g, new T.BoxGeometry(...s), m, p, r);
}
export function surface(u, v, point) {
  const pts = [],
    uv = [],
    faces = [];
  for (let i = 0; i <= u; i++)
    for (let j = 0; j <= v; j++) {
      const a = i / u,
        b = j / v;
      pts.push(...point(a, b, i, j));
      uv.push(a, b);
      const k = i * (v + 1) + j;
      if (i < u && j < v)
        faces.push(k, k + v + 1, k + 1, k + 1, k + v + 1, k + v + 2);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}
// Parallel-transport frames keep curved horns and tapered limbs continuous.
export function sweep(g, m, points, n = 10, t = points.length * 2, relief = 0) {
  const path = new T.CatmullRomCurve3(
    points.map((p) => V(...p.slice(0, 3))),
    false,
    "catmullrom",
    0.45,
  );
  const radii = new T.CatmullRomCurve3(
    points.map((p) => V(p[3], p[4] ?? p[3], 0)),
    false,
    "catmullrom",
    0.32,
  );
  const start = path.getTangent(0);
  let x = Math.abs(start.x) > 0.94 ? V(0, 1, 0) : V(1, 0, 0),
    y,
    p,
    r;
  const geo = surface(t, n, (a, b, i, j) => {
    if (!j) {
      const tangent = path.getTangent(a);
      p = path.getPoint(a);
      r = radii.getPoint(a);
      y = tangent.clone().cross(x).normalize();
      x = y.clone().cross(tangent).normalize();
    }
    const k = tau * b;
    const d =
      (1 + relief * (0.6 * Math.sin(12 * k) + Math.sin(15 * tau * a))) *
      (i === 0 || i === t ? 0.04 : 1);
    // clockwise around the axis for outward normals
    return p
      .clone()
      .addScaledVector(x, d * r.x * Math.cos(k))
      .addScaledVector(y, -d * r.y * Math.sin(k))
      .toArray();
  });
  const norm = geo.attributes.normal;
  for (let i = 0; i <= t; i++) {
    const k = i * (n + 1),
      avg = V()
        .fromBufferAttribute(norm, k)
        .add(V().fromBufferAttribute(norm, k + n))
        .normalize();
    norm.setXYZ(k, ...avg.toArray());
    norm.setXYZ(k + n, ...avg.toArray());
  }
  return mesh(g, geo, m);
}
export function radial() {
  const el = document.createElement("canvas");
  el.width = el.height = 128;
  const c = el.getContext("2d"),
    a = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [s, o] of [
    [0, 1],
    [0.22, 0.68],
    [0.55, 0.18],
    [1, 0],
  ])
    a.addColorStop(s, "rgba(255,255,255," + o + ")");
  c.fillStyle = a;
  c.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(el);
}
