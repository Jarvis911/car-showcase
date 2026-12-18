import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  await page.goto("http://localhost:5174/");
  const runs = await page.evaluate(async () => {
    const { course } = await import("/src/course.js");
    const { group, V, radial } = await import("/src/forge.js");
    const { east, height, forest, width } = await import("/src/route.js");
    const keys = new Set(),
      scene = group();
    const { dragon: makeDragon } = await import("/src/drake.js");
    const dragon = makeDragon(0);
    scene.add(dragon.root);
    dragon.fx = () => {};
    const tip = V();
    const camera = {
      aspect: 1.6,
      position: V(),
      lookAt() {},
      rotateZ() {},
      updateProjectionMatrix() {},
    };
    let status, finished;
    const ride = await course(
      scene,
      camera,
      keys,
      (v) => (status = v),
      () => (finished = true),
      radial(),
    );
    const world = scene.children[1],
      car = world.children[0];
    const crossings = world.children[1].children.filter(
      (o) => o.name === "Forked lightning",
    );
    if (crossings.length !== 2) throw Error("Missing storm crossings");
    const gate = world.getObjectByName("Gate of the sun");
    const panels = car.children.filter((o) =>
      o.children.some(
        (c) =>
          c.userData.fracture || c.children.some((m) => m.userData.fracture),
      ),
    );
    if (panels.length !== 14)
      throw Error("Missing chassis assemblies: " + panels.length);
    const rest = panels.map((p) => p.position.clone());
    const seal = gate.children.find((o) => o.children.length === 72);
    if (!seal) throw Error("Missing gate segments");
    const result = [];
    for (const [dt, control] of [
      [1 / 30, 0],
      [1 / 60, 1],
      [0.08, -1],
      [1 / 60, 2],
      [1 / 30, 3],
      [0.08, 4],
      [1 / 60, 5],
      [1 / 30, 6],
      [1 / 60, 7],
    ]) {
      finished = false;
      keys.clear();
      status = null;
      ride.start(
        control === 7
          ? "river"
          : control === 6
            ? "storm"
            : control === 2
              ? "fly"
              : "ride",
        dragon,
      );
      if (
        gate.visible ||
        panels.some(
          (p, j) =>
            p.position.distanceTo(rest[j]) > 1e-6 ||
            p.scale.x !== 1 ||
            p.quaternion.w !== 1,
        )
      )
        throw Error("Replay did not reset");
      let released = false,
        brokenAt = 0;
      const anchors = new Map();
      const joined = new Set();
      let air = 0,
        rolls = 0,
        prev = Infinity,
        progress = -1,
        clearance = Infinity,
        bad = 0,
        fog = 0,
        bank = 0,
        lightning = false,
        trees = false,
        descent = 0;
      const modes = new Set();
      for (let i = 0; i < Math.ceil(60 / dt) && !finished; i++) {
        if (control === 1) keys.add("Space");
        if (control === 1 || control === -1) {
          keys.add(control === 1 ? "ArrowLeft" : "ArrowRight");
          keys.add(control === 1 ? "ArrowDown" : "ArrowUp");
        }
        if (control >= 3) {
          keys.add(control === 4 ? "ArrowUp" : "ArrowDown");
          if (control === 5) keys.add("ArrowLeft");
          if (ride.roll(rolls % 2 ? 1 : -1)) {
            if (ride.roll(-1)) throw Error("Two rolls on one frame");
            rolls++;
          }
        }
        ride.frame(dt, i * dt);
        modes.add(status.mode);
        if (
          car.visible &&
          dragon.root.visible &&
          panels.every((p, j) => p.position.distanceTo(rest[j]) > 0.2)
        )
          released = true;
        if (gate.visible && seal.visible && !brokenAt)
          brokenAt = -dragon.root.position.z;
        const { x, y, z } = dragon.root.position;
        if (
          ![x, y, z, ...camera.position.toArray(), status.speed].every(
            Number.isFinite,
          ) ||
          status.progress < progress
        )
          bad++;
        progress = status.progress;
        if (status.mode === "fall" && !dragon.root.visible) {
          air += dt;
          if (car.position.y >= prev) bad++;
          prev = car.position.y;
        }
        if (status.mode === "fly") {
          if (
            Math.abs(x - east(-z)) > width(-z) + 2 ||
            Math.abs(y - height(-z)) > 23
          )
            bad++;
          for (const joint of dragon.tips) {
            joint.getWorldPosition(tip);
            clearance = Math.min(
              clearance,
              tip.y + 132 - 1.75 * Math.cos(tip.z * 0.0048),
            );
          }
          bank = Math.max(bank, Math.abs(dragon.root.rotation.z));
          fog = Math.max(fog, scene.fog.density);
          if (forest(-z) > 0.95) trees = true;
          if (
            world.children[1].children.some(
              (o) => o.name === "Lightning" && o.visible,
            )
          )
            lightning = true;
          for (const crossing of crossings) {
            if (!crossing.visible) continue;
            if (!anchors.has(crossing))
              anchors.set(crossing, crossing.position.clone());
            if (!anchors.get(crossing).equals(crossing.position))
              throw Error("Lightning moved after striking");
            const contacts = crossing.children[1];
            if (!contacts.visible) continue;
            for (const [j, arc] of contacts.children.entries()) {
              const p = arc.geometry.attributes.position;
              const start = V()
                .fromBufferAttribute(p, 0)
                .add(crossing.position);
              if (
                !p.array.every(Number.isFinite) ||
                start.distanceTo(dragon.tips[j].getWorldPosition(tip)) > 0.0001
              )
                throw Error("Arc detached from wingtip");
            }
            joined.add(crossing);
          }
          descent = Math.max(descent, -y);
        }
      }
      if ((control < 2 || (control >= 3 && control <= 5)) && !released)
        throw Error("Car did not separate during reveal");
      if (
        !(brokenAt >= 1608 && brokenAt < 1636) ||
        (control === 1) !== brokenAt < 1625
      )
        throw Error("Unexpected gate timing " + control + " " + brokenAt);
      result.push({
        brokenAt,
        released,
        dt,
        rolls,
        control,
        air,
        bad,
        finished,
        modes: [...modes],
        crossings: joined.size,
        fog,
        bank,
        lightning,
        trees,
        descent,
        clearance,
      });
    }
    keys.clear();
    for (const view of ["ignition", "gate"]) {
      ride.start(view, dragon);
      ride.frame(0.01, 0);
      const location =
        view === "gate" ? -dragon.root.position.z : -car.position.z;
      if (Math.abs(location - (view === "gate" ? 1534 : 145)) > 1)
        throw Error("Incorrect shortcut " + view);
    }
    return result;
  });
  console.table(runs);
  for (const r of runs) {
    assert.equal(r.bad, 0);
    assert.ok(r.clearance > 0);
    assert.ok(r.finished && r.lightning && r.trees);
    assert.ok(r.fog > 0.011 && r.bank > 0.1 && r.descent > 78);
    if (r.control >= 3) assert.ok(r.rolls > 12 && r.bank > 5.6);
    assert.equal(r.crossings, 2);
    if (r.control === 2 || r.control >= 6) assert.deepEqual(r.modes, ["fly"]);
    else {
      assert.deepEqual(r.modes, ["drive", "fall", "fly"]);
      assert.ok(r.air > 1.35 && r.air < 1.85);
    }
  }
} finally {
  await browser.close();
}
