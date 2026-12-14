import { stopwatch } from "./chrono";
import { finishes } from "./finishes";
import { dashboard } from "./cockpit";
import { mechanics } from "./mechanics";
import { livery } from "./livery";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { shadow, lightSpill } from "./studio";
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => i + a);
export async function car(scene, progress) {
  const { scene: root } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("/rs.glb", progress);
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
  const bulbs = [];
  const halo = document.createElement("canvas");
  halo.width = halo.height = 128;
  const ctx = halo.getContext("2d"),
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [stop, opacity] of [
    [0, 1],
    [0.12, 0.9],
    [0.22, 0.41],
    [0.5, 0.13],
    [1, 0],
  ])
    gradient.addColorStop(stop, "rgba(210,235,255," + opacity + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const glow = new T.SpriteMaterial({
    map: new T.CanvasTexture(halo),
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  for (const side of [-1, 1]) {
    const bulb = new T.Sprite(glow);
    bulb.position.set(side * 0.7, 0.685, 1.776);
    bulb.scale.setScalar(0.455);
    root.add(bulb);
    bulbs.push(
      bulb,
      lightSpill(root, side, true),
      lightSpill(root, side, false),
    );
  }
  const lights = (on) => {
    bulbs.forEach((o) => (o.visible = on));
    materials[72].emissive.set(on ? 0xff0910 : 0xb00009);
    materials[73].emissive.set(on ? 0xed0010 : 0x450004);
    materials[77].emissive.set(on ? 0xf1ffff : 0);
    for (const i of [214, 218, 36]) {
      const mat = (meshes[i].material =
        meshes[i].material === materials[2]
          ? materials[2].clone()
          : meshes[i].material);
      mat.emissive.set(on ? 0xe3f6ff : 0);
    }
  };
  lights(false);
  function group(name, ids, pivot = [0, 0, 0], parent = root, pitch = 0) {
    const obj = (parts[name] = new T.Group());
    parent.add(obj);
    obj.position.set(...pivot);
    // Align the local spin axis before preserving the imported world transforms.
    obj.rotation.x = pitch;
    obj.userData.part = name;
    ids.forEach((i) => obj.attach(meshes[i]));
    return obj;
  }
  meshes[262].material = materials[44].clone();
  group("steering", range(136, 142), [0.3438, 0.7651, 0.2589], root, 0.379);
  group("tach", [125, 126], [0.3447, 0.811, 0.442], root, 0.16);
  parts.tach.rotation.x = 0.11;
  parts.tach.position.z = 0.438;
  group("hood", range(6, 10), [0, 0.86, 0.84]);
  group("wing", range(0, 3), [0, 1.17, -1.87]);
  group("deck", [...range(17, 23), 37, 70, 71], [0, 0.92, -1.64]);
  parts.deck.attach(parts.wing);
  for (const s of [1, -1]) {
    const left = s === 1;
    const door = group(
      left ? "driver" : "passenger",
      left
        ? [41, 42, 43, 44, 175, ...range(183, 193), 222, 223, 224]
        : [45, 46, 47, 48, 177, ...range(194, 204), 225, 226, 227],
      [s * 0.814, 0.61, 0.625],
    );
    group(
      left ? "glassL" : "glassR",
      left ? [179, 180] : [181, 182],
      [0, 0, 0],
      door,
    );
    for (const front of [true, false]) {
      const id = (front ? "front" : "rear") + (left ? "L" : "R");
      const z = front ? 1.24 : -1.211;
      const wheel = group(
        id,
        left
          ? front
            ? [75, 76, 265]
            : [270, 271, 272]
          : front
            ? [277, 278, 279]
            : [284, 285, 286],
        [0.77 * s, 0.354, z],
      );
      const base = front ? (left ? 266 : 280) : left ? 273 : 287;
      group("brake" + id, range(base, base + 3), [s * 0.77, 0.354, z]);
      shadow(wheel, 0.82, 0.78, 0.95).position.y = -0.352;
      shadow(wheel, 0.62, 0.44, 0.98, 4).position.y = -0.352;
    }
  }
  shadow(scene, 4.35, 7.95, 0.29);
  shadow(scene, 2.95, 6.8, 0.67, 4);
  shadow(scene, 2.45, 5.82, 0.98, 5);
  await livery({ meshes, materials, root });
  finishes(meshes);
  return {
    root,
    parts,
    materials,
    meshes,
    lights,
    timer: stopwatch(root, parts),
    dashboard: dashboard({ root, meshes, parts }),
    fans: mechanics({ root, parts, meshes }),
  };
}
