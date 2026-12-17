import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const p = await browser.newPage();
  p.on("pageerror", console.error);
  await p.goto("http://localhost:5174/");
  const scores = await p.evaluate(async () => {
    const { course } = await import("/src/course.js");
    const { V, group, radial } = await import("/src/forge.js");
    const keys = new Set(),
      scene = group();
    const dragon = {
      root: group(scene),
      glow: 0xff3200,
      animate() {},
      fx() {},
    };
    const camera = {
      aspect: 1.6,
      position: V(),
      lookAt() {},
      rotateZ() {},
      updateProjectionMatrix() {},
    };
    let result, status;
    const courseRun = await course(
      scene,
      camera,
      keys,
      (v) => (status = v),
      (r) => (result = r),
      radial(),
    );
    const scores = [];
    const goals = [
      [0, 0],
      [15, 3],
      [22, 11],
      [3, 6],
      [-18, -4],
      [-24, -12],
      [-8, 0],
      [17, 13],
      [24, 2],
      [5, -11],
      [-15, -1],
      [0, 10],
    ];
    for (const dt of [1 / 30, 1 / 60, 0.08]) {
      let ring = 0,
        stages = new Set();
      result = null;
      status = null;
      courseRun.start("ride", dragon);
      for (let i = 0; i < Math.ceil(60 / dt) && !result; i++) {
        keys.clear();
        keys.add("Space");
        const { x, y, z } = dragon.root.position;
        if (status?.mode === "fly" && -z > 500 + 100 * ring) ring++;
        if (status?.mode === "fly" && ring < 12) {
          const [tx, ty] = goals[ring];
          if (Math.abs(tx - x) > 2)
            keys.add(tx > x ? "ArrowRight" : "ArrowLeft");
          if (Math.abs(ty - 30 - y) > 2)
            keys.add(ty - 30 > y ? "ArrowUp" : "ArrowDown");
        }
        courseRun.frame(dt, i * dt);
        stages.add(status.mode);
      }
      scores.push({ dt, result, stages: [...stages] });
    }
    return scores;
  });
  console.log(scores);
  for (const score of scores) {
    assert.deepEqual(score.result, { rings: 12, crystals: 6 });
    assert.deepEqual(score.stages, ["drive", "fall", "fly"]);
  }
} finally {
  await browser.close();
}
