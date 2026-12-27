import assert from "node:assert/strict";
import * as T from "three";
import {
  trial,
  driver,
  opponent,
  progress,
  pathSample,
  center,
  edge,
  finish,
  stages,
  stageAt,
  wet,
  duration,
  ground,
} from "../canyon/track.js";
import { landscape } from "../canyon/valley.js";
import { garage } from "../canyon/machine.js";

for (const [index, [begin, title, subtitle, script]] of stages.entries()) {
  assert.equal(stageAt(begin), index);
  assert.ok(title && subtitle && script);
  assert.ok((stages[index + 1]?.[0] ?? duration) - begin >= 2);
}
assert.equal(stageAt(duration - 1e-4), stages.length - 1);
assert.equal(finish, progress(duration));
assert.equal(wet(1050), 1);
assert.equal(wet(120), 0);

// Check the actual seeded geometry without needing a GPU for the physics tests.
const scene = new T.Scene();
const material = new T.MeshBasicMaterial({ side: T.DoubleSide });
const light = { mat: () => material, U: { stopLight: { value: 0 } } };
const loader = T.TextureLoader.prototype.loadAsync;
T.TextureLoader.prototype.loadAsync = async () => new T.Texture();
globalThis.document = {
  createElement: () => ({
    getContext: () => ({ fillText() {}, fillRect() {} }),
  }),
};
let land;
try {
  land = await landscape(scene, light);
} finally {
  T.TextureLoader.prototype.loadAsync = loader;
  delete globalThis.document;
}
assert.ok(land.barriers.length > 30);
const chunks = scene.children.filter((c) => c.isGroup);
const meshes = chunks.map((g) => g.children[1]);
const ray = new T.Raycaster();
scene.updateMatrixWorld();
let worldTriangles = 0;
for (const mesh of meshes) {
  mesh.geometry.computeBoundingBox();
  worldTriangles += mesh.geometry.index.count / 3;
  const p = mesh.geometry.attributes.position;
  for (let j = 0; j < p.count; j++) {
    const d = -p.getZ(j),
      x = p.getX(j);
    assert.ok(
      Number.isFinite(p.getY(j)) && Math.abs(x - center(d)) > edge(d) + 3.9,
      "Canyon intrusion at " + d,
    );
  }
}
for (let d = 0; d < finish + 24; d += 3) {
  const x = center(d);
  for (const side of [-1, 0, 1]) {
    const pos = x + side * edge(d);
    ray.set(
      new T.Vector3(pos, ground(pos, d) + 0.06, -d),
      new T.Vector3(0, 1, 0),
    );
    assert.equal(
      ray.intersectObjects(meshes, false).length,
      0,
      "Overhang at " + d,
    );
  }
}
const cars = garage(scene, light);
assert.equal(cars.length, 6);
let vehicleTriangles = 0;
for (const car of cars)
  car.root.traverse((node) => {
    if (node.isMesh)
      vehicleTriangles +=
        (node.geometry.index?.count ??
          node.geometry.attributes.position.count) / 3;
  });
const ranks = new Set();
let air = 0,
  wetFrames = 0,
  clearance = 1e3;
for (let f = 0; f <= duration * 30; f++) {
  const t = f / 30;
  const pack = [
    driver(t),
    ...Array.from({ length: 5 }, (_, i) => opponent(t, i)),
  ];
  const p = pathSample(driver, t);
  assert.ok(Object.values(p).every(Number.isFinite));
  assert.ok(p.y >= p.base);
  air = Math.max(air, p.y - p.base);
  if (wet(p.d) > 0.94) wetFrames++;
  ranks.add(1 + pack.slice(1).filter((o) => o.d > p.d).length);
  for (const [i, q] of pack.entries()) {
    assert.ok(
      Math.abs(q.x - center(q.d)) < edge(q.d) + 0.45,
      "Off track at " + t,
    );
    for (const rock of land.barriers)
      if (Math.abs(q.d - rock.d) < rock.r + 1.77) {
        clearance = Math.min(clearance, Math.abs(q.x - rock.x) - rock.r - 1.19);
      }
    for (const r of pack.slice(i + 1))
      if (Math.abs(q.d - r.d) < 4.2)
        assert.ok(Math.abs(q.x - r.x) > 2.28, "Contact at " + t + " s");
  }
  if (f % 21 === 0) cars[0].update(p, t, 0.1);
}
assert.deepEqual([...ranks], [6, 5, 4, 3, 2, 1]);
assert.ok(clearance > 0, "Rock clearance " + clearance);
assert.ok(air > 1 && wetFrames > 90);
const run = (input) => {
  const sim = trial();
  let collisions = 0,
    elapsed = 0;
  while (sim.read().d < finish && elapsed < 95) {
    sim.step(0.01, input(elapsed), land.barriers);
    const p = sim.read();
    assert.ok(Object.values(p).every(Number.isFinite));
    assert.ok(p.charge >= 0 && p.charge <= 1 && p.speed >= 0 && p.speed <= 79);
    assert.ok(Math.abs(p.x - center(p.d)) <= edge(p.d) + 0.00001);
    if (p.shake === 1) collisions++;
    elapsed += 0.01;
  }
  const p = sim.read();
  assert.equal(p.d, finish);
  sim.step(0.01, { side: 0 }, land.barriers);
  assert.deepEqual(sim.read(), p);
  sim.reset();
  assert.deepEqual(sim.read(), trial().read());
  return { time: +p.clock.toFixed(2), collisions };
};
const cruise = run(() => ({ side: 0 }));
const boost = run((t) => ({ side: 0, gas: true, fire: t % 6.05 < 1.6 }));
const bump = run((t) => ({
  side: t < 1.2 ? 1 : t < 2.1 ? -1 : 0,
  gas: true,
  brake: t > 4 && t < 4.9,
}));
assert.ok(boost.time < duration && boost.time < cruise.time);
assert.ok(bump.collisions > 0);
const car = trial();
for (let i = 0; i < 450; i++) car.step(0.01, { side: 0, brake: true }, []);
assert.equal(car.read().speed, 0);
console.log({
  finish,
  worldTriangles,
  vehicleTriangles,
  rockCount: land.barriers.length,
  clearance,
  air,
  wetFrames,
  cruise,
  boost,
  bump,
});
