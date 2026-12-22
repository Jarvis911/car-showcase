import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const v = (...a) => new T.Vector3(...a),
  pi = Math.PI,
  pair = [1, -1];
export function metal(color, metalness = 0.74, roughness = 0.27) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}
export const alloy = metal(0xa9adb2),
  chrome = metal(0xd9dde2, 0.94, 0.17),
  steel = metal(0x494c51),
  black = metal(0x131418, 0.34, 0.4),
  rubber = metal(0x18191c, 0.03, 0.73),
  gold = metal(0xd7a554, 0.8),
  copper = metal(0x9c694c),
  red = metal(0xc21a17, 0.32),
  orange = metal(0xff5c06, 0.06);
export function mount(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
export const group = (p, ...pos) => mount(p, new T.Group(), ...pos);
export const box = (p, m, x, y, z, w, h, d, r = 0) =>
  mount(
    p,
    new T.Mesh(
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      m,
    ),
    x,
    y,
    z,
  );
export function cyl(p, m, x, y, z, r, h, axis = "y", n = 24) {
  const o = mount(
    p,
    new T.Mesh(new T.CylinderGeometry(r, r, h, n), m),
    x,
    y,
    z,
  );
  if (axis === "x") o.rotation.z = -pi / 2;
  if (axis === "z") o.rotation.x = pi / 2;
  return o;
}
export function ring(p, m, x, y, z, r, wire, axis = "z") {
  const o = mount(
    p,
    new T.Mesh(
      new T.TorusGeometry(r, wire, r < 0.01 ? 5 : 7, r < 0.01 ? 12 : 44),
      m,
    ),
    x,
    y,
    z,
  );
  if (axis === "x") o.rotation.y = pi / 2;
  if (axis === "y") o.rotation.x = pi / 2;
  return o;
}
export function pipe(p, m, r, ...points) {
  const path = new T.CatmullRomCurve3(points.map((a) => v(...a)));
  return mount(
    p,
    new T.Mesh(
      new T.TubeGeometry(path, Math.max(points.length * 2, 16), r, 9, false),
      m,
    ),
  );
}
export function bolt(p, x, y, z, axis = "y", s = 0.006) {
  cyl(p, steel, x, y, z, s * 1.34, s * 0.6, axis, 14);
  cyl(p, chrome, x, y, z, s, s * 1.5, axis, 6);
}
export function inscription(p, text, x, y, z, w, d, color = "#f8f9fa") {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.font = "italic 900 114px Arial";
  ctx.fillText(text, 512, 103, 1008);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const obj = mount(
    p,
    new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    ),
    x,
    y,
    z,
  );
  obj.rotation.set(-pi / 2, 0, pi / 2);
  return obj;
}
// Combine fasteners and castings once, preserving independent moving groups.
export function batch(p) {
  const bins = new Map();
  for (const o of [...p.children]) {
    if (!o.isMesh || o.material.transparent || o.children.length) continue;
    const m = o.material;
    if (!bins.has(m)) bins.set(m, []);
    o.updateMatrix();
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    bins.get(m).push(g.applyMatrix4(o.matrix));
    p.remove(o);
  }
  for (const [m, gs] of bins) p.add(new T.Mesh(mergeGeometries(gs), m));
}
