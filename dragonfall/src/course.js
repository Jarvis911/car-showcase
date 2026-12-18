import { driftFX } from "./drift";
import { riverRun, waterLevel } from "./skim";
import { rollControl } from "./roll";
import { downwash } from "./wakes";
import { ignitionFX } from "./ignition";
import * as T from "three";
import { V, group, mesh, clamp, lerp } from "./forge";
import { valley } from "./valley";
import {
  cliff,
  roadX,
  slope,
  east,
  height,
  forest,
  width,
  launch,
  finish,
  ignition,
  storm,
  moisture,
  ease,
} from "./route";
import { car } from "./car";
import { hit, mix, rupture } from "./audio";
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
      o.material.opacity = 1.35 - 1.55 * t;
      o.material.size = s.scale * (0.31 - 0.32 * t);
    }
  }
  return { frame, burst };
}
export async function course(scene, camera, keys, update, ending, map, lights) {
  const world = group(scene),
    vehicle = group(world);
  const [land, wheels] = await Promise.all([
    valley(group(world), map),
    car(vehicle),
  ]);
  const drift = driftFX(world);
  const fx = particles(world, map);

  const trick = rollControl();
  const wake = downwash(world, land.charge);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const transform = ignitionFX(world, vehicle, reduced);
  let anticipation = 0,
    rollRate = 0,
    pressure = 0,
    pursuit = 0,
    wet = 0;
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
  scene.traverse((o) => {
    if (o.isLight) o.layers.enable(1);
  });
  const lighting = lights && { ...lights, radiance };
  let slide = 0,
    surge = 0;
  let glide = 0,
    impact = 0;
  const tip = V();
  let mode,
    d,
    x,
    y,
    vx,
    vy,
    speed,
    drake,
    flash,
    fire,
    bank,
    boost,
    finished,
    phase,
    effort,
    roll,
    pitch,
    offset,
    lift,
    steering,
    climb,
    entry,
    flightTime;
  function start(view, model) {
    world.visible = true;
    drake = model;
    transform.reset(drake);
    wake.reset();
    drift.reset();
    trick.reset();
    slide = surge = 0;
    glide = impact = 0;
    land.gate.reset();
    land.wash.reset();
    land.jet.reset();
    anticipation = rollRate = pressure = pursuit = wet = 0;
    scene.background = null;
    scene.fog = new T.FogExp2(0x8899aa, 0.0039);
    const starts = {
      ignition: 145,
      gate: 1534,
      fly: launch,
      river: 587,
      storm: 738,
    };
    d = starts[view] ?? 0;
    mode = d >= launch ? "fly" : "drive";
    x =
      vx =
      vy =
      flash =
      fire =
      bank =
      boost =
      offset =
      lift =
      steering =
      climb =
      entry =
      flightTime =
        0;
    x = mode === "fly" ? east(d) : roadX(d);
    roll = 0;
    pitch = -0.042;
    phase = 0;
    effort = 1;
    y = mode === "fly" ? height(d) : slope(d) + 0.644;
    speed = mode === "fly" ? 43 : d ? 37 : 30;
    fx.frame(2);
    finished = false;
    flare.material.color.set(drake.glow);
    radiance.color.set(drake.glow);
    radiance.distance = 18;
    land.reset();
  }
  function frame(dt, t) {
    if (finished) return;
    const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
    const steer = axis("ArrowRight", "ArrowLeft"),
      rise = axis("ArrowUp", "ArrowDown"),
      action = keys.has("Space");
    const smooth = (a, b, k) => lerp(a, b, 1 - Math.exp(-k * dt));
    const portrait = clamp(1 / camera.aspect, 1, 2.7);
    const look = V(),
      cam = camera.position;
    flash = Math.max(0, flash - dt * 1.76);
    boost = smooth(boost, mode === "drive" && action ? 1 : 0, 5);
    const previous = d;
    const alreadyFlying = mode === "fly";
    if (mode === "drive") {
      speed = smooth(
        speed,
        lerp(action ? 52 : 37 + rise * 14, 43, ease(cliff - 65, cliff - 16, d)),
        3.8,
      );
      steering = smooth(steering, steer * 9, 7);
      offset = clamp(offset + steering * dt, -3.92, 3.92);
      if (Math.abs(offset) >= 3.92) steering = 0;
      d += speed * dt;
      if (previous < 152 && d >= 152) rupture("skid");
      slide = ease(142, 174, d) * (1 - ease(194, 227, d));
      const driftRoom = 1 - ease(1.2, 3.7, Math.abs(offset));
      x =
        roadX(d) +
        offset +
        slide * driftRoom * (1.48 * Math.sin(0.06 * (d - 136)));
      y = slope(d) + 0.644;
      if (d >= cliff) {
        mode = "fall";
        entry = speed;
        hit(114, 42, 0.14, 0.42);
      }
    } else if (mode !== "fly") d += speed * dt;
    if (mode === "fall" || mode === "change") {
      // Ballistic arc through open air. Preserve its slope through ignition,
      // then flare the wings to arrest the descent with continuous velocity.
      const elapsed = (Math.min(d, ignition) - cliff) / entry;
      const g = 12.8;
      const drop = 0.644 - 0.042 * elapsed * entry - 0.5 * g * elapsed ** 2;
      const slopeAtDrop = -0.042 - (g * elapsed) / entry;
      roll = elapsed * 5.89 + 0.14 * Math.sin(3 * elapsed);
      pitch = -0.042 - elapsed * (2.16 + 0.41 * elapsed);
      y = drop;
      steering = smooth(steering, 0, 3.6);
      offset += steering * dt;
      x = offset;
      if (previous < ignition - 15 && d >= ignition - 15) rupture("metal");
      if (previous < ignition + 23 && d >= ignition + 23) rupture("wings");
      if (d >= ignition) {
        if (mode === "fall") {
          mode = "change";
          rupture("roar");
          flash = 1;
          hit(49, 240, 0.36, 1.06);
          fx.burst(V(x, y, -d), drake.glow, 1.16);
        }
        const u = (d - ignition) / (launch - ignition);
        y =
          lerp(drop, height(launch), ease(0, 1, u)) +
          slopeAtDrop * (launch - ignition) * u * (1 - u) ** 2;
        roll += 5.6 * (1 - (1 - u) ** 2);
        pitch -= u * 5;
        vy =
          ((height(launch) - drop) * 6 * u * (1 - u) * entry) /
            (launch - ignition) +
          slopeAtDrop * entry * (1 - u) * (1 - 3 * u);
        if (d >= launch) {
          mode = "fly";
          vy = 0;
          steering = 0;
        }
      }
    }
    if (mode === "fly") {
      flightTime += dt;
      const prevX = x,
        prevY = y;
      const timber = forest(d);
      // Use normalized offsets so that turns taper into the narrower ravines.
      steering = smooth(steering, steer * 1.14, 4.3);
      climb = smooth(climb, rise * 0.95, 3.7);
      const room = width(d);
      offset = clamp(
        offset +
          (steering * room * Math.max(0, 1 - (offset / room) ** 2) -
            offset * 0.31) *
            dt,
        -room,
        room,
      );
      lift = clamp(lift + (climb * (1 - lift * lift) - lift * 0.2) * dt, -1, 1);
      const descent = (height(d + 10) - height(d)) / 10;
      // Aerodynamic drag, gravity projected along the flight path and
      // thrust from the loaded part of each downstroke, in m/s².
      const push = effort * Math.max(0, -Math.cos(phase - 0.26));
      const gradient = descent + 0.29 * climb;
      const acceleration =
        10.3 +
        10.6 * push -
        (19.2 * gradient) / Math.hypot(1, gradient) -
        0.0054 * speed * speed -
        1.92 * bank * bank -
        1.64 * timber;
      speed = clamp(speed + acceleration * dt, 32, 61);
      pressure = smooth(pressure, push, 6);
      if (alreadyFlying) d += speed * dt;
      const sway = ease(0, 2, flightTime);
      x =
        east(d) +
        offset +
        sway * (0.84 * Math.sin(t * 1.24) + 0.33 * Math.sin(t * 2.3));
      y =
        height(d) +
        lift * (lift < 0 ? 19 - 17.8 * timber : 21) +
        sway *
          (0.62 * Math.sin(t * 1.87) +
            0.39 * Math.sin(phase - 0.9) * effort +
            0.36 * pressure);
      // The river supplies the low point of the manoeuvre. Pitch levels
      // before the fin brushes the surface, then the exit trades speed for lift.
      glide = riverRun(d, x, lift);
      const clearance = 4.44 + 0.23 * Math.sin(t * 3.09) + 0.49 * climb;
      y = lerp(y, Math.max(y - 16, waterLevel(d) + clearance), glide);
      if (dt > 0) {
        vx = smooth(vx, (x - prevX) / dt, 6.2);
        vy = smooth(vy, (y - prevY) / dt, 6.2);
      }
      const turn =
        (east(d + 30) - 2 * east(d) + east(d - 30)) * (speed / 30) ** 2;
      // Integrate angular velocity in bounded steps so the outside wing
      // keeps its momentum on a reversal, even on a slow display.
      // The neck follows the next bend before the delayed bank reaches it.
      const ahead = speed * 0.86;
      const future = (east(d + ahead + 10) - east(d + ahead - 10)) / 20;
      anticipation = smooth(
        anticipation,
        clamp(
          Math.atan(future) - Math.atan(vx / speed) + 0.22 * steering,
          -0.52,
          0.52,
        ),
        6,
      );
      const targetBank = clamp(
        Math.atan2(turn, 14.2) + steering * 0.56 + vx * 0.007,
        -1,
        1,
      );
      const steps = Math.max(1, Math.ceil(dt * 90));
      for (let i = 0; i < steps; i++) {
        const h = dt / steps;
        rollRate += (52 * (targetBank - bank) - 11.4 * rollRate) * h;
        bank = clamp(bank + rollRate * h, -1, 1);
      }
      pursuit = smooth(pursuit, vx / speed, 5.8);
      wet = smooth(wet, Math.max(storm(d), 0.48 * moisture(d, y)), 1.63);
      if (action && !fire) hit(187, 51, 0.31, 0.47);
      fire = smooth(fire, +action, 11);
      if (fire < 0.001) fire = 0;
    }
    const change = ease(ignition, launch, d),
      fall = ease(cliff, cliff + 42, d),
      fly = mode === "fly",
      road = mode === "drive";
    const arc = trick.step(
      dt,
      y + 132 - 1.75 * Math.cos(d * 0.0048),
      lift,
      width(d) - Math.abs(offset),
    );
    const airborne = fly || mode === "change";
    vehicle.visible = d < ignition + 38;
    shadow.visible = road;
    drake.root.visible = airborne;
    if (vehicle.visible || mode === "change") {
      vehicle.position.set(x, y, -d);
      const yaw =
        -slide * 0.47 -
        Math.atan(
          (road ? (roadX(d + 1) - roadX(d - 1)) * 0.5 : 0) + steering * 0.021,
        );
      vehicle.rotation.set(
        road ? -0.042 : pitch,
        yaw,
        road ? -steering * 0.005 : roll,
        "YXZ",
      );
      vehicle.scale.setScalar(1);
      shadow.position.set(x, slope(d) + 0.024, -d);
      shadow.rotation.z = yaw;
      wheels(d);
    }
    if (d < cliff + 21) drift.update(d, vehicle);
    if (airborne) {
      const dive = ease(2, 21, -vy);
      effort = smooth(
        effort,
        fly
          ? clamp(
              0.48 +
                0.41 * Math.sin(0.93 * flightTime) +
                vy * 0.034 +
                0.18 * Math.abs(bank) +
                0.16 * climb,
              0.04,
              1,
            )
          : 1,
        3.4,
      );
      phase += dt * (2.56 + 1.96 * effort + 0.28 * pressure);
      drake.root.position.set(x + arc.x, y + arc.y, -d);
      drake.root.scale.setScalar(
        0.13 + 0.87 * Math.pow(ease(ignition, ignition + 38, d), 0.57),
      );
      drake.root.rotation.set(
        (0.84 - 0.57 * glide) * Math.atan2(vy, speed) +
          0.18 * Math.sin(change * Math.PI) +
          arc.pitch,
        -Math.atan2(vx, speed) * 0.86,
        -bank * (0.72 - 0.56 * glide) + arc.roll,
        "YXZ",
      );
      drake.animate(
        t,
        Math.max(
          arc.tuck,
          1 - ease(ignition + 8, ignition + 34, d) + change * dive * 0.08,
        ),
        fire,
        true,
        bank,
        phase,
        effort * (1 - arc.tuck) * (1 - 0.91 * glide),
        drake.root.rotation.x,
        false,
        1,
        wet,
        0,
        storm(d),
        anticipation,
        land.reaction(d),
      );
      if (fly) {
        // Clearance follows the loaded wing, including barrel rolls.
        if (glide > 0) {
          let low = Infinity;
          for (const joint of drake.tips) {
            joint.getWorldPosition(tip);
            low = Math.min(low, tip.y - waterLevel(-tip.z));
          }
          drake.root.position.y += Math.max(0, 0.68 - low);
        }
        const reach = glide * (1 - ease(0, 0.39, arc.tuck));
        const fin = drake.trailPoint(reach);
        const level = land.wash.update(t, fin, reach, drake);
        if (level > 0.38 && impact <= 0.38) hit(95, 34, 0.19, 0.32);
        impact = level;
      }
      const angle = 0.43 * glide * fire * (1 - ease(0, 0.38, arc.tuck));
      drake.head.rotation.x -= angle * 0.38;
      drake.fx(t, fire, true, angle);
      land.jet.update(t, drake, angle, fire);
    }
    transform.update(d, drake);
    if (road) {
      cam.set(
        roadX(d - 6.2) + offset * 0.84 + slide * 1.36,
        slope(d) + 2.46 + portrait * 0.33,
        -d + 6.1 + portrait * 0.76 + boost * 0.36,
      );
      look.set(
        lerp(roadX(d + 8) + offset * 0.58, x - 0.67, slide),
        slope(d) + 0.77,
        -d - 8,
      );
      cam.y -= 0.36 * slide;
      cam.z -= 0.56 * slide;
    } else {
      const dist = lerp(
        6.1 + portrait * 0.76 + boost * 0.36 + fall * 1.5,
        19.6 +
          (portrait - 1) * 10.4 -
          (reduced ? 0 : 0.68 * pressure) +
          2.4 * ease(105, 123, -y),
        ease(ignition - 10, ignition + 40, d),
      );
      const direction = clamp(
        (0.34 * vx) / speed + 0.66 * pursuit,
        -0.68,
        0.68,
      );
      cam.set(
        x -
          0.16 * offset * (1 - fall) -
          0.68 * direction * dist +
          Math.sin(fall * Math.PI) * 0.62,
        y +
          lerp(
            2.46 + portrait * 0.33 - 0.644 + fall * 4.05,
            6.13 - vy * 0.147 + (reduced ? 0 : 0.22 * pressure),
            change,
          ),
        -d + dist * (1 - 0.16 * direction ** 2),
      );
      look.set(
        x + direction * 6,
        y +
          lerp(
            0.126 - fall * 1.22 - 1.65 * ease(ignition, ignition + 23, d),
            1.34 + vy * 0.109 - 1.55 * ease(105, 123, -y),
            change,
          ),
        -d - lerp(8 - 4 * fall, 8, change),
      );
    }
    if (!road && d < launch) {
      const rush =
        ease(cliff, cliff + 31, d) * (1 - ease(ignition - 7, ignition + 24, d));
      if (!reduced) {
        cam.z -= rush * 1.85;
        cam.x += rush * 1.17;
        cam.y -= rush * 1.03;
      }
    }
    if (airborne) {
      // Keep the water line and the tail in frame, even in portrait.
      cam.y += arc.y * 0.41 - (reduced ? 0 : glide * 1.1);
      look.y -= glide * 2.64;
      if (!reduced) cam.z += glide * 0.48;
      cam.z += arc.tuck * 4.5;
      look.y += arc.y * 0.85;
      look.x += arc.x * 0.72;
      wake.frame(
        t,
        drake,
        camera,
        d,
        x + arc.x,
        y + arc.y,
        bank,
        pressure,
        arc.tuck,
      );
    }
    fx.frame(dt);
    flare.visible = flash > 0;
    flare.position.set(x, y + 1, -d + 2);
    flare.scale.setScalar((reduced ? 2.5 : 5.1) * flash);
    flare.material.opacity = flash * (reduced ? 0.2 : 0.39);
    radiance.position.copy(flare.position);
    radiance.intensity = flash * (reduced ? 8 : 14);
    const shock = land.gate.update(d, fire, drake, radiance, t);
    const plunge = fly ? ease(2, 24, -vy) : fall;
    const burst =
      ease(ignition + 7, ignition + 20, d) *
      (1 - ease(ignition + 23, launch + 5, d));
    surge = smooth(
      surge,
      clamp(
        0.46 * plunge +
          0.34 * arc.tuck +
          0.3 * boost +
          0.28 * glide +
          0.86 * burst,
        0,
        1,
      ),
      7.6,
    );
    const motion = reduced ? 0 : Math.min(1, surge + shock * 0.64);
    const recoil = reduced ? 0 : flash * flash + shock * 1.45;
    cam.x +=
      recoil * 0.105 * Math.sin(t * 75) + motion * 0.025 * Math.sin(t * 28);
    cam.y +=
      recoil * 0.077 * Math.cos(t * 49) + motion * 0.036 * Math.sin(t * 16);
    camera.userData ??= {};
    camera.userData.current = motion;
    camera.userData.wet = reduced
      ? 0
      : Math.max(storm(d) * 0.81, impact * 0.62, moisture(d, y) * 0.44);
    camera.userData.clock = t;
    camera.fov =
      motion * 5.4 +
      lerp(
        56 + boost * 6 + fall * 4,
        56 + clamp((speed - 40) * 0.46, 0, 8),
        change,
      ) +
      Math.min(20, (portrait - 1) * 21);
    camera.updateProjectionMatrix();
    camera.lookAt(look);
    camera.rotateZ(
      -bank * (reduced ? 0.042 : 0.115) - (reduced ? 0 : arc.rate * 0.092),
    );
    const velocity =
      Math.hypot(
        speed,
        vx,
        mode === "fall" ? -1.8 - (12.8 * (d - cliff)) / entry : vy,
      ) * 3.6;
    const weather = land.frame(
      d,
      t,
      camera,
      scene,
      lighting,
      x + arc.x,
      y + arc.y,
      drake,
    );
    mix(
      mode,
      velocity,
      fire > 0.24 || flash > 0.37 || boost > 0.72,
      weather,
      fly
        ? Math.max(
            arc.tuck,
            (1 - 0.91 * glide) * effort * Math.max(0, -Math.cos(phase)),
          )
        : 0,
      impact,
    );
    update({
      speed: velocity,
      mode: fly ? "fly" : road ? "drive" : "fall",
      progress: Math.min(1, d / finish),
    });
    if (d >= finish) {
      finished = true;
      ending();
    }
  }
  return {
    sky: land.sky,
    reflect: land.reflect,
    // Briefly hold the reveal between the panel release and first downstroke.
    // Keep physics, rig, atmospheric effects and camera on one clock.
    playbackRate() {
      if (reduced) return 1;
      const open =
        ease(ignition - 27, ignition - 8, d) *
        (1 - ease(ignition + 22, ignition + 43, d));
      return 1 - 0.52 * open;
    },
    start,
    frame,
    roll(side) {
      if (mode !== "fly" || finished || !trick.begin(side, speed)) return false;
      hit(114, 46, 0.19, 0.47);
      return true;
    },
    subject() {
      return vehicle.visible
        ? vehicle.position.clone().add(V(0, 0.79, 0))
        : drake.root.position.clone().add(V(0, 1, 0));
    },
    hide() {
      world.visible = false;
    },
  };
}
