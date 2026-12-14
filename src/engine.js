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
  // Vertex order matches the offline ray trace in scripts/bake-engine.py.
  const data = atob(ao.split(",")[1]);
  let i = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    const values = o.geometry.attributes.cavity.array;
    for (let j = 0; j < values.length; j++) values[j] = data.charCodeAt(i++);
  });
  if (i !== data.length)
    console.warn(
      "Engine mesh changed. Rebuild shading with scripts/bake-engine.py.",
    );
  group.scale.setScalar(0.001);
  group.position.y = 0.46;
  scene.add(group);
  const rim = new T.DirectionalLight(0xe2efff, 1.13);
  rim.position.set(2000, 3000, 3000);
  group.add(rim);
  for (const s of [-1, 1]) plaque(cover, s);
  shadow(group, 1770, 1410, 0.37, 2.6).position.y = -305;
  shadow(group, 1060, 840, 0.31, 2.5).position.y = -304;
  return engine;
}
