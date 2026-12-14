// Stream positions, normals and triangle indices for the offline occlusion bake.
import { assembly } from "../src/engine/assembly.js";
const { group, base, cover, core } = assembly();
group.updateMatrixWorld();
for (const part of [base, cover, core]) {
  part.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const n = g.attributes.position.count;
    for (const data of [
      new Uint32Array([n, g.index.count]),
      g.attributes.position.array,
      g.attributes.normal.array,
      new Uint32Array(g.index.array),
    ])
      process.stdout.write(Buffer.from(data.buffer));
  });
  process.stdout.write(Buffer.alloc(8));
}
