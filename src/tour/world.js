import * as T from "three";
import { roadFrame } from "../drive/run";
import { random } from "../drive/scenery";
import { routes, plates, palette, frameAt } from "./palettes";
import { size, block, mod, SetPieces } from "./kit";
import {
  avenueVertex,
  avenueFragment,
  horizonVertex,
  horizonFragment,
} from "./shaders";
import { boulevard } from "./road";
import { survey } from "./reflections";
import { hologram } from "./hologram";
import { weatherFX } from "./weather";
import { miami } from "./miami";
import { cyberpunk } from "./cyberpunk";
import { china } from "./china";
import { japan } from "./japan";

const layout = { miami, cyberpunk, china, japan };
// The reflection pass, real-time game and deterministic film renderer share
// the very same block meshes and road profile.
export async function buildWorld(id, manual, renderer) {
  const maps = await plates(id);
  const root = new T.Group();
  const uniforms = palette(id, maps, manual);
  const width = uniforms.weather.value.w;
  const road = boulevard(root, uniforms, renderer);
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: horizonVertex,
      fragmentShader: horizonFragment,
      depthWrite: false,
    }),
  );
  sky.renderOrder = 990;
  sky.frustumCulled = false;
  root.add(sky);
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: avenueVertex,
    fragmentShader: avenueFragment,
    side: T.DoubleSide,
  });
  const chunks = [],
    updates = [],
    geos = [];
  const animated = new Map(),
    batches = [];
  function makeMesh(group, geo, count) {
    const mesh = count
      ? new T.InstancedMesh(geo, material, count)
      : new T.Mesh(geo, material);
    if (count) batches.push(mesh);
    geos.push(geo);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  }
  function actor(key, draw, at, animate, range = 200, count = 0) {
    let geo = animated.get(key);
    if (!geo) {
      const parts = new SetPieces();
      draw(parts);
      geo = parts.geometry();
      animated.set(key, geo);
    }
    const object = makeMesh(root, geo, count);
    const step = (time, d, lo, hi) => {
      const z = d - at - Math.round((d - at) / size) * size;
      object.visible =
        z > Math.max(-range, lo - 90) && z < Math.min(range, hi + 90);
      if (!object.visible) return;
      object.position.z = z;
      animate(object, time, z, d);
      object.renderOrder = 80 + Math.abs(z);
    };
    updates.push(step);
  }
  for (let i = 0; i < size / block; i++) {
    const group = new T.Group();
    const center = i * block + block / 2;
    const q = new SetPieces(),
      detail = new SetPieces();
    layout[id]({
      q,
      detail,
      r: random(176 + i * 5163),
      i,
      z: -center,
      e: width,
      actor,
      manual,
    });
    const main = makeMesh(group, q.geometry());
    const extra = detail.xyz.length ? makeMesh(group, detail.geometry()) : null;
    root.add(group);
    chunks.push({ group, main, extra, center });
  }
  const wall = survey(renderer, chunks, uniforms);
  const effects = weatherFX(id, root, uniforms);
  const projection = id === "cyberpunk" ? hologram(root, uniforms) : null;
  const route = routes[id];
  function update(distance, time, reverse = false, wide = false) {
    const d = mod(distance, size);
    const frame = manual ? roadFrame(distance) : frameAt(route, d);
    uniforms.arc.value.set(frame.u, frame.v, frame.x, frame.slope);
    uniforms.travel.value = d;
    uniforms.clock.value = time;
    uniforms.skyTurn.value = Math.atan(frame.slope) * (manual ? 0.63 : 0.88);
    const lo = wide || !reverse ? -263 : -30,
      hi = wide || reverse ? 263 : 30;
    for (const { group, main, extra, center } of chunks) {
      const rel = d - center - Math.round((d - center) / size) * size;
      group.visible = rel > lo - 45 && rel < hi + 45;
      if (!group.visible) continue;
      group.position.z = rel + center;
      main.renderOrder = 40 + Math.abs(rel);
      if (extra) {
        extra.visible = Math.abs(rel) < 126;
        extra.renderOrder = main.renderOrder + 0.5;
      }
    }
    for (const tick of updates) tick(time, d, lo, hi);
    projection?.update(time, d);

    return frame;
  }
  return {
    root,
    id,
    update,
    uniforms,
    route,
    wall: wall.texture,
    reflect(scene, camera, state, brake, quality, hidden) {
      effects.update(state);
      road.reflect(scene, camera, state, brake, quality, hidden);
    },
    dispose() {
      root.removeFromParent();
      material.dispose();
      for (const geo of new Set(geos)) geo.dispose();
      for (const mesh of batches) mesh.dispose();
      projection?.dispose();
      wall.dispose();
      road.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
      effects.dispose();
    },
  };
}
