import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage();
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
    const result = [];
    for (const [dt, control] of [
      [1 / 30, 0],
      [1 / 60, 1],
      [0.08, -1],
      [1 / 60, 2],
    ]) {
      finished = false;
      keys.clear();
      status = null;
      ride.start(control === 2 ? "fly" : "ride", dragon);
      let air = 0,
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
        ride.frame(dt, i * dt);
        modes.add(status.mode);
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
          descent = Math.max(descent, -y);
        }
      }
      result.push({
        dt,
        control,
        air,
        bad,
        finished,
        modes: [...modes],
        fog,
        bank,
        lightning,
        trees,
        descent,
        clearance,
      });
    }
    return result;
  });
  console.table(runs);
  for (const r of runs) {
    assert.equal(r.bad, 0);
    assert.ok(r.clearance > 0);
    assert.ok(r.finished && r.lightning && r.trees);
    assert.ok(r.fog > 0.011 && r.bank > 0.1 && r.descent > 78);
    if (r.control === 2) assert.deepEqual(r.modes, ["fly"]);
    else {
      assert.deepEqual(r.modes, ["drive", "fall", "fly"]);
      assert.ok(r.air > 1.35 && r.air < 1.85);
    }
  }
} finally {
  await browser.close();
}
