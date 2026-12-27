import { chase } from "./chase.js";
import { spray } from "./spray.js";
import * as T from "three";
import { rivals } from "./machine.js";
import { loadRS } from "../src/rs-model.js";
import { stripeMap } from "../src/livery.js";
import { assembleRS, exhaust } from "./rs-rig.js";
import { finishes } from "./rs-finish.js";
import { landscape } from "./valley.js";
import { daylight } from "./light.js";
import {
  pathSample,
  replay,
  opponent,
  boostAt,
  smooth,
  sin,
  cos,
  max,
} from "./track.js";
export async function world(canvas, progress) {
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: "high-performance",
    antialias: false,
    preserveDrawingBuffer: false,
  });
  const scene = new T.Scene(),
    lens = new T.PerspectiveCamera(52, 1, 0.14, 740);
  const light = daylight(renderer, scene);
  const [land, source, mark] = await Promise.all([
    landscape(scene, light),
    loadRS(progress),
    stripeMap(),
  ]);
  const player = assembleRS(
    scene,
    light,
    source,
    finishes(renderer, land, light, source, mark),
  );
  const pack = rivals(scene, light);
  const plume = spray(scene, light, player);
  const ai = Array.from({ length: 5 }, (_, i) => (t) => opponent(t, i));
  function resize(w, h, high = false) {
    light.captureQuality(high);
    renderer.setSize(w, h, false);
    lens.aspect = w / h;
  }
  function draw(t, story, driverState, force = false) {
    const p = driverState ?? replay(t);
    const boost = driverState
      ? driverState.boost
      : max(boostAt(t), story ? smooth(2.24, 0.8, t) : 0);
    const turn = p.steer;
    const f = [p, ...ai.map((get) => pathSample(get, t))];
    land.step(p.d);
    player.update(p, t, turn, boost);
    for (const [i, rival] of pack.entries()) {
      const car = f[i + 1],
        gap = car.d - p.d;
      rival.root.visible = gap >= -7 && gap < 420;
      if (rival.root.visible)
        rival.update(car, t, sin(t + i + 1) * 0.16, gap > 32);
    }
    chase(lens, p, t, boost, turn);
    plume(f, t, boost);
    light.U.thrust.value.set(
      p.x + sin(p.yaw) * (exhaust.z + 0.57),
      -p.d + cos(p.yaw) * (exhaust.z + 0.57),
    );
    light.draw(lens, player.root.position, t, boost, story, force);
    return {
      p,
      boost,
      rank: 1 + f.slice(1).filter((o) => o.d > p.d).length,
      calls: renderer.info.render.calls,
    };
  }
  return { draw, resize, barriers: land.barriers };
}
