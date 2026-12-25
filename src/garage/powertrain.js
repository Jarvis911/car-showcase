import { finishGLSL } from "../engine/finish.js";
import { mountBolts } from "../engine/fasteners.js";
import { camDrive } from "../engine/cam-drive.js";
import { discharge } from "../engine/discharge.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { assembly } from "./motor/assembly.js";
import { inscription } from "./hardware.js";

const baked = {
  laferrari: "/tour/laferrari.ao",
  supra: "/tour/supra.ao",
  centenario: "/tour/centenario.ao",
  p1: "/tour/p1.ao",
};

// Pack the static material properties into vertex attributes, so each
// moving part needs just one draw call, plus separate hardware instances.
function surface() {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 1,
    roughness: 1,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec3 finish; attribute vec2 braid; varying vec2 braidUV; attribute float cavity; varying vec4 details; varying vec3 mm;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
   braidUV=braid;
   mm=position;
   details=vec4(finish,cavity);`,
      );
    shader.fragmentShader =
      finishGLSL +
      "varying vec4 details;varying vec3 mm;\n" +
      shader.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
     roughnessFactor=details.y;
     float microHeight=machineFinish(mm,floor(details.z*5.+.01),details.w,diffuseColor.rgb,roughnessFactor);`,
        )
        .replace(
          "#include <metalnessmap_fragment>",
          `#include <metalnessmap_fragment>
     metalnessFactor=details.x;`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
  normal=toolingNormal(normal,-vViewPosition,microHeight);`,
        )
        .replace(
          "#include <opaque_fragment>",
          `outgoingLight*=details.w;
     #include <opaque_fragment>`,
        );
  };
  return mat;
}
function shade(parts, ao) {
  let offset = 0;
  const parents = new Set(),
    mat = surface();
  for (const part of parts)
    part.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry,
        n = g.attributes.position.count,
        m = o.material;
      const color = new Uint16Array(n * 3),
        finish = new Uint8Array(n * 3);
      const c = m.color.toArray().map((x) => x * 65535);
      const properties = [
        m.metalness * 255,
        m.roughness * 255,
        m.name === "carbon" ? 153 : (m.userData.kind || 0) * 51,
      ];
      for (let j = 0; j < n; j++) {
        color.set(c, j * 3);
        finish.set(properties, j * 3);
      }
      g.setAttribute("color", new T.BufferAttribute(color, 3, true));
      g.setAttribute("finish", new T.BufferAttribute(finish, 3, true));
      g.attributes.cavity.array.set(ao.subarray(offset, offset + n));
      offset += n;
      parents.add(o.parent);
    });
  if (ao.length !== offset) throw Error("Engine occlusion needs to be rebaked");
  for (const group of parents) {
    const meshes = group.children.filter((o) => o.isMesh);
    const combined = mergeGeometries(meshes.map((o) => o.geometry));
    group.remove(...meshes);
    group.add(new T.Mesh(combined, mat));
  }
}
export async function powertrain(parent, id) {
  const response = await fetch(baked[id]);
  if (!response.ok) throw Error("Engine material file unavailable");
  const ao = new Uint8Array(await response.arrayBuffer()),
    engine = assembly(id);
  shade(engine.parts, ao);
  mountBolts(engine.root);
  const { root, spec } = engine;
  const top = engine.top.getObjectByName("Intake manifold");
  const { inline, lambo, p1 } = spec;
  if (inline) {
    inscription(top, "TOYOTA   3000", 0, 402, 42, 113, 24, "#d3d2ca");
    inscription(top, "TWIN TURBO", 0, 402, -103, 114, 20, "#d3d2ca");
    const badge = inscription(top, "ETCS", -210, 374, 140, 38, 16);
    badge.rotation.z = 0;
  } else
    for (const s of [-1, 1]) {
      const label = inscription(
        top,
        p1 ? "McLaren" : lambo ? "Lamborghini" : "Ferrari",
        s * (p1 ? 88 : 92),
        p1 ? 421 : lambo ? 478 : 472,
        p1 ? 22 : 0,
        p1 ? 191 : 276,
        46,
      );
      if (s < 0) label.rotation.z *= -1;
    }
  // Geometry in mm. The garage rigs and camera use metres.
  const holder = new T.Group();
  parent.add(holder);
  holder.add(root);
  root.scale.setScalar(0.001);
  const drive = camDrive(engine.core, spec);
  drive.root.visible = false;
  let current = 0;
  const arcs = discharge(
    spec.cylinders.map((c) => ({
      parent: engine.core.getObjectByName("Bank " + c.bank),
      position: [0, 219.5, c.z],
      tdc: c.tdc,
    })),
  );
  arcs(0);
  return {
    ...engine,
    root: holder,
    cut(layer, inspection) {
      engine.cut(layer, inspection);
      drive.root.visible = layer === 2 && inspection !== "spark";
      if (drive.root.visible) drive.seek(current);
    },
    testStand(angle, throttle, cut) {
      engine.update(angle);
      if (cut) {
        drive.seek(angle);
        arcs(angle);
      }
    },
    update(angle) {
      current = angle;
      if (drive.root.visible) drive.seek(current);
      engine.update(angle);
      arcs(angle);
    },
  };
}
