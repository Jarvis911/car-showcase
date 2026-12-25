// Stream positions, normals and triangle indices for the offline occlusion bake.
import { assembly } from "../src/engine/assembly.js";
import { assemblies } from "../src/bays/assembly.js";
import { assembly as garage } from "../src/garage/motor/assembly.js";
function getParts() {
  if (process.argv.includes("--garage"))
    return garage(process.argv.at(-1)).parts;
  if (process.argv.includes("--bays")) {
    const { groups, fuse } = assemblies();
    fuse.rotation.x = -1.26;
    return groups;
  }
  const { base, plenum, cover, core } = assembly();
  // Bake the open intake with the upper plenum removed. The plenum is
  // the first child of the cover, so the packed byte order stays identical.
  if (cover.children[0] !== plenum) throw Error("Unexpected intake order");
  cover.remove(plenum);
  return [base, plenum, cover, core];
}
for (const part of getParts()) {
  part.updateMatrixWorld();
  part.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const n = g.attributes.position.count;
    // Linear reflectance for the first diffuse hit. Rough metals return a
    // small part of their specular lobe into the surrounding hemisphere.
    const { r, g: green, b } = o.material.color;
    const y = 0.2126 * r + 0.7152 * green + 0.0722 * b;
    const reflectance = Math.min(
      0.84,
      y * (1 - 0.58 * (o.material.metalness || 0)),
    );
    for (const data of [
      new Uint32Array([n, g.index.count]),
      new Float32Array([reflectance]),
      g.attributes.position.array,
      g.attributes.normal.array,
      new Uint32Array(g.index.array),
    ])
      process.stdout.write(Buffer.from(data.buffer));
  });
  process.stdout.write(Buffer.alloc(8));
}
