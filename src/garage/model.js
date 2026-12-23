import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { build, plate } from "../tour/vehicles";
import { vehicleList } from "../tour/palettes";
import { shadow, lightSpill } from "../studio";
import { pair, group, box, steel, black, v, pi } from "./hardware";
import { bay, brakes, tread } from "./bays";
import { powertrain } from "./powertrain";
import runs from "./assemblies.json";

export const cars = {
  laferrari: {
    year: 2013,
    name: "F140 FE",
    layout: "6.3 L V12 · HY-KERS",
    power: "963 PS",
    finish: "Rosso Corsa",
    color: "#e51c18",
    door: "Butterfly",
    hinge: [0.66, 0.78, 0.72],
    hood: [0, 0.69, 1.12],
    deck: [0, 0.69, -2.16],
    column: [0.323, 0.702, 0.35],
    hub: [0.866, 0.859],
    engine: [0, 0.315, -1.345],
    scale: 1.01,
    service: [1.598, 0.41, 0.76, 0.705],
  },
  centenario: {
    year: 2016,
    name: "L539",
    layout: "6.5 L V12",
    power: "770 PS",
    finish: "Giallo Orion",
    color: "#ffc112",
    door: "Scissor",
    hinge: [0.865, 0.64, 0.809],
    hood: [0, 0.79, 1.32],
    deck: [0, 0.85, -2.04],
    column: [0.348, 0.74, 0.13],
    hub: [0.839, 0.857],
    engine: [0, 0.378, -1.424],
    scale: 1.02,
    service: [1.756, 0.465, 0.915, 0.69],
  },
  p1: {
    year: 2013,
    name: "M838TQ",
    layout: "3.8 L twin-turbo V8 · Hybrid",
    power: "916 PS",
    finish: "Volcano Orange",
    color: "#ff640a",
    door: "Dihedral",
    hinge: [0.77, 0.756, 0.915],
    hood: [0, 0.746, 1.09],
    deck: [0, 0.74, -1.828],
    column: [0.32, 0.714, 0.425],
    hub: [0.826, 0.822],
    engine: [0, 0.356, -1.082],
    scale: 1,
    service: [1.565, 0.46, 0.841, 0.769],
    length: 4.59,
    axles: [
      [0.322, 1.197],
      [0.348, -1.464],
    ],
  },
  supra: {
    year: 1993,
    name: "2JZ-GTE",
    layout: "3.0 L twin-turbo inline-six",
    power: "320 hp",
    finish: "Super White",
    color: "#f7f7f7",
    door: "Side-hinged",
    hinge: [0.818, 0.72, 0.555],
    hood: [0, 0.867, 0.687],
    deck: [0, 1.22, -0.854],
    column: [0.353, 0.771, 0.115],
    hub: [0.721, 0.721],
    engine: [0, 0.297, 1.32],
    scale: 1.047,
  },
};
async function mclaren() {
  const { scene: root } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("/tour/p1.glb");
  const meshes = [];
  root.traverse((o) => {
    if (o.isMesh) meshes.push(o);
  });
  const mats = meshes.map((o) => o.material);
  const lacquer = new T.MeshPhysicalMaterial({
    roughness: 0.18,
    metalness: 0.48,
    clearcoat: 0.87,
    clearcoatRoughness: 0.09,
    side: T.DoubleSide,
  });
  meshes[23].material = lacquer;
  for (const i of [9, 10, 26])
    Object.assign(mats[i], {
      transparent: true,
      depthWrite: false,
      opacity: i === 10 ? 0.38 : 0.29,
      metalness: 0.51,
      roughness: 0.128,
      side: T.DoubleSide,
      forceSinglePass: true,
    });
  mats[22].color.setHex(0x17191b);
  return {
    root,
    meshes,
    mats,
    lacquer,
    p: { glass: 10, head: [30], lamps: [8] },
  };
}
// Runs store [exclusive triangle end, assembly index] pairs in glTF traversal
// order. All pieces share the original quantized vertex, UV and normal data.
function partition(mesh, table, groups, scale) {
  const g = mesh.geometry,
    bins = new Map();
  if (table.at(-2) * 3 !== (g.index?.count ?? g.attributes.position.count))
    throw Error("Incompatible vehicle mesh");
  for (let i = 0, start = 0; i < table.length; i += 2) {
    const end = table[i] * 3,
      k = table[i + 1];
    if (!bins.has(k)) bins.set(k, []);
    const dest = bins.get(k);
    for (; start < end; start++)
      dest.push(g.index ? g.index.getX(start) : start);
  }
  for (const [k, ix] of bins) {
    if (k === 99) continue;
    const geometry = new T.BufferGeometry();
    geometry.attributes = { ...g.attributes };
    geometry.setIndex(ix);
    const part = new T.Mesh(geometry, mesh.material);
    part.applyMatrix4(mesh.matrixWorld);
    part.scale.multiplyScalar(scale);
    part.position.multiplyScalar(scale).sub(groups[k].position);
    groups[k].add(part);
  }
}
export async function assemble(id, scene) {
  const data = { ...vehicleList[id], ...cars[id] },
    su = id === "supra",
    la = id === "laferrari",
    ce = id === "centenario";
  const { root, meshes, mats, lacquer, p } =
    id === "p1" ? await mclaren() : await build(id, true);
  const body = group(scene),
    rig = group(body),
    groups = Array.from({ length: 23 }, () => group(rig));
  const [, left, right, hood, deck, steer] = groups;
  const actions = [
    "",
    "driver",
    "passenger",
    "hood",
    "deck",
    "cockpit",
    "driver",
    "passenger",
  ];
  groups.forEach((part, i) => {
    part.userData.action =
      actions[i] || (i >= 10 && i < 22 ? "wheel" + ((i - 10) % 4) : null);
  });
  [left, right].forEach((o, i) =>
    o.position.fromArray(data.hinge).setX(data.hinge[0] * pair[i]),
  );
  hood.position.fromArray(data.hood);
  deck.position.fromArray(data.deck);
  steer.position.fromArray(data.column);
  root.updateMatrixWorld(true);
  meshes.forEach((o, i) =>
    partition(o, runs[id][i], groups, id === "p1" ? 2.25 : 1),
  );
  lacquer.color.set(data.color);
  if (ce) {
    const trim = new T.MeshStandardMaterial({
      color: 0x292825,
      metalness: 0.29,
      roughness: 0.44,
      side: T.DoubleSide,
      vertexColors: true,
    });
    groups[22].children.forEach((o) => (o.material = trim));
  }
  if (la) {
    mats[13].color.setHex(0x242426);
  }
  const glass = mats[p.glass];
  if (id !== "p1") {
    glass.opacity = 0.57;
    glass.metalness = 0.46;
    glass.color.setHex(0x25303c);
  }
  if (su) plate(body);
  for (const i of [0, 1]) {
    const door = groups[i + 1],
      window = groups[6 + i];
    door.attach(window);
  }
  const dark = shadow(body, 5.2, 8.37, 0.62, 2.4);
  dark.position.z = -0.07;
  shadow(body, 2.87, 6.3, 0.87, 4);
  const wheels = [];
  for (let i = 0; i < 4; i++) {
    const rear = i >> 1,
      s = pair[i % 2],
      [r, z] = data.axles[rear],
      x = data.hub[rear] * s;
    const holder = group(rig, x, r, z);
    holder.userData.action = "wheel" + i;
    const tire = groups[10 + i],
      rim = groups[14 + i],
      disc = groups[18 + i];
    const spin = group(holder);
    if (la) tread(tire, (rear ? 0.811 : 0.84) * s, r, z, r, rear);
    for (const part of [tire, rim]) {
      spin.add(part);
      part.position.set(-x, -r, -z);
    }
    holder.add(disc);
    disc.position.set(-x, -r, -z);
    const custom = group(holder);
    brakes(custom, s, r, id);
    const pad = shadow(body, 0.84, 0.82, 0.98, 3.7);
    pad.position.set(x, 0.004, z);
    wheels.push({ holder, spin, tire, rim, disc, custom, pad, x, r, z, s });
  }
  if (su) {
    const cargo = group(rig, 0, 0.69, -1.537);
    box(cargo, black, 0, 0, 0, 1.11, 0.056, 0.98, 0.026);
    for (const s of pair)
      box(cargo, steel, s * 0.514, 0.065, 0, 0.054, 0.149, 0.952, 0.024);
  } else bay(rig, ...data.service, true);
  const [ex, ey, ez] = data.engine;
  bay(
    rig,
    ez,
    su ? 0.623 : ce ? 0.739 : la ? 0.67 : 0.651,
    su ? 1.04 : 1.11,
    su ? 1.16 : 1.19,
    false,
    id,
  );
  const motor = await powertrain(rig, id);
  motor.root.scale.setScalar(data.scale);
  motor.root.position.set(ex, ey, ez);
  motor.root.userData.action = "engine";
  const lamps = pair.flatMap((s) => [
    lightSpill(body, s, true),
    lightSpill(body, s, false),
  ]);
  const led = [];
  if (la) {
    for (const s of pair) {
      const tail = new T.Mesh(
        new T.TorusGeometry(0.068, 0.008, 9, 64),
        new T.MeshBasicMaterial({ color: 0xff1025 }),
      );
      tail.position.set(0.756 * s, 0.715, -2.157);
      deck.attach(tail);
      led.push(tail);
      const head = new T.Mesh(
        new T.SphereGeometry(0.033),
        new T.MeshBasicMaterial({ color: 0xe6f4ff }),
      );
      head.position.set(0.745 * s, 0.535, 1.808);
      rig.add(head);
      led.push(head);
    }
  }
  function lights(on) {
    for (const o of [...lamps, ...led]) o.visible = on;
    for (const i of p.head)
      mats[i].emissive.setRGB(0.9, 1.5, 2.2).multiplyScalar(on ? 3.6 : 0);
    for (const i of p.lamps)
      mats[i].emissive.setRGB(3.3, 0.005, 0.016).multiplyScalar(on ? 1 : 0);
  }
  const foot = shadow(scene, 1.87, 1.97, 0.39, 2.3);
  foot.position.y = 0.018;
  foot.visible = false;
  const bounce = new T.DirectionalLight(0xe6efff, 1.28);
  bounce.position.set(1.8, 3.2, 3.1);
  bounce.visible = false;
  scene.add(bounce);
  function isolate(on) {
    foot.visible = bounce.visible = on;
    motor.bay.visible = !on;
    if (on) {
      scene.add(motor.root);
      motor.root.position.set(0, 0.215, 0);
    } else {
      rig.add(motor.root);
      motor.root.position.fromArray(data.engine);
      motor.cut(0);
    }
    body.visible = !on;
  }
  function pose(t) {
    for (const i of [0, 1]) {
      const a = t[i ? "passenger" : "driver"],
        s = pair[i],
        door = groups[i + 1];
      door.rotation.set(
        su ? 0 : (ce ? 1.12 : 1.01) * a,
        -s * a * (su ? 1.11 : ce ? 0.14 : 0.54),
        -s * a * (su ? 0 : ce ? 0.06 : 0.36),
        "YXZ",
      );
      door.position.x =
        s * (data.hinge[0] + a * (su ? 0.018 : ce ? 0.083 : 0.096));
      door.position.y = data.hinge[1] + a * (su ? 0 : 0.075);
      groups[6 + i].position.y =
        -data.hinge[1] - t.windows * (su ? 0.344 : 0.264);
      groups[6 + i].position.x = s * (t.windows * 0.079 - data.hinge[0]);
    }
    hood.rotation.x = -1.054 * t.hood;
    deck.rotation.x = (su ? 0.953 : -1.04) * t.deck;
    steer.quaternion.setFromAxisAngle(v(0, 0.27, -1).normalize(), t.steering);
    for (const [i, w] of wheels.entries()) {
      const lift = t["wheel" + i],
        gap = t["tire" + i],
        turn = i < 2 ? t.steering * 0.22 : 0;
      w.holder.rotation.y = turn;
      w.spin.position.x = w.s * lift * 0.59;
      w.tire.position.x = -w.x + gap * w.s * 0.54;
      w.pad.position.x = w.x + w.s * (lift * 0.59 + gap * 0.54);
      w.disc.visible = lift < 0.05;
      w.custom.visible = !w.disc.visible;
    }
  }
  lights(false);
  return {
    body,
    rig,
    data,
    wheels,
    motor,
    pose,
    lights,
    isolate,
    lacquer,
    glass,
  };
}
