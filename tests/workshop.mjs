import assert from "node:assert/strict";
import { assembly } from "../src/engine/assembly.js";
import { assembly as garage } from "../src/garage/motor/assembly.js";
import { mountBolts } from "../src/engine/fasteners.js";
import { cycleSpec, cycleState } from "../src/workshop/cycle.js";
import { teardown, boltStudy } from "../src/workshop/teardown.js";
import { wiring } from "../src/workshop/wiring.js";
import { Matrix4, Vector3 } from "three";
for (const id of ["porsche", "supra", "centenario", "p1", "laferrari"]) {
  const original = id === "porsche" ? assembly().group : garage(id).root;
  mountBolts(original);
  const { root, parts, bolts, arrange } = teardown(original);
  const study = boltStudy();
  assert(parts.length > 18 && bolts.length > 100);
  assert(!root.getObjectByName("Chassis plumbing"));
  const part = parts.find((row) => row.label.includes("gasket"));
  assert(part);
  arrange(1, null);
  assert(part.node.position.distanceTo(part.base) > 100);
  part.removed = true;
  arrange(0.5, null);
  assert(!part.node.visible);
  part.removed = false;
  arrange(0, part);
  assert(part.node.visible);
  arrange(0, null);
  for (const p of parts) assert(p.node.position.equals(p.base));
  const mat = new Matrix4(),
    center = new Vector3();
  for (const b of bolts) {
    const before = b.head.instanceMatrix.array.slice(
      b.index * 16,
      b.index * 16 + 16,
    );
    b.pose(1);
    study.show(b);
    b.head.getMatrixAt(b.index, mat);
    center.setFromMatrixPosition(mat);
    const delta = center.sub(new Vector3(...b.seat.p));
    assert(Math.abs(delta.length() / b.seat.r - 8.3) < 1e-5);
    b.pose(0);
    assert.deepEqual(
      before,
      b.head.instanceMatrix.array.slice(b.index * 16, b.index * 16 + 16),
    );
  }
  const wire = wiring(id);
  const loom = teardown(wire.root, false);
  assert.equal(
    loom.parts.filter((p) => p.label.startsWith("Wire ")).length,
    wire.n,
  );
  const spec = cycleSpec(id);
  for (let angle = 0; angle <= 720; angle++) {
    const s = cycleState(spec, angle);
    assert(s.crown + Math.max(s.intake, s.exhaust) < spec.deck);
    assert(Math.abs(Math.hypot(s.x, s.h - s.y) - spec.rod) < 0.00001);
    assert(s.burn >= 0 && s.burn <= 1);
  }
  assert(
    Math.abs(cycleState(spec, 0).h - cycleState(spec, 180).h - spec.stroke) <
      0.00001,
  );
  console.log(
    id,
    parts.length,
    "assemblies,",
    bolts.length,
    "fasteners,",
    wire.n,
    "conductors, cycle passed",
  );
}
