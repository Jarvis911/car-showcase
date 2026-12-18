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
        bones = 0,
        skinned = 0,
        invalid = 0;
      model.root.traverse((o) => {
        if (o.isBone) bones++;
        if (!o.isMesh) return;
        if (o.isSkinnedMesh) {
          skinned++;
          const { skinIndex, skinWeight, position } = o.geometry.attributes;
          if (
            skinIndex.count !== position.count ||
            skinWeight.count !== position.count
          )
            invalid++;
          if (
            !skinIndex.array.every((index) => index < o.skeleton.bones.length)
          )
            invalid++;
          for (let j = 0; j < position.count; j++) {
            let sum = 0;
            for (let k = 0; k < 4; k++) {
              const w = skinWeight.array[4 * j + k];
              if (w < 0 || w > 1) invalid++;
              sum += w;
            }
            if (Math.abs(sum - 1) > 1e-5) invalid++;
          }
        }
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
      const point = model.root.position.clone();
      model.animate(3.75, 0, 0, false);
      let closedLids = 0;
      model.root.traverse((o) => {
        if (o.morphTargetInfluences?.[0] > 0.99) closedLids++;
      });
      let low = 1,
        high = 0;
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
          if (o.isSkinnedMesh) {
            if (o.morphTargetInfluences) {
              const amount = o.morphTargetInfluences[0];
              low = Math.min(low, amount);
              high = Math.max(high, amount);
            }
            const count = o.geometry.attributes.position.count;
            for (let j = 0; j < count; j += Math.ceil(count / 40)) {
              o.getVertexPosition(j, point);
              if (!Number.isFinite(point.lengthSq())) invalid++;
            }
          }
          if (!o.matrixWorld.elements.every(Number.isFinite)) invalid++;
        });
      }
      return {
        type,
        triangles,
        meshes,
        bones,
        skinned,
        closedLids,
        flex: high - low,
        invalid,
        ms: Math.round(performance.now() - start),
      };
    });
  });
  console.table(models);
  for (const {
    invalid,
    triangles,
    bones,
    skinned,
    closedLids,
    flex,
  } of models) {
    assert.equal(invalid, 0);
    assert.ok(triangles > 0);
    assert.equal(bones, 58);
    assert.ok(skinned >= 12);
    assert.equal(closedLids, 4);
    assert.ok(flex > 0.45);
  }
} finally {
  await browser.close();
}
