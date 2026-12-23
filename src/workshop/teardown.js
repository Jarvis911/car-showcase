import * as T from "three";
import {
  mountBolts,
  poseBolt,
  threadedBatch,
  magnify,
} from "../engine/fasteners.js";
const v = (...p) => new T.Vector3(...p);

function travel(node, index) {
  if (node.userData.travel)
    return v(...node.userData.travel).applyQuaternion(node.quaternion);
  const name = node.name;
  const signed = node.rotation.z > 0 ? -1 : 1;
  const byName = {
    Induction: [0, 185, 0],
    "Intake manifold": [0, 340, 0],
    "Cam and coil covers": [signed * 175, 190, 0],
    "Cylinder head": [signed * 136, 182, 0],
    "Cylinder liners": [signed * 58, 65, 0],
    "Injection and ignition harness": [signed * 395, 195, 34],
    "Auxiliary drive": [0, 0, 310],
    "Oil pan": [0, -260, 0],
    "Coolers and electrics": [0, 0, -360],
    Services: [0, -113, -100],
    "Spark plugs": [0, 272, 0],
    "Valve gear": [0, 142, 0],
    "Intake cam": [-61, 98, 0],
    "Exhaust cam": [61, 98, 0],
    "Timing chain": [0, 0, -105],
    "Timing belt": [0, 0, 105],
    Turbocharger: [(index % 2 ? 1 : -1) * 160, -119, 24],
    "Throttle plate": [0, 100, 0],
  };
  if (name.startsWith("Piston ")) return v(0, 80, 0);
  if (name.startsWith("Connecting rod ")) return v(0, 36, 0);
  if (name.startsWith("Bank "))
    return v(0, 90, 0).applyQuaternion(node.quaternion);
  return v(...(byName[name] || [0, 0, 0]));
}
function fasteners(parent) {
  const seats = parent.userData.seats;
  const head = parent.children.find((x) => x.name === "Socket bolts"),
    disk = parent.children.find((x) => x.name === "Washers");
  if (!head || !disk) return [];
  const shaft = threadedBatch(seats.length);
  shaft.name = "Threads";
  shaft.userData.hardware = true;
  parent.add(shaft);
  shaft.visible = false;
  const records = seats.map((seat, index) => ({
    seat,
    index,
    parent,
    head,
    disk,
    shaft,
    value: 0,
    out: false,
    pose(t) {
      this.value = t;
      poseBolt(head, index, seat, t);
      poseBolt(disk, index, seat, t, true);
      if (t > 0) {
        poseBolt(shaft, index, seat, t);
        shaft.userData.extended = shaft.visible = true;
      } else {
        shaft.setMatrixAt(index, new T.Matrix4().makeScale(0, 0, 0));
        shaft.instanceMatrix.needsUpdate = true;
        shaft.userData.extended = shaft.visible = records.some(
          (r) => r.value > 0,
        );
      }
    },
  }));
  return records;
}
export function boltStudy() {
  const root = new T.Group();
  root.userData.seats = [
    { p: [0, 0, 0], axis: [0, 1, 0], r: 1, color: 0xc7c6bf },
  ];
  mountBolts(root);
  const bolt = fasteners(root)[0];
  magnify(bolt);
  bolt.shaft.visible = true;
  root.position.y = 1.6;
  // The threaded shank belongs to the head. Only the washer slides off.
  return {
    root,
    show(record) {
      const { seat, value } = record;
      bolt.head.setColorAt(0, new T.Color(seat.color));
      bolt.head.instanceColor.needsUpdate = true;
      const mat = new T.Matrix4().makeRotationY(16 * Math.PI * 2 * value);
      for (const mesh of [bolt.head, bolt.shaft]) {
        mesh.setMatrixAt(0, mat);
        mesh.instanceMatrix.needsUpdate = true;
      }
      bolt.disk.setMatrixAt(
        0,
        new T.Matrix4().makeTranslation(0, -5.85 * value, 0),
      );
      bolt.disk.instanceMatrix.needsUpdate = true;
    },
  };
}
export function teardown(source, clone = true) {
  // Clone nodes and instance transforms only. Mesh buffers and materials
  // stay shared with the viewer. Removed components never affect the car.
  const root = clone ? source.clone(true) : source;
  root.position.set(0, 0, 0);
  root.scale.setScalar(1);
  root.rotation.set(0, 0, 0);
  const parts = [],
    bolts = [],
    names = new Map(),
    records = new Map(),
    anchors = [];
  root.traverse((node) => {
    node.visible = true;
    if (node.name === "Chassis plumbing" || node.isSprite) anchors.push(node);
  });
  for (const a of anchors) a.removeFromParent();
  root.traverse((node) => {
    if (node !== root && node.isGroup && node.name) {
      const label = node.name.replace(/^piston(\d+)/, "Piston $1").trim();
      const n = (names.get(label) || 0) + 1;
      names.set(label, n);
      const row = {
        node,
        label: label + (n > 1 ? " · " + n : ""),
        base: node.position.clone(),
        travel: travel(node, n),
        removed: false,
      };
      parts.push(row);
      records.set(node, row);
    }
  });
  const owner = (node) => {
    for (let p = node; p; p = p.parent)
      if (records.has(p)) return records.get(p);
    return null;
  };
  const groups = [];
  root.traverse((o) => {
    if (o.userData.seats) groups.push(o);
  });
  for (const node of groups) {
    for (const b of fasteners(node)) {
      b.label = owner(node)?.label || "Casting";
      bolts.push(b);
    }
  }
  function arrange(gap, solo) {
    root.traverse((o) => {
      const row = records.get(o);
      if (row) o.position.copy(row.base).addScaledVector(row.travel, gap);
      if (solo) {
        let match = false;
        for (let p = o; p; p = p.parent) if (p === solo.node) match = true;
        if (!match && !o.isMesh)
          for (let p = solo.node; p; p = p.parent) if (p === o) match = true;
        o.visible = match;
      } else o.visible = !row?.removed;
      if (o.name === "Threads" && !o.userData.extended) o.visible = false;
    });
  }
  return { root, parts, bolts, owner, arrange };
}
