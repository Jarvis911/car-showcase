import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { assemblies } from "../src/bays/assembly.js";
import { applyShading } from "../src/engine/parts.js";

const { front, deck, groups, fuse, fans } = assemblies();
const lighting = readFileSync(
  new URL("../src/bays/shading.ao", import.meta.url),
);
let vertices = 0;
for (const group of groups)
  group.traverse((o) => {
    if (!o.isMesh) return;
    const { position, normal, cavity } = o.geometry.attributes;
    assert.equal(cavity.count, position.count);
    vertices += position.count;
    assert(position.array.every(Number.isFinite));
    assert(normal.array.every(Number.isFinite));
  });
assert.equal(
  vertices,
  lighting.length,
  "Rebuild both bays with scripts/bake-engine.py --bays",
);
applyShading(groups, "data:;base64," + lighting.toString("base64"));
assert.equal(fans.length, 4);
for (const [i, fan] of fans.entries())
  assert((i < 2 ? front : deck).getObjectById(fan.id));
assert.equal(fuse.parent, front);
console.log("Verified hood and deck geometry, rotating fans and lighting data");
