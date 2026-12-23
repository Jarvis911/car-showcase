import { injection } from "./injection.js";
import { valveTrain } from "./valves.js";
import * as T from "three";
import { finishes, kit } from "./parts.js";
import { internals, banks } from "./rotating.js";
import { lowerCase, casework, ancillaries } from "./case.js";
import { induction, throttle } from "./intake.js";
import { accessoryDrive } from "./drive.js";

export function assembly() {
  const group = new T.Group(),
    cover = new T.Group(),
    base = new T.Group(),
    core = new T.Group();
  group.add(base, cover, core);
  const m = finishes(),
    fixed = kit(base, m),
    shell = kit(cover, m);
  lowerCase(fixed, m);
  for (const s of banks) {
    casework(shell, m, s);
    induction(shell, m, s);
  }
  ancillaries(shell, m);
  injection(shell, fixed, m);
  const butterfly = new T.Group();
  butterfly.position.set(0, 277, -309);
  cover.add(butterfly);
  const valve = kit(butterfly, m);
  throttle(shell, m, valve);
  valve.finish();
  const drive = accessoryDrive(cover, shell, m);
  const crank = internals(core, m);
  const gear = new T.Group();
  core.add(gear);
  const cams = valveTrain(gear, m);
  fixed.finish();
  shell.finish();
  let angle = 0;
  function seek(radians) {
    angle = radians;
    drive(angle);
    crank(angle);
    cams(angle);
  }
  const animate = (dt) => seek(angle + dt * 3.2);
  seek(0);
  return {
    group,
    cover,
    core,
    base,
    butterfly,
    gear,
    animate,
    seek,
    get angle() {
      return angle;
    },
  };
}
