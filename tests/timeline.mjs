import assert from "node:assert/strict";
import { editList, clipFrames } from "../scripts/shots.mjs";
import { PerspectiveCamera, Vector3 } from "three";
import { cars, routes, vehicleList } from "../src/tour/palettes.js";
import { direct, take, marks, length, lenses } from "../src/tour/timeline.js";

import { tourDuration, worldCut } from "../src/tour/world-cut.js";
for (const rate of [30, 60]) {
  const edit = worldCut(rate);
  assert.equal(edit.length, tourDuration * rate);
  assert.equal(edit.filter((f) => f.key).length, 16);
  assert.equal(new Set(edit.map((s) => s.vehicle)).size, 4);
  assert.equal(new Set(edit.map((s) => s.route)).size, 4);
  assert.equal(edit.at(-1).frame + 60 / rate, 900);
  let shot;
  for (const { frame, route, vehicle, lens, key } of edit) {
    const state = take(route, vehicle, lens, frame / 60);
    assert.ok(frame >= 0 && frame < length * 60);
    if (!key)
      assert.equal(state.shot, shot, "Unexpected camera change within an edit");
    shot = state.shot;
  }
}

// Reject edits that cut through the body or let the camera cross the
// guardrail. The wheel and interior lenses are deliberate detail shots.
const cam = new PerspectiveCamera(48, 1, 0.037, 610);
const pt = new Vector3();
function framing(state, aspect) {
  direct(cam, state, aspect);
  cam.updateMatrixWorld();
  assert.ok(Number.isFinite(cam.fov) && cam.fov < 151);
  assert.ok(Math.abs(cam.position.x) < routes[state.id].width);
  const { height, length } = vehicleList[state.car];
  if (["wheel", "cockpit"].includes(state.shot)) return 0;
  let peak = 0;
  // Track the corners of both bumpers, the contact patches, the roof
  // and the outer ends of the GT3 wing in normalized device coordinates.
  for (const s of [-1, 1])
    for (const z of [-1, 1]) {
      for (const [w, y, l] of [
        [0.858, 0.59, length * 0.49],
        [0.996, 0.31, 1.42],
        [0.918, 0.019, 1.45],
        [0.761, height, 0.73],
        [0.92, state.car === "porsche" ? 1.22 : 0.83, 1.93],
      ]) {
        if (y === 1.22 && z < 0) continue;
        pt.set(state.x + s * w, y, z * l).project(cam);
        peak = Math.max(peak, Math.abs(pt.x), Math.abs(pt.y));
        assert.ok(pt.z >= -1 && pt.z <= 1);
      }
    }
  return peak;
}
const near = (a, b, eps = 1e-7) =>
  assert.ok(Math.abs(a - b) < eps, `${a} differs from ${b}`);
let peak = 0,
  worst,
  frames = 0;
for (const id of Object.keys(routes))
  for (const car of cars) {
    for (const lens of Object.keys(lenses)) {
      if (lens === "cockpit" && car !== "porsche") continue;
      const first = take(id, car, lens, 0);
      const last = take(id, car, lens, length);
      for (const key of ["distance", "speed", "x", "yaw", "vx", "bend"])
        near(first[key], last[key]);
      for (const aspect of [9 / 20, 9 / 16, 1, 16 / 9]) {
        framing(first, aspect);
        const pose = cam.position.clone(),
          rotation = cam.quaternion.clone(),
          fov = cam.fov;
        framing(last, aspect);
        near(cam.position.distanceTo(pose), 0);
        near(cam.quaternion.angleTo(rotation), 0);
        near(cam.fov, fov);
        for (
          let frame = 0;
          frame < length * 60;
          frame += lens === "auto" ? 1 : 8
        ) {
          const state = take(id, car, lens, frame / 60);
          assert.ok(state.speed > 0);
          const extent = framing(state, aspect);
          frames++;
          if (extent > peak) {
            peak = extent;
            worst = { id, car, lens, frame, aspect, shot: state.shot };
          }
        }
      }
    }
    for (const [i, t] of marks.slice(0, -1).entries()) {
      assert.equal(take(id, car, "auto", t).cutIndex, i);
      if (i) assert.equal(take(id, car, "auto", t - 0.001).cutIndex, i - 1);
    }
  }
const edit = editList();
assert.equal(edit.length, 16);
const library = Object.fromEntries(
  [...new Set(edit.map((r) => r.key))].map((key) => [key, clipFrames(key)]),
);
const replay = edit.flatMap(({ key, start, duration, offset }) =>
  Array.from({ length: duration }, (_, i) => ({
    ...library[key][start + i * 2],
    key: i === 0,
    output: offset + i,
  })),
);
assert.deepEqual(
  replay,
  worldCut(30).map((shot, output) => ({ ...shot, output })),
);
console.log({ frames, peak, worst });
assert.ok(peak < 1, "A body landmark left the frame");
