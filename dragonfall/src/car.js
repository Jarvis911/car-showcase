import { asset } from "./forge";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
export async function car(scene, progress) {
  const { scene: root } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(asset("rs.glb"), progress);
  scene.add(root);
  const meshes = {},
    materials = {},
    parts = {};
  root.traverse((o) => {
    if (!o.isMesh) return;
    const i = +o.name.slice(1),
      m = +o.material.name.slice(1);
    meshes[i] = o;
    if (!materials[m]) {
      const mat = m === 1 ? new T.MeshPhysicalMaterial() : o.material.clone();
      if (m === 1) {
        // Preserve the body's vertex occlusion and the physical clearcoat shader.
        mat.vertexColors = o.material.vertexColors;
        mat.side = o.material.side;
        mat.clearcoat = 0.48;
        mat.clearcoatRoughness = 0.16;
      }
      materials[m] = mat;
      mat.metalness = 0.06;
      mat.roughness = 0.56;
      if (!mat.map) mat.color.multiplyScalar(0.6);
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <color_fragment>", "")
          .replace(
            "#include <opaque_fragment>",
            "outgoingLight *= vColor.rgb;\n#include <opaque_fragment>",
          );
      };
    }
    o.material = materials[m];
  });
  const finish = (ids, color, metalness, roughness, opacity = 1) => {
    for (const id of ids) {
      const mat = materials[id];
      if (!mat) continue;
      mat.color.set(color);
      mat.metalness = metalness;
      mat.roughness = roughness;
      mat.opacity = opacity;
      mat.transparent = opacity < 1;
      mat.depthWrite = opacity === 1;
      mat.forceSinglePass = true;
    }
  };
  finish([1], 0xa6a6a8, 0.81, 0.235);
  finish([0, 16, 48, 83], 0x141519, 0.35, 0.34);
  finish([2, 8, 15, 26, 64, 86], 0x939599, 0.9, 0.23);
  finish([28], 0x242427, 0.83, 0.29);
  finish([27], 0x212226, 0.72, 0.26);
  const rimShader = materials[28].onBeforeCompile;
  materials[28].onBeforeCompile = (shader) => {
    rimShader(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      "outgoingLight *= vColor.rgb;",
      "outgoingLight *= vColor.rgb * 0.55;",
    );
  };
  materials[28].color.set(0x303136);
  materials[28].metalness = 0.88;
  finish([3, 10, 17], 0x4a4a4b, 0.46, 0.33);
  finish([84], 0x212123, 0.03, 0.69);
  finish([85], 0xa09c94, 0.69, 0.46);
  finish([87, 39, 49, 56, 79, 81], 0xd5071c, 0.38, 0.28);
  finish([29, 32], 0x53555a, 0.65, 0.41);
  finish([6, 71], 0x15141a, 0.47, 0.15, 0.42);
  finish([44], 0x0b0e12, 0.57, 0.17, 0.88);
  finish([45, 43, 75], 0x141518, 0.2, 0.25, 0.08);
  finish([73, 9, 72], 0xa0000b, 0.45, 0.18);
  finish([76, 77], 0xa2a5aa, 0.94, 0.22);
  finish([30], 0x303033, 0.93, 0.18);
  finish([4], 0x272728, 0.45, 0.37);
  for (const i of [205, 220, 221, 168]) {
    const mat = (meshes[i].material = materials[44].clone());
    mat.opacity = i === 205 ? 0.36 : 0.19;
  }
  for (const i of [1, 222, 225]) meshes[i].material = materials[0];
  meshes[10].material = materials[1];
  meshes[27].material = materials[2];
  root.rotation.y = Math.PI;
  root.position.y = -0.63;
  for (const id of [72, 73]) {
    materials[id].emissive.set(0xff0000);
    materials[id].emissiveIntensity = 1.36;
  }
  const wheels = [];
  for (const s of [-1, 1])
    for (const front of [false, true]) {
      const ids =
        s === 1
          ? front
            ? [75, 76, 265]
            : [270, 271, 272]
          : front
            ? [277, 278, 279]
            : [284, 285, 286];
      const group = new T.Group();
      root.add(group);
      group.position.set(0.77 * s, 0.354, front ? 1.24 : -1.211);
      ids.forEach((id) => group.attach(meshes[id]));
      wheels.push(group);
    }
  return (d) => wheels.forEach((w) => (w.rotation.x = d / 0.35));
}
