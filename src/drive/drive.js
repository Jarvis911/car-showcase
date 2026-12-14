import { resolution } from "../resolution";
import { motor } from "./sound";
import { coachwork } from "./coachwork";
import { rearView } from "./mirror";
import { hud } from "./hud";
import * as T from "three";
import { lens as optics } from "./lens";
import { lightCity } from "./lighting";
import { city } from "./city";
import { makeTraffic } from "./traffic";
import { advance, newRun, sampleRun } from "./run";

const $ = (id) => document.getElementById(id);
const bindings = {
  ArrowUp: "gas",
  KeyW: "gas",
  ArrowDown: "brake",
  KeyS: "brake",
  Space: "brake",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
};
const bestKey = "gt3-brickell-best";
export function createDrive({
  renderer,
  scene,
  model,
  request,
  iconButton,
  leave,
}) {
  const camera = new T.PerspectiveCamera(48, 1, 0.04, 570);
  const world = new T.Scene();
  const { update: animateCity, panes } = city(world);
  const finish = coachwork(model, world, panes);
  const interpolated = newRun();
  const { update: traffic, map } = makeTraffic(world, interpolated.cars.length);
  const light = lightCity(renderer, world);
  const cameraFX = optics(renderer);
  const minimalMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const display = hud();
  const canvas = renderer.domElement;
  const studioLabel = canvas.getAttribute("aria-label");
  const player = new T.Group();
  player.rotation.y = Math.PI;
  world.add(player);
  const mirror = rearView(renderer, world, model, player);
  const { root, parts, materials } = model;
  const tail = new T.SpriteMaterial({
    map,
    color: 0xff0022,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  for (const side of [-1, 1]) {
    const lens = new T.Sprite(tail);
    lens.position.set(0.61 * side, 0.767, -2.13);
    lens.scale.set(0.73, 0.23, 1);
    player.add(lens);
  }
  // Both cameras are fixed to this car. Skip the brakes and internal detail
  // obscured by the body, and restore each object's original visibility on exit.
  const culled = new Set();
  function trim() {
    for (const object of culled) object.visible = true;
    culled.clear();
    function hide(object) {
      if (object?.visible) {
        culled.add(object);
        object.visible = false;
      }
    }
    for (const wheel of wheels) {
      hide(parts["brake" + wheel]);
      if (cockpit || wheel.startsWith("front")) hide(parts[wheel]);
    }
    if (cockpit) {
      hide(parts.deck);
      // Beyond the driver's field of view: rear diffuser, exhaust, tail
      // lights, front bumper and wheel hardware. Keep the dash and A-pillars.
      for (const [a, b] of [
        [24, 36],
        [78, 123],
        [143, 144],
        [146, 146],
        [205, 210],
        [212, 221],
        [228, 248],
      ]) {
        for (let i = a; i <= b; i++) hide(model.meshes[i]);
      }
    } else {
      for (const [a, b] of [
        [32, 40],
        [78, 121],
        [127, 135],
        [166, 171],
        [183, 193],
        [194, 204],
        [212, 221],
        [232, 255],
      ]) {
        for (let i = a; i <= b; i++) hide(model.meshes[i]);
      }
      hide(parts.hood);
      hide(parts.steering);
      hide(parts.tach);
      hide(parts.chrono);
      for (let i = 149; i <= 165; i++) hide(model.meshes[i]);
    }
  }
  const held = new Map(),
    keys = new Set(),
    input = {};
  let pendingSteer = 0,
    idleTimer = 0;
  function press(control) {
    if (control === "gas") play();
    if (control === "brake") request();
    if (control === "left" || control === "right")
      pendingSteer = control === "left" ? -1 : 1;
  }
  let active = false,
    cockpit = false,
    sound = false,
    engine,
    last,
    state,
    paused,
    started,
    shadows;
  const quality = resolution();
  let high = 0,
    best = 0;
  try {
    best = Number(localStorage.getItem(bestKey)) || 0;
    high = Number(localStorage.getItem(bestKey + "-pts")) || 0;
  } catch {}
  function resetInput() {
    keys.clear();
    held.clear();
    pendingSteer = 0;
    document
      .querySelectorAll(".pedals .held")
      .forEach((b) => b.classList.remove("held"));
  }
  function play() {
    if (paused || !active) return;
    if (!started) {
      started = true;
      $("drive-hint").hidden = true;
      last = performance.now();
      request();
    }
    if (sound) engine.resume();
  }
  function save() {
    if (state.score > high) {
      high = state.score;
      try {
        localStorage.setItem(bestKey + "-pts", String(high));
      } catch {}
    }
    if (state.distance > best) {
      best = state.distance;
      try {
        localStorage.setItem(bestKey, String(best));
      } catch {}
    }
  }
  function restart() {
    resetInput();
    if (cockpit) mirror.release();
    paused = started = false;
    state = newRun();
    last = 0;
    if (sound) engine.resume();
    for (const item of $("race").children) item.inert = false;
    $("race-dialog").hidden = true;
    $("drive-hint").hidden = false;
    $("race").focus({ preventScroll: true });
    request();
  }
  function pause() {
    if (!active || paused) return;
    paused = true;
    clearTimeout(idleTimer);
    resetInput();
    save();
    for (const item of $("race").children)
      item.inert = item.id !== "race-dialog";
    engine?.update(state, false, false);
    display.results(state, best, high);
    $("race-dialog").hidden = false;
    $("resume").hidden = state.crashed;
    $(state.crashed ? "retry" : "resume").focus({ preventScroll: true });
  }
  function resume() {
    if (!paused || state.crashed) return;
    paused = false;
    if (sound) engine.resume();
    last = performance.now();
    for (const item of $("race").children) item.inert = false;
    $("race-dialog").hidden = true;
    $("race").focus({ preventScroll: true });
    request();
  }
  function switchCamera() {
    cockpit = !cockpit;
    if (!cockpit) mirror.release();
    trim();
    $("cam").setAttribute(
      "aria-label",
      cockpit ? "Chase camera (C)" : "Cockpit camera (C)",
    );
    $("cam").dataset.tip = $("cam").getAttribute("aria-label");
    model.meshes[262].material.opacity = cockpit ? 0.09 : 0.88;
    request();
  }
  $("race").tabIndex = -1;
  $("garage").onclick = $("quit").onclick = leave;
  $("cam").onclick = switchCamera;
  $("wide").hidden = !document.fullscreenEnabled;
  $("wide").onclick = () => $("full").click();
  function fullscreenIcon() {
    const wide = !!document.fullscreenElement;
    iconButton(
      "wide",
      wide ? "minimize" : "maximize",
      wide ? "Exit fullscreen" : "Enter fullscreen",
    );
  }
  document.addEventListener("fullscreenchange", fullscreenIcon);
  if (document.fullscreenElement) fullscreenIcon();
  $("hold").onclick = pause;
  $("resume").onclick = resume;
  $("retry").onclick = restart;
  $("audio").hidden = !window.AudioContext;
  $("audio").onclick = () => {
    if (!window.AudioContext) return;
    engine ??= motor();
    sound = !sound;
    if (sound) engine.resume();
    iconButton(
      "audio",
      sound ? "volume-2" : "volume-x",
      sound ? "Mute engine" : "Turn on engine sound",
    );
    engine.update(state, false, sound && !paused, cockpit);
  };
  document.querySelectorAll(".pedals button").forEach((btn) => {
    btn.onpointerdown = (e) => {
      if (paused) return;
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      held.set(e.pointerId, btn.dataset.control);
      btn.classList.add("held");
      press(btn.dataset.control);
    };
    btn.onlostpointercapture =
      btn.onpointerup =
      btn.onpointercancel =
        (e) => {
          held.delete(e.pointerId);
          if (btn.dataset.control === "brake" && active) request();
          if (![...held.values()].includes(btn.dataset.control))
            btn.classList.remove("held");
        };
  });
  addEventListener("keydown", (e) => {
    if (!active || e.altKey || e.ctrlKey || e.metaKey) return;
    if (
      e.code === "Space" &&
      e.target.tagName === "BUTTON" &&
      (!started || paused)
    )
      return;
    if (bindings[e.code]) e.preventDefault();
    if (e.repeat) return;
    if (e.code === "Escape") {
      leave();
      return;
    }
    if (e.code === "KeyP") {
      paused ? resume() : pause();
      return;
    }
    if (e.code === "KeyR") {
      save();
      engine?.update(state, false, false);
      restart();
      return;
    }
    if (paused) return;
    if (e.code === "KeyC") switchCamera();
    if (bindings[e.code]) {
      keys.add(e.code);
      press(bindings[e.code]);
    }
  });
  addEventListener("keyup", (e) => {
    keys.delete(e.code);
    if (active && bindings[e.code] === "brake") request();
  });
  addEventListener("blur", () => {
    if (started) pause();
    else resetInput();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && started) pause();
    if (document.hidden) engine?.update(state, false, false);
    if (active && !document.hidden && !paused) {
      if (sound) engine.resume();
      request();
    }
  });
  const wheels = ["frontL", "frontR", "rearL", "rearR"];
  function render(now) {
    clearTimeout(idleTimer);
    const interval = last ? (now - last) / 1000 : 0;
    const dt = T.MathUtils.clamp(interval, 0, 0.15);
    if (started && !paused) quality.sample(interval);
    last = now;
    for (const k of ["left", "right", "gas", "brake"]) input[k] = false;
    for (const k of keys) input[bindings[k]] = true;
    for (const v of held.values()) input[v] = true;
    if (started && !paused) {
      input.tap = pendingSteer;
      pendingSteer = 0;
      advance(state, input, dt);
    } else if (!paused && !minimalMotion.matches) {
      state.time += dt;
    }
    const view = sampleRun(state, interpolated);
    const { x, vx, distance, speed, rpm, gear } = view;
    const aspect = innerWidth / innerHeight;
    const reduced = minimalMotion.matches;
    const pace = reduced ? 0 : speed / 296;
    const lens = Math.max(0.395, 0.321 / aspect) * (1 + 0.115 * pace);
    const pitch = cockpit ? 0.134 : Math.atan(lens * 0.112);
    const frame = animateCity(distance, view.time);
    const curve = frame.offset;
    traffic(view, curve);
    const yaw = -vx / (29 + speed * 0.24);
    player.position.x = x;
    player.rotation.y = Math.PI + yaw;
    root.rotation.z = -vx * 0.0022;
    root.rotation.x = input.brake && speed > 0 ? 0.014 : 0;
    parts.steering.rotation.z = vx * 0.126;
    for (const w of wheels) {
      parts["rim" + w].rotation.x = parts["tyre" + w].rotation.x =
        distance / 0.354;
    }
    tail.opacity = cockpit ? 0 : input.brake ? 0.71 : 0.29;
    for (const id of [72, 73])
      materials[id].emissiveIntensity = input.brake ? 8.7 : 2.63;
    light(distance, frame);
    finish.update(view, cockpit, input.brake);
    if (cockpit) {
      model.dashboard(
        Math.round(rpm / 50) * 50,
        false,
        Math.round(speed),
        gear,
      );
      camera.position
        .set(0.3438, 1.032, -0.025)
        .applyQuaternion(player.quaternion);
      camera.position.x += x;
      camera.rotation.set(-pitch, yaw * 0.48, 0, "YXZ");
      camera.fov = aspect < 0.92 ? 88 : 69;
    } else {
      camera.position.set(
        x - (reduced ? 0 : vx * 0.053),
        1.79 +
          Math.max(0, lens - 0.42) * 3.3 +
          0.006 * pace * Math.sin(distance * 1.29),
        7.45 + 0.15 * pace + (reduced ? 0 : 0.18 * view.shift),
      );
      camera.rotation.set(
        -pitch,
        reduced ? 0 : -vx * 0.0046,
        reduced ? 0 : vx * 0.0028,
        "YXZ",
      );
      camera.fov = (2 * Math.atan(lens) * 180) / Math.PI;
    }
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const ratio = quality.ratio(
      innerWidth,
      innerHeight,
      T.MathUtils.clamp(devicePixelRatio, 1.32, 1.85),
    );
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    if (cockpit && aspect > 1.09) {
      mirror.render(view, (reverse) => {
        animateCity(distance, view.time, reverse);
        traffic(view, curve, reverse);
      });
    }
    cameraFX.render(world, camera, view, cockpit, reduced);
    display.update(view, curve, high, cockpit);
    if (!document.body.classList.contains("ready")) {
      document.body.classList.add("ready");
      $("race").focus({ preventScroll: true });
    }
    engine?.update(
      state,
      input.gas && !input.brake,
      sound && !paused && !document.hidden,
      cockpit,
    );
    if (state.crashed && !paused) pause();
    if (!speed && !input.gas && !paused) {
      started = false;
      $("drive-hint").hidden = false;
    }
    // Keep the far carriageway and train alive at a bounded rate while
    // staged. No background updates in a hidden tab or at reduced motion.
    if (!started && !paused && !reduced && !document.hidden)
      idleTimer = setTimeout(request, 60);
    return started && !paused;
  }
  return {
    get active() {
      return active;
    },
    render,
    enter() {
      active = true;

      shadows = scene.children.filter((o) => o.isMesh);
      player.add(root, ...shadows);
      finish.enter();
      model.lights(true);
      trim();
      canvas.setAttribute(
        "aria-label",
        "Miami drive. Hold W or Up to accelerate, steer with the arrow keys and press P to pause.",
      );
      document.body.classList.add("driving");
      $("race").hidden = false;
      restart();
    },
    leave() {
      clearTimeout(idleTimer);
      active = false;
      started = false;
      save();
      resetInput();
      engine?.update(state, false, false);
      if (cockpit) switchCamera();
      $("race").hidden = true;
      canvas.setAttribute("aria-label", studioLabel);
      document.body.classList.remove("driving");
      for (const object of culled) object.visible = true;
      culled.clear();
      scene.add(root, ...shadows);
      finish.leave();
      cameraFX.release();
      root.rotation.set(0, 0, 0);
      parts.steering.rotation.z = 0;
      for (const w of wheels)
        parts["rim" + w].rotation.x = parts["tyre" + w].rotation.x = 0;
      for (const id of [72, 73]) materials[id].emissiveIntensity = 1;
      model.dashboard(900);
    },
  };
}
