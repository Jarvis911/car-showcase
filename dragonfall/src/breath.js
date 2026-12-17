import * as T from "three";
import { group } from "./forge";

// A turbulent jet, with a second, cooler population of ballistic fragments.
// Draw the entire plume in two instanced batches instead of one call per sprite.
export function breathFX(d, map) {
  const g = group(d.head, 0, -0.464, -0.79);
  const light = new T.PointLight(d.glow, 8, 4),
    throat = new T.PointLight(d.glow, 0.25, 1.74);
  g.add(light);
  d.head.add(throat);
  throat.position.set(0, -0.226, -0.68);
  const ice = d.type === 1,
    storm = d.type === 2;
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  material.forceSinglePass = true;
  const n = 137,
    cloud = new T.InstancedMesh(new T.PlaneGeometry(), material, n);
  const particles = new T.InstancedMesh(
    ice ? new T.OctahedronGeometry() : new T.SphereGeometry(1, 5, 3),
    new T.MeshBasicMaterial({
      color: ice ? 0xd8ffff : 0xffb432,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    84,
  );
  particles.frustumCulled = cloud.frustumCulled = false;
  g.add(cloud, particles);
  const o = new T.Object3D(),
    color = new T.Color(d.glow);
  // Align the jet with the head so it follows the open jaw at every camera angle.
  for (let i = 0; i < n; i++) {
    const c = color.clone();
    if (i % 5 === 0) c.set(ice ? 0xeaffff : storm ? 0xffefc9 : 0xffdf56);
    if (i % 3 === 0 && !ice && !storm) c.set(0xff3005);
    cloud.setColorAt(i, c.multiplyScalar(storm ? 0.15 : 0.48));
  }
  let bolts;
  if (storm) {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(3 * 2 * 96 * 4), 3),
    );
    bolts = new T.LineSegments(
      geo,
      new T.LineBasicMaterial({
        color: 0xffedba,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    bolts.frustumCulled = false;
    g.add(bolts);
  }
  return (t, power, flight) => {
    throat.intensity = 0.056 + 0.023 * Math.sin(t * 4.7) + 0.76 * power;
    g.visible = power > 0.03;
    if (!g.visible) return;
    const L = (flight ? 42 : 8) * power,
      R = (flight ? 2.76 : 1) * power;
    const lift = flight ? 0.21 : 0.056;
    light.intensity = power * (5.6 + Math.sin(t * 22) * 1.26);
    for (let i = 0; i < n; i++) {
      const u = (i / n + t * (1.34 + 0.21 * (i % 4))) % 1;
      const z = L * u,
        a = i * 14.51 + t * (i % 2 ? 1 : -1) + u * 7;
      const r = (i % 3 ? 0.246 : 0.712) * (u + 0.067) * R;
      o.position.set(r * Math.sin(a), r * Math.cos(a) + z * lift, -z);
      o.rotation.set(-1.45, 0.31, a, "ZXY");
      const w = (0.629 + u * 2.45) * R * (i % 3 ? 1 : 0.53) * (1 - u ** 4);
      o.scale.set(w, w * 1.27, w);
      o.updateMatrix();
      cloud.setMatrixAt(i, o.matrix);
    }
    cloud.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < particles.count; i++) {
      const u = (i / particles.count + t * (0.74 + (i % 4) * 0.132)) % 1,
        a = i * 2.4 + u * 0.75,
        z = u * L;
      const r = R * (0.47 + (1.2 * (i % 7)) / 7) * (u + 0.03);
      o.position.set(
        r * Math.cos(a),
        r * Math.sin(a) + z * lift + (ice ? -0.16 : 0.17) * u * u,
        -z,
      );
      o.rotation.set(a * 0.04, Math.sin(a) * 0.22, t + i);
      const w = R * (ice ? 0.031 : 0.009) * Math.sin(u * Math.PI);
      o.scale.set(w, w, w * (3 + (i % 5)));
      o.updateMatrix();
      particles.setMatrixAt(i, o.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
    if (bolts) {
      const p = bolts.geometry.attributes.position;
      for (let j = 0; j < 4; j++) {
        let x = 0,
          y = 0,
          z = 0;
        for (let i = 0; i < 96; i++) {
          const index = (j * 96 + i) * 2,
            u = (i + 1) / 96,
            k = Math.floor(t * 23) + j * 80;
          const a = k + u * 15,
            r = R * (0.025 + u * (j === 0 ? 0.175 : 0.629));
          p.setXYZ(index, x, y, z);
          x =
            r *
            (Math.sin(a + Math.cos(i * 3.77 + k) * 0.58) +
              0.36 * Math.sin(i * 1.33));
          z = -L * u;
          y = -z * lift + r * (Math.cos(a) + 0.26 * Math.sin(i * 3.16 + k));
          p.setXYZ(index + 1, x, y, z);
        }
      }
      p.needsUpdate = true;
    }
  };
}
