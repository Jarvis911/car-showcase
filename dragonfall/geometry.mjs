import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage();
  await p.goto("http://localhost:5174/");
  const models = await p.evaluate(async () => {
    const { dragon } = await import("/src/drake.js");
    return [0, 1, 2].map((type) => {
      const start = performance.now(),
        model = dragon(type);
      let triangles = 0,
        meshes = 0,
        invalid = 0;
      model.root.traverse((o) => {
        if (!o.isMesh) return;
        const geo = o.geometry;
        triangles += (geo.index?.count || geo.attributes.position.count) / 3;
        meshes++;
        for (const a of Object.values(geo.attributes)) {
          if (!a.array.every(Number.isFinite)) invalid++;
        }
        if (
          geo.index &&
          !geo.index.array.every((i) => i < geo.attributes.position.count)
        )
          invalid++;
      });
      for (let i = 0; i < 36; i++) {
        model.animate(
          i * 0.21,
          i % 2,
          i % 3 === 0 ? 1 : 0,
          i % 4 === 0,
          Math.sin(i),
        );
        model.root.updateMatrixWorld(true);
        model.root.traverse((o) => {
          if (!o.matrixWorld.elements.every(Number.isFinite)) invalid++;
        });
      }
      return {
        type,
        triangles,
        meshes,
        invalid,
        ms: Math.round(performance.now() - start),
      };
    });
  });
  console.table(models);
  for (const { invalid, triangles } of models) {
    assert.equal(invalid, 0);
    assert.ok(triangles > 0);
  }
} finally {
  await browser.close();
}
