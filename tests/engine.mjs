import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assembly } from "../src/engine/assembly.js";

const { group, core, animate, seek } = assembly();
const lighting = readFileSync(
  new URL("../src/engine/shading.ao", import.meta.url),
);
let count = 0;
group.traverse((o) => {
  if (!o.isMesh) return;
  const a = o.geometry.attributes;
  assert.equal(a.position.count, a.cavity.count);
  count += a.position.count;
  assert(a.position.array.every(Number.isFinite));
  assert(a.normal.array.every(Number.isFinite));
});
assert.equal(lighting.length, count, "Rebuild the ambient occlusion map");
assert(lighting.some((v) => v < 64) && lighting.some((v) => v > 235));

const pistons = core.children.filter(
  (o) => Math.abs(o.position.x) > 100 && Math.abs(o.position.x) < 200,
);
assert.equal(pistons.length, 6);
const initial = core.children.map((o) => o.position.clone());
const xs = pistons.map(() => []);
for (let i = 0; i < 144; i++) {
  animate((4 * Math.PI) / 144 / 3.2);
  pistons.forEach(({ position: p }, j) => {
    assert.equal(p.y, 0);
    xs[j].push(Math.abs(p.x));
    if (j % 2) assert(Math.abs(xs[j][i] - xs[j - 1][i]) < 1e-6);
  });
}
for (const samples of xs)
  assert(Math.abs(Math.max(...samples) - Math.min(...samples) - 81.5) < 1e-6);
core.children.forEach((o, i) =>
  assert(o.position.distanceTo(initial[i]) < 1e-6),
);
console.log(
  "Verified engine lighting, six synchronized pistons and four-stroke cycle",
);

// Check the positions, not just the firing order shown in the UI.
for (const [index, n] of [1, 6, 2, 4, 3, 5].entries()) {
  const angle = (index * Math.PI * 2) / 3;
  const piston = core.getObjectByName("piston" + n);
  const lift = (id) => 330 - Math.abs(core.getObjectByName(id + n).position.x);
  seek(angle);
  assert(Math.abs(Math.abs(piston.position.x) - 194.75) < 1e-6);
  assert.equal(lift("intake"), 0);
  assert.equal(lift("exhaust"), 0);
  seek(angle + Math.PI);
  assert(Math.abs(Math.abs(piston.position.x) - 113.25) < 1e-6);
  seek(angle + Math.PI * 2 - 1.78);
  assert(Math.abs(lift("exhaust") - 8) < 1e-6);
  assert.equal(lift("intake"), 0);
  seek(angle + Math.PI * 2 + 1.78);
  assert(Math.abs(lift("intake") - 8) < 1e-6);
  assert.equal(lift("exhaust"), 0);
}
console.log("Verified firing order, compression TDC and paired valve lift");
