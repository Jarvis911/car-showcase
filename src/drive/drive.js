import { resolution } from "../resolution";
import { motor } from "./sound";
import { createStage } from "../tour/stage";
import { createFilm } from "../tour/film";
import { hud } from "./hud";
import * as T from "three";
import { routes, vehicleList } from "../tour/palettes";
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
  const stage = createStage(renderer, scene, model);
  const { camera, world, player } = stage;
  const interpolated = newRun();
  const trafficGroup = new T.Group();
  world.add(trafficGroup);
  const {
    update: traffic,
    map,
    tintTraffic,
  } = makeTraffic(trafficGroup, interpolated.cars.length);
  const film = createFilm({ stage, request, iconButton, leave, renderer });
  let filming = false,
    loading = false,
    route,
    car,
    version = 0;
  const minimalMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const display = hud();
  const canvas = renderer.domElement;
  const studioLabel = canvas.getAttribute("aria-label");
  const { parts } = model;
  const tail = new T.SpriteMaterial({
    map,
    color: 0xff0022,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const guides = new T.Group();
  player.add(guides);
  for (const side of [-1, 1]) {
    const lens = new T.Sprite(tail);
    lens.position.set(0.61 * side, 0.767, -2.13);
    lens.scale.set(0.73, 0.23, 1);
    guides.add(lens);
  }
  // Manual cameras skip hidden brake hardware and internal detail. Restore
  // visibility before switching to any Film shot or returning to the studio.
  const culled = new Set();
  function trim() {
    for (const object of culled) object.visible = true;
    culled.clear();
    if (car !== "porsche") return;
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
    started;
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
    if (!active || paused || filming || loading) return;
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
    stage.cabin(cockpit && car === "porsche");
    trim();
    $("cam").setAttribute(
      "aria-label",
      cockpit
        ? "Chase camera (C)"
        : car === "porsche"
          ? "Cockpit camera (C)"
          : "Hood camera (C)",
    );
    $("cam").dataset.tip = $("cam").getAttribute("aria-label");

    request();
  }
  $("race").tabIndex = -1;
  $("garage").onclick = $("quit").onclick = leave;
  $("cam").onclick = switchCamera;
  $("film-race").onclick = () => (location.hash = "film/" + route + "/" + car);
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
    engine.update(state, false, sound && !paused, cockpit, car);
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
    if (!active || filming || loading || e.altKey || e.ctrlKey || e.metaKey)
      return;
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
    if (active && !filming && !loading && bindings[e.code] === "brake")
      request();
  });
  addEventListener("blur", () => {
    if (started) pause();
    else resetInput();
  });
  document.addEventListener("visibilitychange", () => {
    if (!active || filming || loading) return;
    if (document.hidden && started) pause();
    if (document.hidden) engine?.update(state, false, false);
    if (active && !document.hidden && !paused) {
      if (sound) engine.resume();
      request();
    }
  });
  const wheels = ["frontL", "frontR", "rearL", "rearR"];
  function render(now) {
    if (loading) return false;
    if (filming) return film.render(now);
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
    const { x, vx, distance, speed } = view;
    const aspect = innerWidth / innerHeight;
    const reduced = minimalMotion.matches;
    const pace = reduced ? 0 : speed / 296;
    const lens = Math.max(0.395, 0.321 / aspect) * (1 + 0.115 * pace);
    const pitch = cockpit ? 0.134 : Math.atan(lens * 0.112);
    const yaw = -vx / (29 + speed * 0.24);
    view.yaw = yaw;
    const frame = stage.place(view, input.brake, cockpit);
    const curve = frame.offset;
    traffic(view, curve);
    tail.opacity = cockpit ? 0 : input.brake ? 0.71 : 0.29;
    if (cockpit && car !== "porsche") {
      camera.position.set(x, 1.18, -0.94);
      camera.rotation.set(-0.148, yaw * 0.52, 0, "YXZ");
      camera.fov = aspect < 0.92 ? 85 : 68;
    } else if (cockpit) {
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
    if (
      renderer.getPixelRatio() !== ratio ||
      canvas.width !== Math.floor(innerWidth * ratio) ||
      canvas.height !== Math.floor(innerHeight * ratio)
    )
      renderer.setDrawingBufferSize(innerWidth, innerHeight, ratio);
    stage.develop(view, input.brake, cockpit, reduced, false, (reverse) =>
      traffic(view, curve, reverse),
    );
    display.update(view, curve, high, cockpit, routes[route]);
    if (!document.body.classList.contains("ready")) {
      document.body.classList.add("ready");
      $("race").focus({ preventScroll: true });
    }
    engine?.update(
      state,
      input.gas && !input.brake,
      sound && !paused && !document.hidden,
      cockpit,
      car,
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
  function stopMode() {
    clearTimeout(idleTimer);
    if (filming) film.close();
    else if (!loading && state) {
      save();
      resetInput();
      engine?.update(state, false, false);
      if (cockpit) switchCamera();
      for (const object of culled) object.visible = true;
      culled.clear();
    }
    started = false;
    $("race").hidden = true;
    document.body.classList.remove("driving", "filming");
  }
  async function enter(id, vehicle, isFilm) {
    const generation = ++version;
    if (active) stopMode();
    active = loading = true;
    route = id;
    car = vehicle;
    filming = isFilm;
    const label = routes[id].label;
    const banner = $("location-loading");
    document.body.classList.add("tour-loading");
    banner.hidden = false;
    banner.dataset.route = id;
    $("location-title").textContent = label;
    $("location-note").textContent = "Loading " + routes[id].subtitle;
    $("location-retry").hidden = true;
    $("location-exit").onclick = leave;
    $("location-retry").onclick = () => enter(id, vehicle, isFilm);
    try {
      if (!(await stage.load(id, vehicle, !isFilm)) || generation !== version)
        return;
      tintTraffic(routes[id]);
      trafficGroup.visible = !isFilm;
      guides.visible = !isFilm && car === "porsche";
      if (filming) film.open(id, vehicle);
      else {
        trim();
        const name = "Drive in " + label;
        canvas.setAttribute(
          "aria-label",
          name +
            ". Hold W or Up to accelerate, steer with the arrow keys and press P to pause.",
        );
        $("race").setAttribute("aria-label", name);
        $("cam").dataset.tip =
          car === "porsche" ? "Cockpit camera (C)" : "Hood camera (C)";
        $("cam").setAttribute("aria-label", $("cam").dataset.tip);
        document.body.classList.add("driving");
        $("race").hidden = false;
        restart();
      }
      // Leave the route artwork visible until the first complete frame.
      const now = await new Promise(requestAnimationFrame);
      if (generation !== version) return;
      loading = false;
      render(now);
      document.body.classList.add("ready");
      document.body.classList.remove("tour-loading", "linked-tour");
      banner.hidden = true;
      if (isFilm) $("film-ui").focus({ preventScroll: true });
      else $("race").focus({ preventScroll: true });
      request();
    } catch (err) {
      if (generation !== version) return;
      if (!loading) stopMode();
      loading = true;
      console.error(err);
      $("location-note").textContent =
        "Couldn’t load " +
        label +
        " or the " +
        vehicleList[vehicle].model +
        ". Check your connection.";
      $("location-retry").hidden = false;
      $("location-retry").focus({ preventScroll: true });
    }
  }
  return {
    get active() {
      return active;
    },
    get lastFile() {
      return film.lastFile;
    },
    render,
    enter,
    leave() {
      version++;
      active = false;
      stopMode();
      stage.release();
      loading = false;
      $("location-loading").hidden = true;
      document.body.classList.remove("tour-loading", "linked-tour");
      canvas.setAttribute("aria-label", studioLabel);
    },
  };
}
