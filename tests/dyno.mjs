import assert from "node:assert/strict";
import { motors, dynamics } from "../src/workshop/motors.js";
import { routes, accessoryDrive } from "../src/engine/drive.js";
import { kit, finishes } from "../src/engine/parts.js";
import { Group } from "three";

const signatures = new Set();
for (const [id, p] of Object.entries(motors)) {
  const car = dynamics(id),
    other = dynamics(id);
  let peak = 0,
    boost = 0,
    motion = 0;
  for (let i = 0; i < 1200; i++) {
    const load = i >= 240 && i < 700 ? 1 : 0;
    const state = car.advance(0.01, load),
      slow = other.advance(0.01, load, true);
    assert.equal(state.rpm, slow.rpm);
    assert.equal(state.fire, (state.rpm * p.cyl) / 120);
    assert(state.rpm >= 0 && state.rpm <= p.limit);
    assert(Object.values(state.vibration).every(Number.isFinite));
    motion +=
      Math.abs(state.vibration.x) + Math.abs(state.vibration.roll) * 1000;
    boost = Math.max(boost, state.spool);
    peak = Math.max(peak, state.rpm);
    if (i === 1199) {
      assert(Math.abs(state.rpm - p.idle) < 40);
      assert(slow.spin < state.spin * 0.08);
    }
  }
  assert(peak > p.limit * 0.98);
  assert(Math.abs(boost - p.boost) < 0.01);
  signatures.add(Math.round(motion));
  const g = new Group(),
    m = finishes(),
    k = kit(g, m),
    move = accessoryDrive(g, k, m, id);
  k.finish();
  const wheels = g.children.filter((o) => o.userData.ratio);
  assert.equal(wheels.length, routes[id].length);
  move(0);
  const start = g.children[0].position.clone();
  move(0.44);
  assert(g.children[0].position.distanceTo(start) > 10);
  for (const [i, w] of wheels.entries()) {
    const travel = w.rotation.z * routes[id][i][2];
    assert(Math.abs(travel - 0.44 * routes[id][0][2]) < 1e-6);
  }
  console.log(
    id,
    wheels.length,
    "pulleys",
    Math.round(peak),
    "peak RPM",
    Math.round(motion),
    "motion integral",
  );
}
assert.equal(signatures.size, 5);
