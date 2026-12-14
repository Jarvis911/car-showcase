import { assemblies } from "./assembly.js";
import { markings } from "./markings.js";
import ao from "./shading.ao?url&inline";
import * as T from "three";
import { applyShading, kit, up } from "../engine/parts.js";
import { sides } from "./hardware.js";

// Retain the exterior and its baked shading. Only remove the original low-detail
// engine tray inside the opening, on the shared trim, cowl and underbody meshes.
function deckOpening(meshes) {
  const swaps = [49, 51, 57, 69, 77, 146].map((id) => {
    const mesh = meshes[id],
      old = mesh.material,
      open = old.clone();
    open.customProgramCacheKey = () => "rear-opening";
    open.onBeforeCompile = (shader) => {
      old.onBeforeCompile(shader);
      shader.vertexShader =
        "varying vec3 bayPoint;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n bayPoint = (modelMatrix * vec4(position,1.)).xyz;",
        );
      shader.fragmentShader =
        "varying vec3 bayPoint;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
        if(abs(bayPoint.x)<.467 && bayPoint.z < -1.697 && bayPoint.z > -2.104 && bayPoint.y > .39) discard;`,
        );
    };
    return { mesh, old, open };
  });
  let last = false;
  return (visible) => {
    if (visible === last) return;
    last = visible;
    for (const { mesh, old, open } of swaps)
      mesh.material = visible ? open : old;
  };
}

// Two sliding sections follow the actual hinge, including during reversals.
function strut(body, lid, anchor, end, m, radius) {
  const section = new T.Group();
  body.add(section);
  section.position.fromArray(anchor);
  const k = kit(section, m);
  k.cyl(m.chrome, [0, 0.5, 0], radius * 0.58, 1);
  k.cyl(m.black, [0, 0.27, 0], radius, 0.54);
  k.cyl(m.steel, [0, 0.534, 0], radius * 1.13, 0.02);
  k.cyl(m.iron, [0, 0.995, 0], radius * 1.21, 0.04);
  k.finish();
  const dir = new T.Vector3(),
    y = new T.Vector3(...up);
  return () => {
    dir
      .fromArray(end)
      .applyEuler(lid.rotation)
      .add(lid.position)
      .multiplyScalar(1000)
      .sub(section.position);
    section.scale.y = dir.length();
    section.quaternion.setFromUnitVectors(y, dir.normalize());
  };
}

export function bays({ root, parts, meshes }, fans) {
  const {
    m,
    front,
    hood,
    rear: body,
    deck: lid,
    fuse,
    groups,
    fans: rotors,
  } = assemblies();
  applyShading(groups, ao);
  markings(front, fuse);
  for (const g of groups) g.scale.setScalar(0.001);
  root.add(front, body);
  parts.hood.add(hood);
  parts.deck.add(lid);
  parts.cooling = front;
  front.userData.part = "hood";
  parts.fansRear = body;
  parts.fuse = fuse;
  fans.push(...rotors);
  const lifts = sides.map((s) =>
    strut(
      front,
      parts.hood,
      [s * 493, 787, 1323],
      [s * 0.45, -0.082, 0.518],
      m,
      9,
    ),
  );
  const cut = deckOpening(meshes);
  const rods = sides.map((s) =>
    strut(
      body,
      parts.deck,
      [s * 408, 826, -1753],
      [s * 0.39, -0.09, -0.25],
      m,
      12,
    ),
  );
  parts.updateBays = () => {
    front.visible = hood.visible = parts.hood.rotation.x < -0.045;
    if (front.visible) lifts.forEach((update) => update());
    const rear = parts.deck.rotation.x > 0.095;
    cut(rear);
    body.visible = lid.visible = rear;
    if (rear) rods.forEach((update) => update());
  };
  parts.updateBays();
}
