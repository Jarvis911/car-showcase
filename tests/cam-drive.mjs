import assert from "node:assert/strict";
import { Group, Vector2 } from "three";
import { camDrive, route } from "../src/engine/cam-drive.js";
import { assembly } from "../src/engine/assembly.js";
import { specification } from "../src/garage/motor/specs.js";
const epsilon = (a, b) => assert(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
for (const id of ["porsche", "p1", "centenario", "laferrari", "supra"]) {
  const spec = id === "porsche" ? undefined : specification(id);
  const { root, seek } = camDrive(new Group(), spec);
  const path = route(spec ? 307 : 362);
  assert.equal(root.children.length, spec?.banks.length ?? 2);
  assert.equal(path.count % 2, 0);
  epsilon(path.r * 2 * Math.PI, path.pitch * path.teeth);
  for (const span of path.spans) {
    const a = path.point(span.end - 0.00001, new Vector2()),
      b = path.point(span.end + 0.00001, new Vector2());
    assert(a.distanceTo(b) < 0.000021);
  }
  seek(0);
  for (const bank of root.children) {
    const [crank, left, right, links] = bank.children;
    const initial = [crank, left, right].map((o) => o.rotation.z);
    assert.equal(links.count, path.count);
    for (let deg = 0; deg <= 720; deg += 10) {
      const angle = (deg * Math.PI) / 180;
      seek(angle);
      const spin = angle * (spec ? -1 : 1);
      epsilon(crank.rotation.z - initial[0], spin);
      epsilon(left.rotation.z - initial[1], spin / 2);
      epsilon(right.rotation.z - initial[2], spin / 2);
      const m = links.instanceMatrix.array;
      for (let i = 0; i < links.count; i++) {
        const j = (i + 1) % links.count;
        const d = Math.hypot(
          m[16 * i + 12] - m[16 * j + 12],
          m[16 * i + 13] - m[16 * j + 13],
        );
        assert(d / path.pitch > 0.985 && d / path.pitch < 1.001);
      }
    }
    seek(0);
  }
  console.log(
    id,
    path.count,
    "links or teeth per bank, continuous drive and cam speed verified",
  );
}
const e = assembly();
assert.equal(e.shutters.length, 6);
for (const f of [0, 0.35, 1]) {
  e.setThrottle(f);
  for (const plate of e.shutters) epsilon(plate.rotation.x, 0.055 + f * 1.43);
}
console.log("Six independent throttle plates respond together");
