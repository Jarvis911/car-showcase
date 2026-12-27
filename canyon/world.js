import { spray } from "./spray.js";
import * as T from "three";
import { garage } from "./machine.js";
import { landscape } from "./valley.js";
import { daylight } from "./light.js";
import {
  pathSample,
  driver,
  opponent,
  slope,
  ground,
  boostAt,
  mix,
  smooth,
  sin,
  cos,
  max,
  sat,
} from "./track.js";
export async function world(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: "high-performance",
    antialias: false,
    preserveDrawingBuffer: false,
  });
  const scene = new T.Scene(),
    lens = new T.PerspectiveCamera(52, 1, 0.14, 740);
  const light = daylight(renderer, scene);
  const land = await landscape(scene, light),
    cars = garage(scene, light);
  const plume = spray(scene, light, cars[0]);
  const ai = Array.from({ length: 5 }, (_, i) => (t) => opponent(t, i));
  function resize(w, h) {
    renderer.setSize(w, h, false);
    lens.aspect = w / h;
  }
  function draw(t, story, driverState, force = false) {
    const p = driverState ?? pathSample(driver, t);
    const boost = driverState
      ? driverState.boost
      : max(boostAt(t), story ? smooth(2.24, 0.8, t) : 0);
    const turn = driverState ? driverState.steer : 0.33 * sin(t * 1.23);
    const f = [p, ...ai.map((get) => pathSample(get, t))];
    land.step(p.d);
    for (const [i, r] of cars.entries()) {
      r.root.visible = i === 0 || (f[i].d - p.d >= -7 && f[i].d - p.d < 420);
      if (r.root.visible)
        r.update(f[i], t, i ? sin(t + i) * 0.16 : turn, f[i].d - p.d > 32);
    }
    const portrait = sat((1.38 - lens.aspect) / 0.91);
    const yaw = -Math.atan(slope(p.d + 7)) * 0.72 + p.yaw * 0.28;
    const dist = mix(7.83, 9.15, portrait) + boost * 0.69;
    const x = p.x + sin(yaw) * dist,
      z = -p.d + cos(yaw) * dist;
    const lift = max(0, p.y - p.base);
    const focusY = ground(p.x, p.d);
    const chaseY = 0.5 * ground(x, -z) + 0.5 * focusY;
    const h = max(chaseY + mix(2.72, 3.29, portrait) + lift * 0.54, p.y + 2.28);
    const dip = sat(lift * 0.29);
    const shake = (p.shake ?? 0) * 0.15 + 0.018 + 0.021 * boost;
    lens.position.set(
      x + sin(t * 47.3) * shake,
      h + sin(t * 11.6) * 0.025 + cos(t * 30) * shake,
      z,
    );
    lens.fov = mix(51, 66, portrait) + boost * 5;
    lens.rotation.order = "YXZ";
    lens.rotation.set(
      -0.142 - 0.019 * portrait + 0.04 * p.pitch - 0.035 * dip,
      yaw,
      0.016 * turn + shake * 0.017 * cos(t * 19),
      "YXZ",
    );
    lens.updateProjectionMatrix();
    plume(f, t, boost);
    light.U.thrust.value.set(p.x + sin(p.yaw) * 3.28, -p.d + cos(p.yaw) * 3.28);
    light.draw(lens, cars[0].root.position, t, boost, story, force);
    return {
      p,
      boost,
      rank: 1 + f.slice(1).filter((o) => o.d > p.d).length,
      calls: renderer.info.render.calls,
    };
  }
  return { draw, resize, barriers: land.barriers };
}
