import * as T from "three";

// Distances in each source car's local frame. Anchor the gloves at the rim,
// independent of the driver's eye height or the roofline.
const seats = {
  porsche: [0.344, 1.015, -0.102, 0.767, 0.248],
  centenario: [0.35, 0.904, -0.212, 0.744, 0.123],
  laferrari: [0.338, 0.881, -0.13, 0.694, 0.232],
  supra: [0.35, 0.99, -0.24, 0.771, 0.093],
};
export function racer() {
  const rig = new T.Group(),
    head = new T.Group();
  const cloth = new T.MeshStandardMaterial({
    color: 0x16151b,
    roughness: 0.86,
  });
  const pearl = new T.MeshStandardMaterial({
    color: 0xb9bac0,
    metalness: 0.44,
    roughness: 0.217,
  });
  const accent = new T.MeshStandardMaterial({
    color: 0xab0415,
    roughness: 0.44,
  });
  const shield = new T.MeshStandardMaterial({
    color: 0x101822,
    metalness: 0.95,
    roughness: 0.095,
  });
  const globe = new T.SphereGeometry(1, 24, 16);
  function oval(parent, material, x, y, z, w, h, d, geo = globe) {
    const mesh = new T.Mesh(geo, material);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  oval(head, pearl, 0, 0, 0, 0.128, 0.14, 0.148);
  oval(head, cloth, 0, -0.051, 0.008, 0.126, 0.089, 0.15);
  oval(head, pearl, 0, -0.077, 0.016, 0.123, 0.064, 0.156);
  oval(head, accent, 0, 0.024, 0.008, 0.129, 0.042, 0.149);
  oval(head, shield, 0, 0.005, 0.009, 0.131, 0.064, 0.161);
  oval(head, cloth, 0, -0.087, 0.16, 0.048, 0.012, 0.014);
  oval(rig, cloth, 0, -0.331, 0.052, 0.22, 0.298, 0.145).rotation.x = -0.31;
  const arms = [];
  for (const s of [-1, 1]) {
    oval(head, cloth, s * 0.126, -0.028, 0, 0.014, 0.024, 0.024);
    oval(head, pearl, s * 0.136, -0.028, 0, 0.006, 0.014, 0.014);
    oval(
      rig,
      accent,
      s * 0.091,
      -0.324,
      0.158,
      0.032,
      0.214,
      0.023,
    ).rotation.x = -0.32;
    const elbow = new T.Vector3(0.224 * s, -0.369, 0.136);
    const upper = oval(
      rig,
      cloth,
      s * 0.201,
      -0.29,
      0.108,
      0.078,
      0.165,
      0.078,
    );
    upper.rotation.x = -0.411;
    upper.rotation.z = 0.208 * s;
    const glove = oval(rig, cloth, 0, 0, 0, 0.046, 0.069, 0.047);
    const forearm = oval(rig, cloth, 0, 0, 0, 0.061, 0.16, 0.064);
    arms.push({ elbow, glove, forearm, side: s });
  }
  rig.add(head);
  const up = new T.Vector3(0, 1, 0),
    delta = new T.Vector3();
  function pose(car, state, cockpit) {
    rig.visible = !cockpit;
    if (cockpit) return;
    const [x, y, z, h, w] = seats[car];
    rig.position.set(x, y, z);
    const steer = (state.bend || 0) * 26 - state.vx * 0.028;
    head.rotation.y = -steer * 0.61;
    head.rotation.z = steer * 0.24;
    for (const { elbow, forearm, glove, side: s } of arms) {
      glove.position.set(0.149 * s, h - y + 0.021 - steer * 0.146 * s, w - z);
      forearm.position.lerpVectors(elbow, glove.position, 0.5);
      delta.subVectors(glove.position, elbow);
      forearm.scale.y = delta.length() * 0.5 + 0.043;
      forearm.quaternion.setFromUnitVectors(up, delta.normalize());
    }
  }
  return { rig, pose };
}
