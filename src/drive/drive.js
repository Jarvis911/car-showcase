import * as T from "three";
import { city } from "./city";
import { makeTraffic } from "./traffic";
import { advance, newRun } from "./run";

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
function motor() {
  const ctx = new AudioContext(),
    master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const voices = [1, 1.5, 3, 4.5, 6, 9, 12].map((order, i) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    gain.gain.value = [0.21, 0.12, 0.52, 0.1, 0.19, 0.092, 0.044][i];
    osc.connect(gain).connect(master);
    osc.start();
    return { osc, order };
  });
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const noise = buffer.getChannelData(0);
  for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
  const air = ctx.createBufferSource(),
    intake = ctx.createBiquadFilter(),
    level = ctx.createGain();
  air.buffer = buffer;
  air.loop = true;
  intake.type = "bandpass";
  intake.Q.value = 0.8;
  air.connect(intake).connect(level).connect(master);
  air.start();
  return {
    resume() {
      ctx.resume().catch(() => {});
    },
    update(rpm, gas, playing) {
      for (const { osc, order } of voices)
        osc.frequency.setTargetAtTime(
          (rpm * order) / 60,
          ctx.currentTime,
          0.047,
        );
      intake.frequency.setTargetAtTime(
        150 + rpm * 0.134,
        ctx.currentTime,
        0.08,
      );
      level.gain.setTargetAtTime(gas ? 0.66 : 0.17, ctx.currentTime, 0.08);
      master.gain.setTargetAtTime(
        playing ? (gas ? 0.135 : 0.055) : 0,
        ctx.currentTime,
        0.045,
      );
    },
  };
}
export function createDrive({
  renderer,
  scene,
  model,
  request,
  iconButton,
  leave,
}) {
  const camera = new T.PerspectiveCamera(48, 1, 0.025, 420);
  const world = new T.Scene();
  const animateCity = city(world);
  const { cars, map } = makeTraffic(world);
  const sun = new T.DirectionalLight(0xffbe92, 3.15);
  sun.position.set(-8, 5, -11);
  const fill = new T.DirectionalLight(0xff9eaf, 1.1);
  fill.position.set(3, 3, 6);
  world.add(sun, fill, new T.HemisphereLight(0xffe6f6, 0x534586, 1.09));
  world.fog = new T.FogExp2(0xffb093, 0.0068);
  const player = new T.Group();
  player.rotation.y = Math.PI;
  world.add(player);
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
    lens.scale.set(0.9, 0.29, 1);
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
    if (cockpit) hide(parts.deck);
    else {
      hide(parts.steering);
      hide(parts.tach);
      hide(parts.chrono);
      for (let i = 149; i <= 165; i++) hide(model.meshes[i]);
    }
  }
  const held = new Map(),
    keys = new Set(),
    input = {};
  let pendingSteer = 0;
  function press(control) {
    if (control === "gas") play();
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
  let best = 0,
    budget = 1480000,
    frames = 0,
    avgFrame = 0.017;
  try {
    best = Number(localStorage.getItem(bestKey)) || 0;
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
    for (const item of $("race").children) item.inert = false;
    $("race-dialog").hidden = true;
    $("drive-hint").hidden = false;
    $("race").focus({ preventScroll: true });
    request();
  }
  function pause() {
    if (!active || paused) return;
    paused = true;
    resetInput();
    save();
    for (const item of $("race").children)
      item.inert = item.id !== "race-dialog";
    engine?.update(900, false, false);
    $("run-title").textContent = state.crashed ? "Run complete" : "Paused";
    $("run-result").textContent =
      (state.distance / 1000).toFixed(2) +
      " km  ·  " +
      state.passed +
      " overtakes  ·  " +
      state.near +
      " close passes";
    $("run-best").textContent =
      "Best distance  " + (best / 1000).toFixed(2) + " km";
    $("race-dialog").hidden = false;
    $("resume").hidden = state.crashed;
    $(state.crashed ? "retry" : "resume").focus({ preventScroll: true });
  }
  function resume() {
    if (!paused || state.crashed) return;
    paused = false;
    last = performance.now();
    for (const item of $("race").children) item.inert = false;
    $("race-dialog").hidden = true;
    $("race").focus({ preventScroll: true });
    request();
  }
  function switchCamera() {
    cockpit = !cockpit;
    trim();
    $("cam").setAttribute(
      "aria-label",
      cockpit ? "Chase camera (C)" : "Cockpit camera (C)",
    );
    model.meshes[262].material.opacity = cockpit ? 0.09 : 0.88;
    request();
  }
  $("race").tabIndex = -1;
  $("garage").onclick = $("quit").onclick = leave;
  $("cam").onclick = switchCamera;
  $("hold").onclick = pause;
  $("resume").onclick = resume;
  $("retry").onclick = restart;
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
    engine.update(state.rpm, false, sound && !paused);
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
      engine?.update(900, false, false);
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
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", () => {
    if (started) pause();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && started) pause();
  });
  const wheels = ["frontL", "frontR", "rearL", "rearR"];
  function render(now) {
    const interval = (now - last) / 1000;
    const dt = T.MathUtils.clamp(interval, 0, 0.15);
    if (started && !paused) {
      avgFrame += 0.16 * (interval - avgFrame);
      if (++frames % 30 === 0) {
        if (avgFrame > 0.032) budget = Math.max(375000, budget * 0.73);
        if (avgFrame < 0.019) budget = Math.min(1480000, budget * 1.18);
      }
    }
    last = now;
    for (const k of ["left", "right", "gas", "brake"]) input[k] = false;
    for (const k of keys) input[bindings[k]] = true;
    for (const v of held.values()) input[v] = true;
    if (started && !paused) {
      input.tap = pendingSteer;
      pendingSteer = 0;
      advance(state, input, dt);
    }
    const { x, vx, distance, speed, rpm, gear } = state;
    const aspect = innerWidth / innerHeight;
    const lens = Math.max(0.418 + speed * 0.00021, 0.317 / aspect);
    const pitch = cockpit ? 0.146 : Math.atan(lens * 0.215);
    const bend = animateCity(distance, pitch);
    const curve = (d) => d * d * (bend.x + bend.y * Math.min(d, 240) * 0.004);
    for (const [i, car] of cars.entries()) {
      const { gap, x: cx } = state.cars[i];
      car.visible = gap > -4.6 && gap < 235;
      if (!car.visible) continue;
      car.position.set(cx + curve(gap), 0, -gap);
      car.rotation.y = -0.5 * (curve(gap + 1) - curve(gap - 1));
    }
    const yaw = -vx / (29 + speed * 0.24);
    player.position.x = x;
    player.rotation.y = Math.PI + yaw;
    root.rotation.z = -vx * 0.003;
    root.rotation.x = input.brake && speed > 0 ? 0.014 : 0;
    parts.steering.rotation.z = vx * 0.126;
    for (const w of wheels) {
      parts["rim" + w].rotation.x = parts["tyre" + w].rotation.x =
        distance / 0.354;
    }
    tail.opacity = cockpit ? 0 : input.brake ? 0.94 : 0.45;
    for (const id of [72, 73])
      materials[id].emissiveIntensity = input.brake ? 4.5 : 1.3;
    fill.intensity = 1.08 + 0.41 * Math.cos(distance * 0.261799);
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
        x - vx * 0.039,
        Math.max(1.96, Math.min(2.92, 4.58 * lens)),
        6.85 + speed * 0.0012,
      );
      camera.rotation.set(-pitch, -vx * 0.0035, vx * 0.0019, "YXZ");
      camera.fov = (2 * Math.atan(lens) * 180) / Math.PI;
    }
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const ratio = Math.min(
      devicePixelRatio,
      1.5,
      Math.sqrt(budget / (innerWidth * innerHeight)),
    );
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    renderer.render(world, camera);
    $("trip").textContent = (distance / 1000).toFixed(2);
    $("passes").textContent = state.passed;
    $("kmh").textContent = Math.round(speed);
    $("gear").textContent = gear;
    $("revs").style.clipPath = "inset(0 " + (100 - rpm / 90) + "% 0 0)";
    $("rush").hidden = state.flash <= 0;
    engine?.update(rpm, input.gas, sound && !paused);
    if (state.crashed && !paused) pause();
    if (!speed && !input.gas && !paused) {
      started = false;
      $("drive-hint").hidden = false;
    }
    return started && !paused;
  }
  return {
    get active() {
      return active;
    },
    render,
    enter() {
      active = true;
      world.environment = scene.environment;
      world.environmentIntensity = 0.87;
      shadows = scene.children.filter((o) => o.isMesh);
      player.add(root, ...shadows);
      model.lights(true);
      trim();
      document.body.classList.add("driving", "ready");
      $("race").hidden = false;
      restart();
    },
    leave() {
      active = false;
      started = false;
      save();
      resetInput();
      engine?.update(900, false, false);
      if (cockpit) switchCamera();
      $("race").hidden = true;
      document.body.classList.remove("driving");
      for (const object of culled) object.visible = true;
      culled.clear();
      scene.add(root, ...shadows);
      root.rotation.set(0, 0, 0);
      parts.steering.rotation.z = 0;
      for (const w of wheels)
        parts["rim" + w].rotation.x = parts["tyre" + w].rotation.x = 0;
      for (const id of [72, 73]) materials[id].emissiveIntensity = 1;
      model.dashboard(900);
    },
  };
}
