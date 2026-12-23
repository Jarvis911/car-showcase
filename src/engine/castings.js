import * as T from "three";
import { kit, up, Z, tau } from "./parts.js";

export function component(parent, name, offset) {
  const node = new T.Group();
  node.name = name;
  parent.add(node);
  if (offset) node.userData.travel = offset;
  return node;
}

// A separate pressed gasket with through bores, oil galleries, dowel
// holes and fire rings. The local Y axis is the bore centreline.
export function gasket(parent, m, centres, bore, deck, length, rotation, bank) {
  const group = component(parent, "Head gasket " + bank, [0, 115, 0]);
  group.rotation.z = rotation;
  const k = kit(group, m),
    s = new T.Shape(),
    l = length / 2;
  const w = bore * 0.5 + 34;
  s.moveTo(-w, -l + 8);
  s.lineTo(8 - w, -l);
  s.lineTo(w - 8, -l);
  s.lineTo(w, 8 - l);
  s.lineTo(w, l - 8);
  s.lineTo(w - 8, l);
  s.lineTo(8 - w, l);
  s.lineTo(-w, l - 8);
  s.closePath();
  const hole = (x, z, r) => {
    const h = new T.Path();
    h.absarc(x, -z, r, 0, tau, true);
    s.holes.push(h);
  };
  for (const z of centres) {
    hole(0, z, bore / 2 + 0.3);
    for (const side of [-1, 1]) {
      for (const off of [-29, 29]) {
        hole(side * (w - 12), z + off, 5);
        k.ring(
          m.bronze,
          [side * (w - 12), deck + 1.3, z + off],
          5.9,
          0.6,
          up,
          16,
        );
      }
      for (const off of [-11, 0, 11]) hole(side * (w - 19), z + off, 3.6);
    }
    for (const side of [-1, 1]) {
      k.ring(m.chrome, [0, deck + side * 1.19, z], bore / 2 + 1.3, 1.1, up, 56);
      k.ring(m.iron, [0, deck + side * 1.15, z], bore / 2 + 4, 0.52, up, 56);
    }
  }
  k.add(
    m.steel,
    new T.ExtrudeGeometry(s, {
      depth: 2.4,
      bevelEnabled: false,
      curveSegments: 14,
    }),
    [0, deck - 1.2, 0],
    [-Math.PI / 2, 0, 0],
  );
  k.finish();
  return group;
}

export function castDetails(k, m, spec) {
  const { inline, lambo, ferrari, p1, half } = spec;
  for (const s of [-1, 1]) {
    // External web profiles, gallery plugs and machined engine-mount pads.
    for (let j = 0; j < spec.n; j++) {
      const z = half - (j + 0.5) * spec.gap,
        dy = p1 ? 16 : inline ? 37 : 26;
      for (const d of [-1, 1]) {
        k.strut(m.cast, [s * 120, dy, z], [s * 117, -65, z + 42 * d], 4.1, 9);
        k.box(m.alloy, [s * 121, dy - 6, z + 34 * d], [4, 62, 6], 1.5);
      }
      k.cyl(m.cast, [s * 119, dy, z], 16, 19, [0, 0, Math.PI / 2], 24);
      k.cyl(m.iron, [s * 129, dy, z], 13, 4, [0, 0, Math.PI / 2], 24);
      k.cyl(
        inline ? m.brass : m.steel,
        [s * 132, dy, z],
        11,
        4,
        [0, 0, Math.PI / 2],
        12,
      );
      k.bolt([s * 134, dy, z], [s, 0, 0], 5);
      if (ferrari || lambo) k.box(m.cast, [s * 118, -41, z], [9, 8, 60], 3);
    }
    const z = half * 0.44;
    k.box(m.alloy, [s * 135, -16, z], [43, 73, 94], 12);
    for (let i = -2; i <= 2; i++)
      k.box(m.cast, [s * 149, -11, z + i * 16], [21, 54, 5], 2);
    for (const v of [-1, 1]) k.bolt([s * 157, -37, z + 33 * v], [s, 0, 0], 6);
  }
  const n = inline ? 7 : p1 ? 4 : lambo ? 8 : 6;
  for (let j = 0; j < n; j++) {
    const z = ((j - (n - 1) / 2) * spec.length) / (n + 1);
    k.box(m.cast, [0, -131, z], [146, 7, 5], 2);
  }
}

// Fluid unions and braided return lines at the end of each head.
export function gallery(k, m, spec, side) {
  const s = side || 1,
    h = spec.half;
  for (const d of [-1, 1]) {
    const z = d * (h + 23);
    k.cyl(m.zinc, [s * 53, 244, z], 13, 24, Z, 18);
    k.cyl(m.brass, [s * 53, 244, z + 14 * d], 11, 9, Z, 6);
    const tube = k.pipe(
      m.iron,
      6,
      [
        [s * 53, 244, z + 16 * d],
        [s * 53, 244, z + 34 * d],
        [s * 86, 229, z + 44 * d],
        [s * 112, 190, z + 11 * d],
        [s * 109, 180, z - 45 * d],
        [s * 74, 162, z - 58 * d],
      ],
      26,
      10,
    );
    for (const t of [0.04, 0.12, 0.81, 0.92])
      k.band(m.steel, tube, t, 8, 6, 12);
    for (let i = 1; i <= 23; i++)
      k.band(m.polymer, tube, 0.15 + i * 0.026, 6.6, 2, 10);
    k.cyl(m.cast, [s * 78, 162, z - 58 * d], 12, 18, [0, 0, Math.PI / 2]);
  }
  for (const pin of spec.pins) {
    const z = pin.z;
    k.box(m.cast, [s * 88, 260, z], [11, 51, 41], 4);
    k.box(m.iron, [s * 94, 260, z], [3, 39, 33], 1);
    for (const off of [-1, 1])
      k.bolt([s * 96, 260 + 14 * off, z], [s, 0, 0], 4);
  }
}

// Through bores leave the honing and the liner lips visible with heads off.
export function cylinderDeck(k, m, spec, side) {
  const shape = new T.Shape(),
    h = spec.half + 6,
    r = spec.bore / 2;
  const centers = spec.cylinders.filter((c) => c.bank === side).map((c) => c.z);
  shape.moveTo(-74, -h);
  shape.lineTo(74, -h);
  shape.lineTo(74, h);
  shape.lineTo(-74, h);
  shape.closePath();
  for (const z of centers) {
    const path = new T.Path();
    path.absarc(0, -z, r + 2, 0, tau, true);
    shape.holes.push(path);
    const wall = new T.CylinderGeometry(r, r, 141, 52, 1, true);
    const ix = wall.index.array;
    for (let i = 0; i < ix.length; i += 3)
      [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    for (let i = 0; i < wall.attributes.normal.array.length; i++)
      wall.attributes.normal.array[i] *= -1;
    k.add(m.steel, wall, [0, 145, z]);
    k.add(
      m.zinc,
      new T.RingGeometry(r, r + 3.8, 54),
      [0, 215.7, z],
      [-Math.PI / 2, 0, 0],
    );
    for (const s of [-1, 1]) {
      k.cyl(m.void, [s * 65, 215.8, z], 4.8, 1.2, undefined, 16);
      k.ring(m.steel, [s * 65, 216, z], 5.1, 0.72, up, 16);
    }
  }
  k.add(
    spec.inline ? m.iron : m.cast,
    new T.ExtrudeGeometry(shape, {
      depth: 166,
      bevelEnabled: false,
      curveSegments: 24,
    }),
    [0, 49.5, 0],
    [-Math.PI / 2, 0, 0],
  );
}
