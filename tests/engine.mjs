import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assembly } from "../src/engine/assembly.js";

const { group, core, animate } = assembly();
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
