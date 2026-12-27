import * as T from "three";
import {
  ground,
  wet,
  width,
  slope,
  center,
  smooth,
  mix,
  sat,
} from "./track.js";
import { courseFlag } from "./machine.js";

// Measurements in the shared rs.glb, in metres. The original nose points +Z.
export const hub = { radius: 0.352, side: 0.77, front: -1.241, rear: 1.213 };
// P78/P123 form the rolled, slash-cut tips, P79/P122 their liners.
export const exhaust = { side: 0.0545, y: 0.276, z: 2.257 };
const wheels = [
  [-1, hub.front, 265, 75],
  [-1, hub.rear, 272, 270],
  [1, hub.front, 279, 277],
  [1, hub.rear, 286, 284],
];

// Draw once per moving assembly, including during the shadow and river passes.
// Decode normalized attributes and bake the half-turn into the actual vertices
// so the paint, stripe and light guides also have stable local coordinates.
function pack(parts, pivot = new T.Vector3()) {
  let count = 0,
    indices = 0;
  for (const { geometry } of parts) {
    count += geometry.attributes.position.count;
    indices += geometry.index.count;
  }
  const data = new T.BufferGeometry();
  const position = new T.Float32BufferAttribute(count * 3, 3),
    normal = new T.Float32BufferAttribute(count * 3, 3),
    tint = new T.Float32BufferAttribute(count * 3, 3),
    uv = new T.Float32BufferAttribute(count * 2, 2),
    index = count > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  const v = new T.Vector3(),
    n = new T.Matrix3();
  let start = 0,
    k = 0;
  for (const mesh of parts) {
    const id = +mesh.name.slice(1),
      m = +mesh.material.name.slice(1);
    const face = mesh.geometry.index,
      a = mesh.geometry.attributes;
    n.getNormalMatrix(mesh.matrixWorld);
    const rim = m === 27 || m === 28 ? 0.945 : 1;
    for (let i = 0; i < a.position.count; i++) {
      const j = start + i;
      v.fromBufferAttribute(a.position, i).applyMatrix4(mesh.matrixWorld);
      position.setXYZ(
        j,
        -v.x - pivot.x,
        (v.y - pivot.y) * rim,
        (-v.z - pivot.z) * rim,
      );
      v.fromBufferAttribute(a.normal, i).applyNormalMatrix(n);
      normal.setXYZ(j, -v.x, v.y / rim, -v.z / rim);
      tint.setXYZ(j, a.color?.getX(i) ?? 1, m, id);
      if (a.uv) uv.setXY(j, a.uv.getX(i), a.uv.getY(i));
    }
    for (let i = 0; i < face.count; i++) index[k++] = start + face.getX(i);
    start += a.position.count;
  }
  data.setIndex(new T.BufferAttribute(index, 1));
  data.setAttribute("position", position);
  data.setAttribute("normal", normal);
  data.setAttribute("tint", tint);
  data.setAttribute("uv", uv);
  return data;
}

// The plate material uses a single face for the graphic and surround to
// avoid depth fighting between the lettering and its backing at race speed.
function nameplate(finish) {
  const geometry = new T.BoxGeometry(0.438, 0.116, 0.016);
  geometry.rotateX(-0.26).translate(0, 0.41, 2.261);
  const { count } = geometry.attributes.position;
  const tint = new T.Float32BufferAttribute(count * 3, 3);
  for (let i = 0; i < count; i++) tint.setXYZ(i, 1, 91, 301);
  geometry.setAttribute("tint", tint);
  return new T.Mesh(geometry, finish);
}

export function assembleRS(scene, light, model, { finish, glass, road }) {
  const root = new T.Group(),
    body = new T.Group();
  root.name = "Porsche 911 GT3 RS";
  root.add(body);
  const parts = new Map();
  model.updateMatrixWorld(true);
  model.traverse((mesh) => {
    if (mesh.isMesh) parts.set(+mesh.name.slice(1), mesh);
  });
  function take(id) {
    const mesh = parts.get(id);
    if (!mesh) throw Error("Missing RS part P" + id);
    parts.delete(id);
    return mesh;
  }
  const axles = wheels.map(([side, z, tyre, rim]) => {
    const base = new T.Vector3(hub.side * side, hub.radius, z);
    const carrier = new T.Group();
    carrier.position.copy(base);
    // The disc follows the wheel. The caliper and duct steer with the upright.
    const spin = new T.Mesh(
      pack([rim, rim + 1, tyre, tyre + 3].map(take), base),
      finish,
    );
    const fixed = new T.Mesh(
      pack([tyre + 1, tyre + 2, tyre + 4].map(take), base),
      finish,
    );
    // Internal parts still render through the glass / spokes and in the
    // river mirror, but do not need to be projected into either sun map.
    fixed.layers.set(1);
    carrier.add(spin, fixed);
    root.add(carrier);
    return { base, carrier, spin, fixed, floor: 0 };
  });
  const opaque = [],
    windows = [],
    cabin = [];
  for (const [id, mesh] of parts) {
    const m = +mesh.material.name.slice(1);
    const clear = [6, 43, 44, 45, 71, 75].includes(m) && id !== 205;
    if (clear) windows.push(mesh);
    else if ((id >= 124 && id <= 204) || (id >= 232 && id <= 255))
      cabin.push(mesh);
    else opaque.push(mesh);
  }
  const inside = new T.Mesh(pack(cabin), finish);
  inside.layers.set(1);
  body.add(
    new T.Mesh(pack(opaque), finish),
    inside,
    new T.Mesh(pack(windows), glass),
  );
  body.add(nameplate(finish));
  const flag = courseFlag(body, light);
  scene.add(root);

  function update(p, t, turn, boost = 0) {
    const { x, y, yaw, d } = p;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    root.position.set(x, y, -d);
    root.rotation.y = yaw;
    const brake = sat(p.brake ?? 0);
    const hang = smooth(0.025, 0.36, y - p.base);
    light.U.stopLight.value = brake;
    light.U.heroAxis.value.set(c, s);
    road.value.set(x - center(d), slope(d), width(d), wet(d));
    for (const w of axles) {
      const a = w.base;
      w.floor = ground(x + c * a.x + s * a.z, d + s * a.x - c * a.z) - y;
    }
    const [lf, lr, rf, rr] = axles;
    const front = 0.5 * (lf.floor + rf.floor),
      rear = 0.5 * (lr.floor + rr.floor);
    const pitch = Math.atan2(front - rear, hub.rear - hub.front);
    const bank = Math.atan2(
      rf.floor + rr.floor - lf.floor - lr.floor,
      4 * hub.side,
    );
    const lean = turn * sat(p.speed / 25);
    const sprung = mix(
      0.5 * (front + rear),
      0,
      smooth(0.005, 0.13, y - p.base),
    );
    body.rotation.set(
      mix(pitch, p.pitch, hang) +
        (0.012 * boost - 0.019 * brake * sat(p.speed / 8)) * (1 - hang),
      0,
      (bank + 0.024 * lean) * (1 - hang),
    );
    // Once a damper bottoms out the ground lifts the whole car. Let the
    // suspension extend in flight instead of snapping all wheels level.
    let bump = 0;
    for (const w of axles) {
      w.travel =
        sprung -
        Math.sin(body.rotation.x) * w.base.z +
        Math.sin(body.rotation.z) * w.base.x;
      bump = Math.max(bump, w.floor - w.travel - 0.033);
    }
    body.position.y =
      sprung + bump + 0.012 + 0.004 * Math.sin(d * 1.6) * (1 - hang);
    for (const w of axles) {
      const a = w.base;
      w.carrier.position.y =
        hub.radius + Math.max(w.travel + bump - 0.049, w.floor);
      w.carrier.rotation.y =
        a.z < 0 ? -0.246 * turn * (1 + 0.068 * turn * Math.sign(a.x)) : 0;
      w.spin.rotation.x = -(p.travel ?? d) / hub.radius;
    }
    flag(t, p.speed, turn);
  }
  return { root, body, axles, update };
}
