import { mountBolts } from "./engine/fasteners.js";
import { camDrive } from "./engine/cam-drive.js";
import { discharge } from "./engine/discharge.js";
import { banks, cylinders, ignitionAngle, boreZ } from "./engine/rotating.js";
import { applyShading } from "./engine/parts.js";
import ao from "./engine/shading.ao?url&inline";
import * as T from "three";
import { shadow } from "./studio";
import { assembly } from "./engine/assembly.js";
import logo from "./porsche.svg?raw";

function plaque(parent, s) {
  const el = document.createElement("canvas");
  el.width = 1024;
  el.height = 128;
  const ctx = el.getContext("2d");
  ctx.translate(10, 35);
  ctx.fillStyle = "#f4f4ef";
  ctx.fill(new Path2D(logo.match(/ d="([^"]+)"/)[1]), "evenodd");
  ctx.font = "italic 900 88px sans-serif";
  ctx.fillStyle = "#ed202c";
  ctx.fillText("4.0", 807, 57);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const label = new T.Mesh(
    new T.PlaneGeometry(329, 41),
    new T.MeshStandardMaterial({
      map,
      metalness: 0.35,
      roughness: 0.36,
      alphaTest: 0.4,
    }),
  );
  label.position.set(s * 112, 356.6, 0);
  label.rotation.set(-Math.PI / 2, 0, (s * Math.PI) / 2);
  parent.add(label);
}
export function buildEngine(scene) {
  const engine = assembly(),
    { group, cover } = engine;
  applyShading([group], ao);
  mountBolts(group);
  const drive = camDrive(engine.gear);
  const arcs = discharge(
    banks.flatMap((side) =>
      cylinders.map((j) => ({
        parent: engine.core,
        side,
        position: [side * 234.5, 0, boreZ(side, j)],
        tdc: ignitionAngle(side, j),
      })),
    ),
  );
  group.scale.setScalar(0.001);
  group.position.y = 0.46;
  const stand = new T.Group();
  scene.add(stand, group);
  const rim = new T.DirectionalLight(0xe2efff, 1.13);
  rim.position.set(2000, 3000, 3000);
  stand.add(rim);
  for (const s of [-1, 1]) plaque(engine.plenum, s);
  shadow(stand, 1770, 1410, 0.37, 2.6).position.y = -305;
  shadow(stand, 1060, 840, 0.31, 2.5).position.y = -304;
  stand.scale.setScalar(0.001);
  stand.position.y = 0.46;
  engine.display = (standalone, inBay) => {
    stand.visible = standalone;
    drive.root.visible = standalone && !cover.visible;
    if (drive.root.visible) drive.seek(engine.angle);
    if (standalone) arcs(engine.angle);
    // The installed crank and valvetrain are completely enclosed.
    engine.core.visible = standalone;
    group.visible = standalone || inBay;
    group.scale.setScalar(standalone ? 0.001 : 0.00083);
    if (standalone) group.position.set(0, 0.46, 0);
    else group.position.set(0, 0.554, -1.801);
  };
  engine.testStand = (angle, throttle, cut) => {
    engine.seek(angle);
    engine.butterfly.rotation.x = 0.88 * throttle;
    engine.setThrottle(throttle);
    if (cut) {
      drive.seek(angle);
      arcs(angle);
    }
  };
  return engine;
}
