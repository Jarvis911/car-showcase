import { installation } from "./installation.js";
import { finishes } from "../../engine/parts.js";
import { pivot } from "./geometry.js";
import { specification } from "./specs.js";
import { internals } from "./rotating.js";
import { block, covers, drive } from "./block.js";
import { exhaust, induction, electrics } from "./gaspath.js";
import * as T from "three";

export function assembly(id) {
  const m = finishes(),
    spec = specification(id),
    root = new T.Group();
  m.service = true;
  m.orange = m.gold.clone();
  m.orange.color.set(0xf85d06);
  m.carbon = m.black.clone();
  m.carbon.name = "carbon";
  m.carbon.color.set(0x34363a);
  m.blue.color.set(0x1840a1);
  m.blue.metalness = 0.25;
  const core = pivot(root, "Reciprocating assembly"),
    housing = pivot(root, "Block"),
    externals = pivot(root, "Services"),
    top = pivot(root, "Induction"),
    front = pivot(root, "Auxiliary drive");
  const crank = internals(core, m, spec);
  block(housing, m, spec);
  const auxiliary = drive(front, m, spec);
  const compressor = exhaust(externals, m, spec);
  electrics(pivot(externals, "Coolers and electrics"), m, spec);
  covers(top, m, spec);
  induction(pivot(top, "Intake manifold"), m, spec);
  const bay = pivot(root, "Chassis plumbing");
  installation(bay, m, spec);
  function cut(layer, inspection) {
    const turbo = inspection === "turbo";
    core.visible = !turbo;
    for (const child of externals.children)
      child.visible = !turbo || child.name === "Turbocharger";
    for (const bank of core.children) {
      const cams = bank.getObjectByName("Valve gear");
      if (cams) cams.visible = inspection !== "spark";
    }
    top.visible = layer === 0;
    housing.visible = externals.visible = layer !== 2;
    front.visible = layer !== 2;
    if (turbo) {
      housing.visible = front.visible = top.visible = false;
      externals.visible = true;
    }
    // A full shell hides the moving gear. Keep the flywheel visible at the rear.
    for (const child of core.children)
      if (child !== crankshaft) child.visible = layer !== 0;
  }
  const crankshaft = core.getObjectByName("Crankshaft");
  function update(a) {
    crank(a);
    auxiliary(a);
    compressor(a);
  }
  update(0);
  cut(0);
  return {
    root,
    core,
    top,
    housing,
    externals,
    front,
    spec,
    bay,
    update,
    cut,
    parts: [core, housing, externals, top, front, bay],
  };
}
