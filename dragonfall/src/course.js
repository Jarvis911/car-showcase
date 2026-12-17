import * as T from "three";
import {
  V,
  tau,
  lerp,
  clamp,
  group,
  mesh,
  mat,
  lit,
  box,
  batch,
} from "./forge";
import { valley, roadX, slope, falls, cliff } from "./valley";
import { car } from "./car";
import { hit, mix } from "./audio";
const launch = 410,
  finish = 1660;
const ease = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
const route = [
  [0, 0],
  [15, 3],
  [22, 11],
  [3, 6],
  [-18, -4],
  [-24, -12],
  [-8, 0],
  [17, 13],
  [24, 2],
  [5, -11],
  [-15, -1],
  [0, 10],
];
function markers(world, map) {
  const gates = [],
    targets = [];
  const bright = lit(0xffe89a),
    amber = lit(0xff9922),
    core = lit(0x7bf9ff);
  const gem = mat(0x55bbff, 0.55, 0.19, {
    emissive: 0x065adb,
    flatShading: true,
  });
  for (const [i, [x, y]] of route.entries()) {
    const d = 500 + 100 * i,
      g = group(world, x, y - 30, -d);
    gates.push({ g, d });
    for (const [r, w, m] of [
      [8, 0.165, bright],
      [8.44, 0.07, amber],
      [7.66, 0.052, amber],
    ])
      mesh(g, new T.TorusGeometry(r, w, 5, 88), m);
    for (let k = 0; k < 24; k++) {
      const a = (k * tau) / 24;
      box(
        g,
        k % 3 === 0 ? bright : amber,
        [8.57 * Math.cos(a), 8.57 * Math.sin(a), 0],
        [k % 3 === 0 ? 0.78 : 0.26, k % 3 === 0 ? 0.78 : 0.26, 0.18],
        [0, 0, a + Math.PI * 0.25],
      );
    }
    batch(g);
    if (i % 2 === 0) {
      const c = group(world, x, y - 30, -d - 42);
      targets.push({ g: c, d: d + 42 });
      mesh(c, new T.OctahedronGeometry(1.93), gem).scale.y = 1.69;
      mesh(
        c,
        new T.OctahedronGeometry(2.04),
        new T.MeshBasicMaterial({ wireframe: true, color: 0x94fbff }),
      ).scale.y = 1.69;
      for (const s of [-1, 1])
        mesh(c, new T.OctahedronGeometry(0.67), core, [2.65 * s, 0, 0]);
      const halo = new T.Sprite(
        new T.SpriteMaterial({
          map,
          color: 0x23caff,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      );
      halo.scale.setScalar(14);
      c.add(halo);
    }
  }
  return { gates, targets };
}
function particles(world, map) {
  const sparks = Array.from({ length: 3 }, () => {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(216), 3),
    );
    const cloud = new T.Points(
      geo,
      new T.PointsMaterial({
        map,
        size: 1.16,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    cloud.frustumCulled = false;
    world.add(cloud);
    return {
      cloud,
      age: 2,
      dirs: Array.from({ length: 72 }, () =>
        V(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5),
      ),
    };
  });
  let i = 0;
  function burst(p, color, scale = 1) {
    const s = sparks[i++ % 3];
    s.cloud.position.copy(p);
    s.cloud.material.color.set(color);
    s.age = 0;
    s.scale = scale;
  }
  function frame(dt) {
    for (const s of sparks) {
      const t = (s.age += dt),
        o = s.cloud;
      o.visible = t < 0.87;
      if (!o.visible) continue;
      const pos = o.geometry.attributes.position;
      s.dirs.forEach((v, j) =>
        pos.setXYZ(
          j,
          v.x * t * 24 * s.scale,
          (v.y * 24 - 10 * t) * t * s.scale,
          v.z * t * 30 * s.scale,
        ),
      );
      pos.needsUpdate = true;
      o.material.opacity = 1.7 - 1.9 * t;
      o.material.size = s.scale * (1.67 - t);
    }
  }
  return { frame, burst };
}
export async function course(scene, camera, keys, update, ending, map) {
  const world = group(scene),
    vehicle = group(world);
  const [land, wheels] = await Promise.all([valley(world, map), car(vehicle)]);
  const { gates, targets } = markers(world, map),
    fx = particles(world, map);
  const shadow = mesh(
    world,
    new T.PlaneGeometry(4.28, 8.44),
    new T.MeshBasicMaterial({
      map,
      color: 0x05060b,
      transparent: true,
      opacity: 2.45,
      depthWrite: false,
    }),
    [0, 0, 0],
    [-Math.PI / 2 - 0.042, 0, 0],
  );
  const flare = new T.Sprite(
    new T.SpriteMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  world.add(flare);
  const radiance = new T.PointLight(0xff6b20, 0, 18);
  world.add(radiance);
  let mode,
    d,
    x,
    y,
    vx,
    vy,
    speed,
    drake,
    roll,
    pitch,
    impacts,
    shock,
    flash,
    fire,
    bank,
    boost,
    rings,
    crystals,
    finished;
  function start(view, model) {
    world.visible = true;
    drake = model;
    scene.background = land.sky;
    scene.fog = new T.FogExp2(0x8095a9, 0.00383);
    mode = view === "fly" ? "fly" : "drive";
    d = mode === "fly" ? launch : 0;
    x =
      vx =
      vy =
      roll =
      pitch =
      impacts =
      shock =
      flash =
      fire =
      bank =
      boost =
      rings =
      crystals =
        0;
    y = mode === "fly" ? -30 : slope(0) + 0.65;
    speed = mode === "fly" ? 38 : 24;
    for (const a of [...gates, ...targets]) a.used = false;
    fx.frame(2);
    finished = false;
    flare.material.color.set(drake.glow);
    radiance.color.set(drake.glow);
  }
  function frame(dt, t) {
    if (finished) return;
    const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
    const steer = axis("ArrowRight", "ArrowLeft"),
      rise = axis("ArrowUp", "ArrowDown"),
      action = keys.has("Space");
    const smooth = (a, b, k) => lerp(a, b, 1 - Math.exp(-k * dt));
    const portrait = Math.max(1, 1 / camera.aspect);
    const look = V(),
      cam = camera.position;
    let label = "",
      goal = "",
      tilt = 0;
    shock = Math.max(0, shock - dt * 1.72);
    flash = Math.max(0, flash - dt * 1.53);
    boost = smooth(boost, mode === "drive" && action ? 1 : 0, 5);
    if (mode === "drive") {
      speed = smooth(
        speed,
        d > cliff - 35 ? 30 : action ? 48 : 31 + rise * 13,
        d > cliff - 35 ? 5 : 2.8,
      );
      vx = smooth(vx, steer * 9, 7);
      x += vx * dt;
      if (Math.abs(x) > 3.98) {
        x = clamp(x, -3.98, 3.98);
        if (Math.abs(vx) > 3) {
          speed *= 0.85;
          shock = 0.22;
          hit(83, 33, 0.12, 0.2);
        }
        vx = 0;
      }
      d += speed * dt;
      y = slope(d) + 0.644;
      if (d >= cliff) {
        d = cliff;
        mode = "fall";
        speed = 30;
        vy = 4;
        vx = 0;
        y = 0.644;
        hit(152, 50, 0.25, 0.88);
      }
    }
    if (mode === "fall") {
      speed = 30;
      d += dt * speed;
      y += vy * dt - 8 * dt * dt;
      vy -= 16 * dt;
      roll += dt * (2.52 + impacts * 1.41);
      pitch -= dt * (1.06 + impacts * 0.44);
      const ledge = falls[impacts];
      if (vy < 0 && y <= ledge[1] + 0.91) {
        y = ledge[1] + 0.91;
        vy = 5;
        impacts++;
        shock = 0.78;
        flash = 0.28;
        fx.burst(V(x, y - 0.51, -d), 0xffb753, 1.19);
        hit(127 + impacts * 23, 30, 0.6, 0.48);
        if (impacts === 3) {
          mode = "change";
          d = ledge[0];
          flash = 1;
          vy = 0;
          hit(49, 291, 0.43, 1.19);
          fx.burst(V(x, y, -d), drake.glow, 2.5);
        }
      }
    }
    if (mode === "change") {
      d += 30 * dt;
      y = lerp(-35.09, -30, ease(369, launch, d));
      x = smooth(x, 0, 2.38);
      roll += dt * 7;
      pitch -= dt * 4;
      if (d >= launch) {
        mode = "fly";
        d = launch;
      }
    }
    if (mode === "fly") {
      vx = smooth(vx, steer * 24, 6.7);
      vy = smooth(vy, rise * 18, 6.7);
      x = clamp(x + vx * dt, -30, 30);
      y = clamp(y + vy * dt, -49, -10);
      bank = smooth(bank, steer, 4);
      speed = smooth(speed, 38 - rise * 4, 2);
      d += speed * dt;
      if (action && !fire) hit(187, 51, 0.31, 0.47);
      fire = smooth(fire, +action, 11);
      if (fire < 0.001) fire = 0;
    }
    const change = ease(369, 407, d),
      flight = mode === "fly" || mode === "change";
    vehicle.visible = d < 378;
    shadow.visible = mode === "drive";
    drake.root.visible = flight;
    if (vehicle.visible) {
      const road = mode === "drive",
        X = road ? roadX(d) + x : x;
      vehicle.position.set(X, y, -d);
      const yaw = road
        ? -Math.atan((roadX(d + 1) - roadX(d - 1)) * 0.5 + vx * 0.023)
        : 0;
      vehicle.rotation.set(
        road ? -0.042 : pitch,
        yaw,
        road ? -vx * 0.005 : roll,
        "YXZ",
      );
      vehicle.scale.setScalar(1 - ease(369, 378, d));
      shadow.position.set(X, slope(d) + 0.024, -d);
      shadow.rotation.z = yaw;
      wheels(d);
    }
    if (flight) {
      drake.root.position.set(x, y, -d);
      drake.root.scale.setScalar(0.08 + 0.92 * ease(369, 395, d));
      drake.root.rotation.set(vy * 0.013, -vx * 0.009, -bank * 0.535, "YXZ");
      drake.animate(t, 1 - change, fire, true, bank);
      drake.fx(t, fire, true);
    }
    if (mode === "drive") {
      const b = roadX(d + 8);
      cam.set(
        roadX(d - 6.2) + x * 0.82,
        slope(d) + 2.46 + portrait * 0.33,
        -d + 6.1 + portrait * 0.76 + boost * 0.36,
      );
      look.set(b + x * 0.58, slope(d) + 0.77, -d - 8);
      label = "Tianmen Mountain";
      goal = d > 184 ? "Launch off the edge" : "Reach the cliff";
    } else {
      const a = ease(cliff, cliff + 27, d),
        distance = lerp(
          lerp(7, 11, a),
          19.1 + Math.min(12, (portrait - 1) * 10),
          change,
        );
      cam.set(
        x * (1 - 0.16 * change) +
          Math.sin((d - cliff) * 0.068) * 1.91 * a * (1 - change),
        y + lerp(2.24, 5.3, a) + change * 1.33,
        -d + distance,
      );
      look.set(
        x + vx * 0.11,
        y + lerp(0.33, -1.43, a) + change * (2.69 + vy * 0.16),
        -d - lerp(8, 3, a) - change * 6,
      );
      tilt = a * (1 - change);
      label = flight ? "Dragon flight" : "The fall";
      goal = "Impact  " + impacts + " / 3";
      if (mode === "change") goal = "Spread your wings";
      if (mode === "fly")
        goal =
          "Rings  " + rings + " / 12    ·    Crystals  " + crystals + " / 6";
    }
    for (const gate of gates) {
      const z = gate.d - d,
        o = gate.g;
      if (!gate.used && z <= 0) {
        gate.used = true;
        if (Math.hypot(x - o.position.x, y - o.position.y) < 8.02) {
          rings++;
          hit(498 + rings * 24, 1040, 0.24, 0.46);
          fx.burst(o.position, 0xffd366, 1.62);
        }
      }
      o.visible = !gate.used && z < 343;
      if (o.visible) o.rotation.z = t * 0.14;
    }
    for (const c of targets) {
      const z = c.d - d,
        o = c.g;
      if (
        !c.used &&
        fire > 0.32 &&
        z > 0 &&
        z < 46 * fire &&
        Math.hypot(
          x - o.position.x + vx * 0.009 * z,
          y - o.position.y + vy * 0.013 * z,
        ) < 7
      ) {
        c.used = true;
        crystals++;
        hit(1440, 422, 0.22, 0.33);
        fx.burst(o.position, 0x76edff, 1.78);
      }
      o.visible = !c.used && z < 209 && z > 1;
      o.rotation.y = t * 1.87;
    }
    fx.frame(dt);
    if (shock > 0) {
      cam.x += shock * (Math.random() - 0.5);
      cam.y += shock * (Math.random() - 0.5);
    }
    flare.visible = flash > 0;
    flare.position.set(x, y + 1, -d + 2);
    flare.scale.setScalar(16 * flash);
    flare.material.opacity = flash * 1.58;
    radiance.position.copy(flare.position);
    radiance.intensity = flash * 236;
    camera.fov = lerp(
      56 + boost * 6 + Math.min(22, (portrait - 1) * 21),
      61 + Math.min(20, (portrait - 1) * 21),
      change,
    );
    camera.updateProjectionMatrix();
    camera.lookAt(look);
    camera.rotateZ(-bank * 0.058);
    land.frame(d, camera.aspect, tilt, x);
    mix(mode, speed * 3.6, fire > 0.24 || flash > 0.37 || boost > 0.72);
    update({
      label,
      goal,
      speed: speed * 3.6,
      mode: mode === "change" ? "fall" : mode,
      progress: Math.min(1, d / finish),
    });
    if (d >= finish) {
      finished = true;
      ending({ rings, crystals });
    }
  }
  return {
    start,
    frame,
    hide() {
      world.visible = false;
    },
  };
}
