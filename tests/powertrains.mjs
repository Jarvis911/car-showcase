import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Vector3 } from "three";
import { assembly } from "../src/garage/motor/assembly.js";

const close = (a, b) =>
  assert(Math.abs(a - b) < 1e-5, `${a} differs from ${b}`);
const point = (o, x = 0, y = 0, z = 0) =>
  new Vector3(x, y, z).applyMatrix4(o.matrixWorld);
for (const [id, count, bore, stroke, vee] of [
  ["supra", 6, 86, 86, 0],
  ["centenario", 12, 95, 76.4, 60],
  ["laferrari", 12, 94, 75.2, 65],
  ["p1", 8, 93, 69.9, 90],
]) {
  const { root, core, top, front, housing, externals, spec, update, cut } =
    assembly(id);
  const m = (name) => root.getObjectByName(name);
  assert.deepEqual(
    [spec.cylinders.length, spec.bore, spec.stroke, spec.vee],
    [count, bore, stroke, vee],
  );
  let n = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const { position, normal, cavity } = o.geometry.attributes;
    assert.equal(cavity.count, position.count);
    assert(
      position.array.every(Number.isFinite) &&
        normal.array.every(Number.isFinite),
    );
    n += position.count;
  });
  const lighting = readFileSync(
    new URL("../public/tour/" + id + ".ao", import.meta.url),
  );
  assert.equal(lighting.length, n);
  assert(lighting.some((x) => x < 60) && lighting.some((x) => x > 240));
  cut(1);
  assert(!top.visible && housing.visible);
  cut(2);
  assert(
    core.visible && !front.visible && !externals.visible && !housing.visible,
  );
  const crank = m("Crankshaft");
  for (let deg = 0; deg <= 720; deg += 5) {
    const a = (deg * Math.PI) / 180;
    update(a);
    root.updateMatrixWorld(true);
    for (const c of spec.cylinders) {
      const piston = m("Piston " + c.number),
        rod = m("Connecting rod " + c.number);
      const pin = spec.pins[c.j];
      const journal = point(
        crank,
        (stroke / 2) * Math.sin(pin.phase),
        (stroke / 2) * Math.cos(pin.phase),
        c.z,
      );
      close(point(rod).distanceTo(journal), 0);
      close(point(rod, 0, spec.rod).distanceTo(point(piston)), 0);
      const intake = m("Intake " + c.number),
        exhaust = m("Exhaust " + c.number);
      for (const pair of [intake, exhaust]) {
        const spring = pair.parent.children.find(
          (x) =>
            x.name === "Return springs" &&
            x.position.x === pair.position.x &&
            x.position.z === c.z,
        );
        close(spring.position.y + 32 * spring.scale.y, pair.position.y);
        assert(pair.position.y - 53.75 > piston.position.y + 31.7);
      }
    }
  }
  for (const c of spec.cylinders) {
    const piston = m("Piston " + c.number),
      lift = (which) => 277 - m(which + " " + c.number).position.y;
    update(c.tdc);
    close(lift("Intake"), 0);
    close(lift("Exhaust"), 0);
    const top = piston.position.y;
    update(c.tdc + Math.PI);
    close(top - piston.position.y, stroke);
    for (const [side, angle] of [
      ["Intake", 107],
      ["Exhaust", -110],
    ]) {
      update(c.tdc + 2 * Math.PI + (angle * Math.PI) / 180);
      close(lift(side), 10);
    }
  }
  cut(2, "spark");
  assert(!m("Valve gear").visible);
  if (id === "p1" || id === "supra") {
    cut(0, "turbo");
    assert(!core.visible && externals.visible);
    assert.equal(
      externals.children.filter((o) => o.visible && o.name === "Turbocharger")
        .length,
      2,
    );
  }
  cut(0);
  assert(
    top.visible &&
      core.visible &&
      m("Valve gear").visible &&
      externals.children.every((o) => o.visible),
  );
  console.log(
    id,
    n,
    "vertices checked, full 720° cycle and inspection layers passed",
  );
}
