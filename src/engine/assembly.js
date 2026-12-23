import { component, gasket } from "./castings.js";
import { injection } from "./injection.js";
import { valveTrain } from "./valves.js";
import * as T from "three";
import { finishes, kit } from "./parts.js";
import { internals, banks } from "./rotating.js";
import { lowerCase, casework, ancillaries, ignitionCover } from "./case.js";
import { induction, throttle } from "./intake.js";
import { accessoryDrive } from "./drive.js";

export function assembly() {
  const group = new T.Group(),
    cover = new T.Group(),
    base = new T.Group(),
    core = new T.Group();
  group.add(base, cover, core);
  const plenum = new T.Group(),
    shutters = [];
  cover.add(plenum);
  const m = finishes(),
    fixed = kit(base, m),
    shell = kit(component(cover, "Throttle bodies", [0, 118, 0]), m),
    upper = kit(plenum, m);
  m.service = true;
  plenum.name = "Intake plenums";
  plenum.userData.travel = [0, 365, 0];
  base.name = "Lower crankcase";
  base.userData.travel = [0, -245, 0];
  core.name = "Rotating assembly";
  cover.name = "Upper assembly";
  const hardware = (parent, name, offset, fn) => {
    const node = component(parent, name, offset),
      k = kit(node, m);
    fn(k, node);
    k.finish();
  };
  const exhaust = kit(component(base, "Exhaust headers", [0, -158, -86]), m);
  lowerCase(fixed, m, exhaust);
  exhaust.finish();
  for (const s of banks) {
    const bank = s === 1 ? "Right" : "Left";
    hardware(cover, bank + " cylinder bank", [s * 302, 0, 0], (k) =>
      casework(k, m, s),
    );
    hardware(cover, bank + " coil packs", [s * 441, 0, 0], (k) =>
      ignitionCover(k, m, s),
    );
    gasket(
      cover,
      m,
      [-138, 0, 138].map((z) => z + s * 31),
      102,
      244,
      486,
      (-s * Math.PI) / 2,
      bank,
    );
    induction(
      shell,
      m,
      s,
      upper,
      cover.getObjectByName("Throttle bodies"),
      shutters,
    );
  }
  hardware(cover, "Oil cooler and breather", [0, 152, 245], (k) =>
    ancillaries(k, m),
  );
  cover.userData.travel = [0, 157, 0];

  hardware(cover, "Fuel injection", [0, 255, 80], (k) =>
    injection(k, fixed, m),
  );
  const butterfly = new T.Group();
  butterfly.position.set(0, 277, -309);
  plenum.add(butterfly);
  const valve = kit(butterfly, m);
  throttle(upper, m, valve);
  upper.finish();
  valve.finish();
  let drive;
  hardware(
    cover,
    "Accessory drive",
    [0, 0, -293],
    (k, node) => (drive = accessoryDrive(node, k, m)),
  );
  const crank = internals(core, m);
  const gear = new T.Group();
  gear.name = "Camshafts and valves";
  gear.userData.travel = [0, 153, 0];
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
    plenum,
    shutters,
    setThrottle(fraction) {
      for (const plate of shutters) plate.rotation.x = 0.055 + fraction * 1.43;
    },
    animate,
    seek,
    get angle() {
      return angle;
    },
  };
}
