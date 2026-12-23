import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { kit, finishes, Z, tau } from "./parts.js";

// A closed path of external tangents and arcs. Coordinates are local to a
// bank, with the crank at (0,0). Parameterize by distance for uniform speed.
function track(height, r) {
  const wheels = [
    [0, 0, r],
    [24, height, 2 * r],
    [-24, height, 2 * r],
  ];
  const angles = wheels.map(([x, y, r], i) => {
    const [u, v, q] = wheels[(i + 1) % 3];
    return (
      Math.atan2(v - y, u - x) - Math.acos((r - q) / Math.hypot(u - x, v - y))
    );
  });
  let length = 0;
  const spans = [],
    starts = [];
  for (const [i, [x, y, r]] of wheels.entries()) {
    const a = angles.at(i - 1),
      b = angles[i],
      arc = (b - a + tau) % tau;
    starts.push({ a, d: length });
    spans.push({ start: length, end: (length += r * arc), x, y, r, a });
    const [u, v, q] = wheels[(i + 1) % 3];
    const line = Math.sqrt((u - x) ** 2 + (v - y) ** 2 - (r - q) ** 2);
    spans.push({
      start: length,
      end: (length += line),
      x: x + r * Math.cos(b),
      y: y + r * Math.sin(b),
      r: 0,
      a: b,
    });
  }
  function point(s, out) {
    const d = ((s % length) + length) % length;
    const p = spans.find((t) => d < t.end) || spans[0],
      t = d - p.start;
    const a = p.a + (p.r ? t / p.r : 0);
    return p.r
      ? out.set(p.x + p.r * Math.cos(a), p.y + p.r * Math.sin(a))
      : out.set(p.x - t * Math.sin(a), p.y + t * Math.cos(a));
  }
  return { wheels, spans, length, starts, point };
}

// Choose the integer link count and solve for pitch with a 2:1 cam ratio.
export function route(height) {
  const teeth = 12;
  const count =
    Math.round(track(height, 10).length / ((10 * tau) / teeth) / 2) * 2;
  let r = 10;
  for (let i = 0; i < 14; i++)
    r = (track(height, r).length * teeth) / (tau * count);
  const path = track(height, r);
  return { ...path, count, pitch: path.length / count, teeth, r };
}

// The moving links are instanced. Pack colors into the vertices so each
// sprocket, guide and run of links can render in a single draw call.
function piece(m, draw) {
  const g = new T.Group(),
    k = kit(g, m);
  draw(k);
  k.finish();
  return mergeGeometries(
    g.children.map(({ geometry, material }) => {
      const n = geometry.attributes.position.count,
        colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) material.color.toArray(colors, i * 3);
      geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
      return geometry;
    }),
  );
}
function driveBank(
  root,
  m,
  surface,
  { height, rotation, z, face, shaft, belt },
) {
  const rig = new T.Group();
  root.add(rig);
  rig.rotation.z = rotation;
  rig.position.z = z;
  rig.name = belt ? "Timing belt" : "Timing chain";
  const { wheels, spans, starts, point, count, pitch, teeth, r } =
    route(height);
  const w = belt ? 15 : 7;
  const gears = wheels.map(([x, y, radius], i) => {
    const n = i ? 2 * teeth : teeth;
    const gear = new T.Mesh(
      piece(m, (k) => {
        const axis = [0, 0, face],
          edge = w / 2;
        const D = Math.abs(z - shaft);
        k.cyl(m.alloy, [0, 0, (-face * D) / 2], i ? 7.5 : 8, D, Z, 24);
        k.cyl(m.steel, [0, 0, 0], radius - 1.55, w - 1, Z, 48);
        for (let j = 0; j < n; j++) {
          const a = (j * tau) / n,
            c = Math.cos(a),
            s = Math.sin(a);
          k.box(
            m.zinc,
            [(radius - 1) * c, (radius - 1) * s, 0],
            [2.8, pitch * 0.43, w - 1.4],
            0,
            [0, 0, a],
          );
          if (i && j % 4 === 0) {
            k.cyl(
              m.iron,
              [c * 12.7, s * 12.7, face * (edge - 0.6)],
              3.9,
              1.2,
              Z,
              14,
            );
            k.cyl(m.void, [c * 12.7, s * 12.7, face * edge], 3.2, 0.4, Z, 14);
          }
        }
        k.ring(
          m.chrome,
          [0, 0, face * (edge - 0.4)],
          radius - 2.5,
          0.55,
          [0, 0, 1],
        );
        k.cyl(m.bronze, [0, 0, face * edge], i ? 8 : 6, 2, Z, 24);
        k.bolt([0, 0, face * (edge + 1)], axis, i ? 5.4 : 4.6);
        k.box(m.gold, [radius - 3, 0, face * edge], [4, 1.7, 1], 0.3);
      }),
      surface,
    );
    gear.position.set(x, y, 0);
    gear.name = i ? "Cam sprocket" : "Crank sprocket";
    rig.add(gear);
    return { gear, initial: starts[i].a + (pitch / 2 - starts[i].d) / radius };
  });
  const links = new T.InstancedMesh(
    piece(m, (k) => {
      if (belt) {
        k.box(m.rubber, [0, 1.36, 0], [pitch * 1.04, 2.6, w]);
        k.box(m.black, [0, -0.65, 0], [pitch * 0.47, 1.95, w - 0.5], 0.3);
        for (const s of [-1, 1])
          k.box(m.alloy, [0, 1.22, s * w * 0.5], [pitch, 0.52, 0.16]);
      } else {
        k.cyl(m.steel, [0, 0, 0], 1.52, w, Z, 10);
        for (const s of [-1, 1]) {
          k.box(m.alloy, [pitch / 2, 0, s * 3.72], [pitch, 3.35, 0.94]);
          k.cyl(m.zinc, [0, 0, s * 3.84], 2.38, 1.02, Z, 12);
          k.cyl(m.iron, [0, 0, s * 4.42], 1.37, 0.31, Z, 10);
          k.cyl(m.chrome, [0, 0, s * 4.68], 0.91, 0.32, Z, 10);
        }
      }
    }),
    surface,
    count,
  );
  links.frustumCulled = false;
  links.instanceMatrix.setUsage(T.DynamicDrawUsage);
  links.name = belt ? "Belt teeth" : "Roller links";
  rig.add(links);
  const guide = new T.Mesh(
    piece(m, (k) => {
      for (const [i, span] of [spans[1], spans[5]].entries()) {
        const { x, y, a, start, end } = span,
          c = Math.cos(a),
          s = Math.sin(a),
          L = end - start;
        const p = (d, t, h = 0) => [
          x + c * d - s * t * L,
          y + s * d + c * t * L,
          h,
        ];
        const axis = [0, 0, face];
        if (!belt) {
          k.box(m.black, p(8, 0.5), [9, L * 0.61, 11], 2, [0, 0, a]);
          k.box(m.bronze, p(3.5, 0.5), [1.5, L * 0.59, 9], 0.6, [0, 0, a]);
          for (const t of [0.23, 0.77]) {
            k.cyl(m.steel, p(10, t), 6, 15, Z, 16);
            k.bolt(p(10, t, 7 * face), axis, 3.6);
          }
          for (let j = 0; j < 9; j++)
            k.box(m.alloy, p(10, 0.29 + j * 0.052), [5, 2, 13], 0, [
              0,
              0,
              a + 0.42,
            ]);
        }
        const t = i ? 0.61 : 0.44;
        k.cyl(m.cast, p(26, t), 12, 26, Z, 24);
        k.cyl(m.iron, p(26, t, 14 * face), 10, 4, Z);
        k.bolt(p(26, t, 16 * face), axis, 6);
        k.box(m.zinc, p(21, t, -12 * face), [38, 18, 6], 2, [0, 0, a]);
        if (belt) k.ring(m.black, p(26, t), 17, 6, [0, 0, 1]);
        else k.strut(m.chrome, p(13, t), p(26, t), 5);
      }
    }),
    surface,
  );
  rig.add(guide);
  const one = new T.Vector2(),
    two = new T.Vector2(),
    mat = new T.Matrix4();
  let last;
  return (angle) => {
    if (last === angle) return;
    last = angle;
    gears.forEach(
      ({ gear, initial }, i) =>
        (gear.rotation.z = initial + angle / (i ? 2 : 1)),
    );
    // The links repeat every pitch. Wrapping displacement keeps the instance
    // indices stable while still following the tangent speed of the gears.
    const offset = (angle * r) % pitch;
    point(offset, one);
    for (let i = 0; i < count; i++) {
      point(offset + (i + 1) * pitch, two);
      mat.makeRotationZ(Math.atan2(two.y - one.y, two.x - one.x));
      mat.setPosition(one.x, one.y, 0);
      links.setMatrixAt(i, mat);
      one.copy(two);
    }
    links.instanceMatrix.needsUpdate = true;
  };
}
export function camDrive(parent, spec) {
  const m = finishes(),
    root = new T.Group();
  parent.add(root);
  const surface = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.33,
    metalness: spec?.inline ? 0.39 : 0.71,
  });
  const banks = spec?.banks ?? [-1, 1];
  const drives = banks.map((s, i) =>
    driveBank(
      root,
      m,
      surface,
      spec
        ? {
            height: 307,
            rotation: -s * spec.tilt,
            z: spec.half + 44 + i * 13,
            face: 1,
            shaft: spec.half + 22,
            belt: spec.inline,
          }
        : {
            height: 362,
            rotation: (-s * Math.PI) / 2,
            z: -308 - i * 12,
            face: -1,
            shaft: s * 31 - 230,
            belt: false,
          },
    ),
  );
  return {
    root,
    seek(angle) {
      drives.forEach((move) => move(spec ? -angle : angle));
    },
  };
}
