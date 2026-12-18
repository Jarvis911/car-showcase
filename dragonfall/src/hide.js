import * as T from "three";

// Approximate local occlusion in the rest pose. Sample the space above each
// scale, never below it. Bake once into vertex colors so it travels with the skin.
export function cavity(root, materials) {
  root.updateMatrixWorld(true);
  const parts = [],
    bounds = new T.Box3();
  const { hide, ridge, metal, bronze, horn, ivory } = materials;
  const hard = new Set([hide, ridge, metal, bronze, horn, ivory]);
  const point = new T.Vector3(),
    n = point.clone(),
    normal = new T.Matrix3();
  root.traverse((o) => {
    if (!o.isMesh || !hard.has(o.material)) return;
    const geo = o.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    bounds.union(geo.boundingBox.clone().applyMatrix4(o.matrixWorld));
    parts.push(o);
    o.material.vertexColors = true;
  });
  // Allocate a finer field around the orbital ridges and muzzle.
  const grids = [
    [0.065, bounds],
    [
      0.023,
      new T.Box3(
        new T.Vector3(-1.3, 0.26, -5.7),
        new T.Vector3(1.3, 2.3, -2.7),
      ),
    ],
  ].map(([step, box]) => {
    const min = box.min.clone().addScalar(-step * 7);
    const dims = box
      .getSize(new T.Vector3())
      .divideScalar(step)
      .ceil()
      .addScalar(15);
    const row = dims.x,
      layer = dims.x * dims.y;
    const cells = new Uint8Array(layer * dims.z);
    function index(p) {
      return (
        Math.floor((p.x - min.x) / step) +
        row * Math.floor((p.y - min.y) / step) +
        layer * Math.floor((p.z - min.z) / step)
      );
    }
    return { cells, box, row, layer, index };
  });
  for (const o of parts) {
    const { position } = o.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
      grids[0].cells[grids[0].index(point)] = 1;
      if (grids[1].box.containsPoint(point))
        grids[1].cells[grids[1].index(point)] = 1;
    }
  }
  for (const o of parts) {
    const { position, normal: dir } = o.geometry.attributes;
    normal.getNormalMatrix(o.matrixWorld);
    const color = new Uint8Array(3 * position.count);
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
      n.fromBufferAttribute(dir, i).applyNormalMatrix(normal);
      const grid = grids[1].box.containsPoint(point) ? grids[1] : grids[0];
      const { row, layer, cells } = grid;
      const origin = grid.index(point);
      let blocked = 0;
      for (let r = 2; r <= 5; r++) {
        const k =
          origin +
          Math.round(n.x * r) +
          row * Math.round(n.y * r) +
          layer * Math.round(n.z * r);
        const h = r >> 1;
        blocked +=
          (2 * cells[k] +
            cells[k + h] +
            cells[k - h] +
            cells[k + h * row] +
            cells[k - h * row] +
            cells[k + h * layer] +
            cells[k - h * layer]) *
          (6 - r);
      }
      const v = Math.max(0.32, 1 - blocked * 0.013);
      color[3 * i] = 255 * (0.06 + 0.94 * v);
      color[3 * i + 1] = 255 * v;
      color[3 * i + 2] = 255 * v;
    }
    o.geometry.setAttribute(
      "color",
      new T.Uint8BufferAttribute(color, 3, true),
    );
  }
}
