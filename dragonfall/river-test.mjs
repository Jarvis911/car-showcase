import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.goto("http://localhost:5174/");
  const results = await page.evaluate(async () => {
    const { course } = await import("/src/course.js");
    const { dragon } = await import("/src/drake.js");
    const { group, radial, V } = await import("/src/forge.js");
    const { waterCenter, waterLevel } = await import("/src/skim.js");
    const keys = new Set();
    const scene = group();
    const camera = {
      position: V(),
      aspect: 1.6,
      lookAt() {},
      rotateZ() {},
      updateProjectionMatrix() {},
    };
    const trip = await course(
      scene,
      camera,
      keys,
      () => {},
      () => {},
      radial(),
    );
    const wake = scene.getObjectByName("Fin spray");
    const vapor = scene.getObjectByName("River vapor");
    const flock = scene.getObjectByName("Cranes");
    const rows = [];
    for (let type = 0; type < 3; type++) {
      const model = dragon(type);
      model.fx = () => {};
      scene.add(model.root);
      for (const [key, dt] of [
        ["", 1 / 60],
        ["ArrowDown", 1 / 60],
        ["ArrowUp", 1 / 60],
        ["ArrowLeft", 1 / 30],
        ["", 0.08],
        ["Space", 1 / 60],
      ]) {
        keys.clear();
        if (key) keys.add(key);
        trip.start("river", model);
        if (wake.visible || vapor.visible)
          throw Error("Stale effects after restart");
        let skim = 0,
          jet = 0,
          cranes = false;
        for (let t = 0; t < 5.4; t += dt) {
          trip.frame(dt, t);
          if (flock.visible) {
            if (!flock.instanceMatrix.array.every(Number.isFinite))
              throw Error("Invalid crane pose");
            cranes = true;
          }
          const point = wake.material.uniforms.track.value[0];
          if (wake.visible && point.w > 0.02) {
            const fin = model.trailPoint(0);
            if (
              Math.abs(point.x - fin.x) > 0.001 ||
              Math.abs(point.y - fin.z) > 0.001 ||
              fin.y > waterLevel(-fin.z) + 0.12
            )
              throw Error("Detached spray");
            skim += dt;
          }
          if (vapor.visible) {
            const hit = vapor.material.uniforms.strike.value[0];
            if (
              Math.abs(hit.x - waterCenter(-hit.y)) > 8 ||
              vapor.material.uniforms.element.value !== type
            )
              throw Error("Incorrect breath impact");
            jet += dt;
          }
        }
        if (wake.visible || vapor.visible)
          throw Error("Wake did not dissipate");
        rows.push({ type, key, dt, skim, jet, cranes });
      }
      scene.remove(model.root);
    }
    return rows;
  });
  console.table(results);
  for (const row of results) {
    assert(row.cranes);
    if (row.key === "ArrowUp" || row.key === "ArrowLeft")
      assert.equal(row.skim, 0);
    else assert(row.skim > 0.35);
    if (row.key === "ArrowDown")
      assert(
        row.skim >
          results.find((r) => r.type === row.type && !r.key && r.dt === row.dt)
            .skim,
      );
    if (row.key === "Space") assert(row.jet > 0.25);
    else assert.equal(row.jet, 0);
  }
} finally {
  await browser.close();
}
