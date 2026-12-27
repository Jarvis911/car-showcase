import { gtSilver } from "./rs-model.js";
import { isWorkshop, openWorkshop } from "./workshop/index.js";
import { firstBuild } from "./first-build";
import * as T from "three";
import {
  createIcons,
  Columns2,
  Flag,
  Clapperboard,
  Download,
  ChevronDown,
  Play,
  EyeOff,
  Smartphone,
  Video,
  Share,
  VolumeX,
  Volume2,
  Moon,
  Sun,
  Maximize,
  Minimize,
  ChartNoAxesColumn,
  Layers,
  ChevronLeft,
  ChevronRight,
  Box,
  Scan,
  Rotate3d,
  RotateCcw,
  Camera,
  X,
  ArrowLeft,
  Plus,
  Pause,
  CarFront,
  Car,
  Disc3,
  Armchair,
  Lightbulb,
  Navigation2,
  Cable,
  Settings2,
} from "lucide";
import { routeIds, routes, cars } from "./tour/palettes";
import { resolution } from "./resolution";
import { createDrive } from "./drive/drive";
import { studio } from "./studio";
import { switches } from "./cockpit";
import { car } from "./car";
import { ignitionAngle, firingOrder } from "./engine/rotating";
import { buildEngine } from "./engine";

const $ = (id) => document.getElementById(id);
const icons = () =>
  createIcons({
    icons: {
      Columns2,
      Flag,
      Clapperboard,
      Download,
      ChevronDown,
      Play,
      EyeOff,
      Smartphone,
      Video,
      Share,
      VolumeX,
      Volume2,
      Moon,
      Sun,
      Maximize,
      Minimize,
      ChartNoAxesColumn,
      Layers,
      ChevronLeft,
      ChevronRight,
      Box,
      Scan,
      Rotate3d,
      RotateCcw,
      Camera,
      X,
      ArrowLeft,
      Plus,
      Pause,
      CarFront,
      Car,
      Disc3,
      Armchair,
      Lightbulb,
      Navigation2,
      Cable,
      Settings2,
    },
  });
const paints = [
  ["GT Silver Metallic", gtSilver, "#a1a4ad"],
  ["White", 0xf7f7f4, "#fff"],
  ["Jet Black Metallic", 0x19191b, "#131316"],
  ["Guards Red", 0xe20416, "#e60417"],
  ["Racing Yellow", 0xffba00, "#ffbe00"],
  ["Shark Blue", 0x1263c8, "#1464bd"],
];
const views = [
  "Rear ¾",
  "Side",
  "Front ¾",
  "Front",
  "Driver side",
  "Rear",
  "Top",
  "Cockpit",
];
const entries = {
  hood: ["Front hood", "car-front"],
  cooling: ["Radiator & wiring", "cable"],
  driver: ["Driver door", "car"],
  passenger: ["Passenger door", "car"],
  cockpit: ["Cockpit", "armchair"],
  frontL: ["Front left wheel", "disc-3"],
  frontR: ["Front right wheel", "disc-3"],
  rearL: ["Rear left wheel", "disc-3"],
  rearR: ["Rear right wheel", "disc-3"],
  wing: ["Rear wing", "navigation-2"],
  deck: ["Rear deck", "layers"],
  engine: ["Flat-six engine", "settings-2"],
  lights: ["Lighting", "lightbulb"],
};
const canvas = $("viewport");
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(22, 1, 0.009, 100);
const clamp = T.MathUtils.clamp,
  vec = (...args) => new T.Vector3(...args);
const portrait = () =>
  matchMedia("(max-width:760px) and (orientation:portrait)").matches;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let renderer,
  model,
  parts,
  engine,
  light,
  paint = 0,
  view = 0,
  focused = "",
  previous,
  mode = "",
  spinning = false,
  markers = true,
  dark = false,
  lit = false,
  fan = false,
  running = false;
let frame = 0,
  last = 0,
  flight,
  pose,
  noticeTimer,
  timerFrame,
  rev = 0,
  chassis = false,
  seat = "open",
  quality = 1,
  pendingPart;
const moves = new Map(),
  pins = [];
let beginner,
  build = "",
  oldMarkers;
const tabs = [...$("builds").querySelectorAll("button")];
const slider = $("wipe").querySelector("input");
const isBuild = (id) => tabs.some((tab) => tab.dataset.build === id);
function chooseBuild(id) {
  if (id === build) return;
  if (id && !beginner) beginner = firstBuild(scene, parts);
  if (!build && id) {
    oldMarkers = markers;
    if (markers) $("points").click();
  }
  if (build && !id && markers !== oldMarkers) $("points").click();
  build = id;
  $("wipe").hidden = id !== "compare";
  $("builds").hidden = $("leave-builds").hidden = !id;
  document.body.classList.toggle("comparing", !!id);
  for (const tab of tabs)
    tab.setAttribute("aria-pressed", id === tab.dataset.build);
  request();
}
$("compare").onclick = () => (location.hash = "compare");
$("leave-builds").onclick = () => (location.hash = "");
for (const tab of tabs) tab.onclick = () => (location.hash = tab.dataset.build);
slider.oninput = () => {
  $("wipe").style.setProperty("--split", slider.value + "%");
  request();
};
function renderModel() {
  if (!build || build === "pro") return renderer.render(scene, camera);
  if (build === "noob") return renderer.render(beginner.scene, camera);
  // Two scissor windows, one lens and one pose, including during photo export.
  const { x: w, y: h } = renderer.getSize(new T.Vector2());
  const at = (w * slider.valueAsNumber) / 100;
  renderer.setScissorTest(true);
  renderer.setScissor(0, 0, at, h);
  renderer.render(beginner.scene, camera);
  renderer.setScissor(at, 0, w - at, h);
  renderer.render(scene, camera);
  renderer.setScissorTest(false);
}
function message(text) {
  $("message").textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("message").textContent = ""), 2100);
}
function button(parent, text, fn) {
  const el = document.createElement("button");
  el.textContent = text;
  el.onclick = fn;
  $(parent).append(el);
  return el;
}
function iconButton(id, icon, label) {
  $(id).innerHTML = '<i data-lucide="' + icon + '"></i>';
  $(id).setAttribute("aria-label", label);
  $(id).dataset.tip = label;
  icons();
}
function selectColor(index) {
  paint = index;
  $("paintName").textContent = paints[index][0];
  Array.from($("colors").children).forEach((btn, i) =>
    btn.setAttribute("aria-pressed", i === index),
  );
  if (model) {
    model.materials[1].color.set(paints[index][1]);
    model.materials[1].metalness = [0.81, 0.48, 0.59, 0.47, 0.4, 0.54][index];
    request();
  }
}
paints.forEach(([label, , color], i) => {
  const el = button("colors", "", () => selectColor(i));
  el.className = "swatch";
  el.style.setProperty("--paint", color);
  el.setAttribute("aria-label", label);
  el.title = label;
});
selectColor(0);
for (const [id, [name, ico]] of Object.entries(entries)) {
  const el = button("list", "", () => {
    $("drawer").close();
    if (model) inspect(id);
    else pendingPart = id;
  });
  el.innerHTML =
    '<i data-lucide="' +
    ico +
    '"></i>' +
    name +
    '<i data-lucide="chevron-right"></i>';
}
$("list").insertAdjacentHTML(
  "afterbegin",
  "<p>Drag to orbit, pinch or scroll to zoom. Select a part on the car or choose one below.</p>",
);
function drawer(showParts) {
  $("drawer-title").textContent = showParts
    ? "Explore parts"
    : "Specifications";
  $("data").hidden = showParts;
  $("list").hidden = !showParts;
  $("drawer").showModal();
  $("drawer").scrollTop = 0;
}
$("explore").onclick = () => drawer(true);
$("specs").onclick = () => drawer(false);
$("close").onclick = () => $("drawer").close();
$("drawer").onclick = (e) => {
  if (e.clientX < $("drawer").getBoundingClientRect().left) $("drawer").close();
};
$("theme").onclick = () => {
  dark = !dark;
  document.body.classList.toggle("dark", dark);
  iconButton(
    "theme",
    dark ? "sun" : "moon",
    dark ? "Light studio" : "Dark studio",
  );
  if (light) light(dark);
  request();
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    message("Fullscreen unavailable in this browser");
  }
};
document.onfullscreenchange = () =>
  iconButton(
    "full",
    document.fullscreenElement ? "minimize" : "maximize",
    document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen",
  );
function toggleMenu(open) {
  $("views").hidden = !open;
  $("view").setAttribute("aria-expanded", open);
}
$("view").onclick = () => toggleMenu($("views").hidden);
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest(".selector")) toggleMenu(false);
});
$("next").onclick = () => go(view + 1);
$("prev").onclick = () => go(view - 1);
views.forEach((label, i) => button("views", label, () => go(i)));
function updateView() {
  $("view").lastElementChild.textContent = views[view];
  Array.from($("views").children).forEach((el, i) =>
    el.classList.toggle("selected", i === view),
  );
  toggleMenu(false);
}
function preset(i) {
  const a = innerWidth / innerHeight;
  const factor = Math.max(
    0.99,
    clamp((a - 0.55) * 0.51 + 1.04, 1.23, 1.59) / a,
  );
  const d = 10.25 * factor * (portrait() ? 1.13 : 1.04);
  const y = portrait() ? 0.63 - d * 0.021 : 0.74;
  const half = Math.PI / 2;
  return [
    [-2.188, 0.194, d, 0.1, y, -0.15],
    [-half, 0.07, d * 0.985, 0, y, 0],
    [-0.965, 0.24, d, 0.1, y, 0.15],
    [0, 0.125, 8.15 * Math.max(1, 0.85 / a), 0, y, 0],
    [half, 0.07, d * 0.985, 0, y, 0],
    [Math.PI, 0.126, 8.55 * Math.max(1, 0.9 / a), 0, y, 0],
    [-half, 1.568, 10.4 * factor, 0, 0.55, 0],
  ][i];
}
function fit(d, wide = 1.12) {
  return d * Math.max(1, wide / camera.aspect);
}
function closeup(id, step) {
  const s = id.endsWith("L") || id === "driver" ? 1 : -1,
    z = id.startsWith("rear") ? -1.211 : 1.24;
  switch (id) {
    case "hood":
      return step === "closed"
        ? [-0.62, 0.49, fit(6.95, 1.16), 0, 0.77, 0.99]
        : [-0.5, 0.64, fit(6.28, 1.06), 0, 0.903, 1.36];
    case "cooling":
      return step === "loom"
        ? [-0.39, 1.06, fit(1.89, 1), -0.161, 0.782, 1.312]
        : [-0.16, 1.03, fit(4.15, 0.96), 0, 0.71, 1.51];
    case "passenger":
    case "driver":
      return [s * 1.99, 0.238, fit(5.68, 1.22), s * 0.83, 0.668, 0.012];
    case "wing":
      return [2.59, 0.36, fit(4.64, 1.34), 0, 1.093, -1.89];
    case "deck":
      return step === "closed"
        ? [3.04, 0.58, fit(5.52, 1.22), 0, 1.107, -1.91]
        : step === "bay"
          ? [2.97, 0.87, fit(2.39, 1.19), 0, 0.823, -1.88]
          : [2.94, 0.67, fit(4.79, 1.12), 0, 1.005, -1.91];
    case "lights":
      return step === "tail"
        ? [2.88, 0.185, fit(6.08, 1.21), 0, 0.69, -1.72]
        : [-0.35, 0.26, fit(5.88, 1.15), 0, 0.607, 1.73];
    case "engine":
      if (step === "intake")
        return [-1.41, 1.26, fit(1.09, 1.39), -0.24, 0.635, -0.031];
      if (step === "fuel")
        return [-1.89, 0.54, fit(1.15, 1.13), -0.354, 0.643, -0.061];
      if (step === "ignition")
        return [-2.92, 1.29, fit(0.37, 1.13), -0.266, 0.46, -0.031];
      if (step === "chain")
        return [-2.92, 0.158, fit(1.06, 1.34), -0.204, 0.46, -0.297];
      if (step === "timing")
        return [
          Math.PI,
          1.49,
          fit(3.72, 0.84),
          0,
          0.405,
          camera.aspect < 0.9 ? -0.066 : -0.115,
        ];
      return step === "cutaway"
        ? [-2.77, 0.82, fit(3.49, 0.91), 0, 0.39, -0.033]
        : [-2.49, 0.395, fit(3.68, 0.89), 0, 0.474, -0.025];
    case "cockpit":
      if (step === "chrono") {
        const fov =
          2 * Math.atan(Math.max(0.068, 0.054 / camera.aspect) / 0.236);
        return [
          Math.PI,
          0.315,
          0.236,
          0.00035,
          0.8624,
          0.6418,
          T.MathUtils.radToDeg(fov),
        ];
      }
      if (step === "controls") {
        const fov =
          2 * Math.atan(Math.max(0.116, 0.142 / camera.aspect) / 0.315);
        return [
          Math.PI,
          0.38,
          0.315,
          0.3438,
          0.717,
          0.24,
          T.MathUtils.radToDeg(fov),
        ];
      }
      if (step === "gauges") {
        const d = clamp(0.16 / camera.aspect, 0.235, 0.274);
        const fov = 2 * Math.atan(Math.max(0.116, 0.258 / camera.aspect) / d);
        return [
          Math.PI,
          0.21,
          d,
          0.3447,
          0.811,
          0.442,
          T.MathUtils.radToDeg(fov),
        ];
      }
      if (step === "screen") {
        const d = Math.max(0.29, 0.208 / camera.aspect);
        const fov = 2 * Math.atan(Math.max(0.124, 0.19 / camera.aspect) / d);
        return [
          Math.PI,
          0.18,
          d,
          -0.044,
          0.763,
          0.433,
          T.MathUtils.radToDeg(fov),
        ];
      }
      if (step === "right")
        return camera.aspect < 0.9
          ? [-2.74, 0.31, 0.62, -0.049, 0.76, 0.424, 78]
          : [-2.58, 0.33, 0.615, 0.03, 0.76, 0.33, 76];
      return [
        Math.PI,
        0.36,
        0.55,
        0.344,
        0.768,
        0.35,
        camera.aspect < 0.8
          ? Math.max(
              74,
              T.MathUtils.radToDeg(2 * Math.atan(0.44 / camera.aspect)),
            )
          : 75,
      ];
    default:
      if (step === "brake")
        return [s * 1.57, 0.07, fit(2.68, 0.97), s * 0.84, 0.38, z];
      if (step === "split")
        return [
          s * (z > 0 ? 0.78 : 2.36),
          0.38,
          fit(4.34, 1.42),
          s * 1.62,
          0.45,
          z,
        ];
      if (step === "closed")
        return [s * 1.57, 0.14, fit(3.43, 1), s * 0.78, 0.41, z];
      return [
        s * (z > 0 ? 0.91 : 2.23),
        0.31,
        fit(4.3, 1.24),
        s * 1.24,
        0.415,
        z,
      ];
  }
}
let graphicsLost = false;
function request() {
  if (!graphicsLost && !frame && model) frame = requestAnimationFrame(draw);
}
function fly(to, instant = false) {
  if (!model) return;
  to = [...to];
  to[6] ??= 22;
  if (!pose || instant || reduced.matches) {
    pose = to;
    flight = null;
  } else {
    const from = [...pose];
    to[0] =
      from[0] +
      Math.atan2(Math.sin(to[0] - from[0]), Math.cos(to[0] - from[0]));
    flight = { from, to, start: performance.now() };
  }
  request();
}
function go(i, instant = false) {
  if (!model) return;
  spin(false);
  toggleMenu(false);
  if (focused) exit(false);
  const old = view;
  view = (i + views.length) % views.length;
  if (view === 7) {
    view = old;
    inspect("cockpit");
    return;
  }
  updateView();
  fly(preset(view), instant);
}
function move(obj, key, end) {
  if (obj[key] === end && !moves.get(obj)?.[key]) return;
  if (!moves.has(obj)) moves.set(obj, {});
  moves.get(obj)[key] = { start: performance.now(), initial: obj[key], end };
  request();
}
function spin(on) {
  if (!model || spinning === on) return;
  spinning = on;
  $("spin").setAttribute("aria-pressed", on);
  iconButton(
    "spin",
    on ? "pause" : "rotate-3d",
    on ? "Stop rotation" : "Auto-rotate",
  );
  request();
}
$("spin").onclick = () => spin(!spinning);
$("points").onclick = () => {
  markers = !markers;
  $("points").setAttribute("aria-pressed", markers);
  $("points").dataset.tip = markers ? "Hide hotspots" : "Show hotspots";
  $("points").setAttribute("aria-label", $("points").dataset.tip);
  request();
};
$("reset").onclick = () => {
  if (!model) return;
  if (focused) {
    exit();
    return;
  }
  lit = false;
  model.lights(false);
  go(0);
};
$("back").onclick = () => exit();
const wheels = ["rearL", "frontL", "rearR", "frontR"];
function setAssembly() {
  $("throttles").hidden = $("timing").hidden = $("firePin").hidden = true;
  const id = focused,
    opened = mode !== "closed";
  move(
    parts.fuse.rotation,
    "x",
    id === "cooling" && mode === "loom" ? -1.26 : 0,
  );
  move(
    parts.hood.rotation,
    "x",
    id === "cooling" || (id === "hood" && opened) ? -1.18 : 0,
  );
  for (const [side, door, s] of [
    ["L", "driver", 1],
    ["R", "passenger", -1],
  ]) {
    move(parts[door].rotation, "y", door === id && opened ? -s * 1.07 : 0);
    move(
      parts["glass" + side].position,
      "y",
      door === id && mode === "window" ? -0.327 : 0,
    );
    move(
      parts["glass" + side].position,
      "x",
      door === id && mode === "window" ? s * 0.09 : 0,
    );
  }
  for (const name of wheels) {
    const sign = name.endsWith("L") ? 1 : -1;
    const dx = name === id && opened ? (mode === "split" ? 0.63 : 0.84) : 0;
    move(parts[name].position, "x", sign * (0.77 + dx));
    move(
      parts[name].position,
      "z",
      (name.startsWith("rear") ? -1.211 : 1.24) +
        (id === name && mode === "brake"
          ? name.startsWith("rear")
            ? 1.4
            : -1.4
          : 0),
    );
    move(
      parts["rim" + name].position,
      "x",
      name === id && mode === "split" ? sign * 0.64 : 0,
    );
  }
  move(parts.wing.rotation, "x", id === "wing" && opened ? 0.237 : 0);
  move(parts.deck.rotation, "x", id === "deck" && opened ? 1.22 : 0);
  move(parts.deck.position, "y", id === "deck" && opened ? 1.11 : 0.92);
  if (engine) {
    engine.cover.visible = true;
    move(engine.butterfly.rotation, "x", 0);
  }
  model.root.visible = id !== "engine";
  scene.children
    .filter((o) => o.isMesh)
    .forEach((o) => (o.visible = id !== "engine"));
  if ((id === "engine" || id === "deck") && !engine)
    engine = buildEngine(scene);

  move(parts.steering.rotation, "z", 0);
  seat = "open";
  chassis = false;
  rev = 0;
  if (id === "cockpit") model.meshes[262].material.opacity = 0.19;
  else model.meshes[262].material.opacity = 0.88;
  $("spin").hidden = id === "cockpit";
  request();
}
function exit(restore = true) {
  if (!focused) return;
  spin(false);
  fan = running = false;
  focused = mode = "";
  document.body.classList.remove("inspecting");
  $("detail").hidden = $("actions").hidden = true;
  setAssembly();
  if (restore && previous) fly(previous);
  updateView();
}
function inspect(id, step = "open") {
  if (!model) return;
  if (!focused) previous = flight?.to || [...pose];
  spin(false);
  toggleMenu(false);
  if (id !== focused || step === "closed" || id === "deck") {
    fan = running = false;
  }
  focused = id;
  mode = step;
  document.body.classList.add("inspecting");
  $("detail").hidden = $("actions").hidden = false;
  $("partname").textContent = entries[id][0];
  setAssembly();
  if (
    id === "engine" &&
    ["cutaway", "timing", "chain", "ignition"].includes(step)
  ) {
    engine.cover.visible = false;
    if (step === "ignition") engine.seek(ignitionAngle(-1, 0));
  }
  if (id === "lights" && step === "open") {
    lit = true;
    model.lights(lit);
  }
  actions();
  fly(closeup(id, step));
}
function toggleTimer() {
  model.timer.toggle(performance.now());
  actions();
  request();
}
function cabinView(view) {
  mode = view;
  // Center the spokes so they don't cover the instruments in the close-up.
  if (view === "gauges" || view === "controls")
    move(parts.steering.rotation, "z", 0);
  fly(closeup("cockpit", view));
  actions();
}
function switchDisplay(showChassis) {
  chassis = showChassis;
  request();
  actions();
}
function adjust(id) {
  message(model.dashboard.adjust(id));
  if (mode === "controls") {
    const el = $("actions").querySelector('[data-control="' + id + '"]');
    el.title = model.dashboard.settings[id];
  }
  request();
}
function steer() {
  const rotation = parts.steering.rotation;
  const angle = moves.get(rotation)?.z?.end ?? rotation.z;
  move(rotation, "z", angle > 0.5 ? -1.13 : angle < -0.5 ? 0 : 1.13);
}
function seekCrank(degrees) {
  running = false;
  move(engine.butterfly.rotation, "x", 0);
  engine.seek(T.MathUtils.degToRad(degrees));
  actions();
  request();
}
$("crank").oninput = (e) => seekCrank(e.target.valueAsNumber);
const firingButtons = firingOrder.map((cylinder, index) => {
  const btn = button("cylinders", cylinder, () => seekCrank(index * 120));
  btn.setAttribute("aria-label", "Cylinder " + cylinder);
  return btn;
});
function showTiming() {
  const angle = T.MathUtils.radToDeg(engine.angle);
  const degrees = angle === 720 ? 720 : Math.floor((angle % 720) + 0.00001);
  const active = Math.floor(degrees / 120) % 6;
  $("crank").value = degrees;
  $("angle").textContent = degrees + "°";
  firingButtons.forEach((b, i) => b.setAttribute("aria-pressed", i === active));
  const cylinder = firingOrder[active];
  const piston = engine.core.getObjectByName("piston" + cylinder);
  const p = piston.getWorldPosition(vec()).project(camera);
  $("firePin").hidden = mode === "chain" || !!flight || Math.abs(p.z) > 1;
  $("firePin").textContent = cylinder;
  $("firePin").style.transform =
    "translate(" +
    ((1 + p.x) * innerWidth) / 2 +
    "px," +
    ((1 - p.y) * innerHeight) / 2 +
    "px)";
}
$("throttle").oninput = () => {
  const n = $("throttle").valueAsNumber;
  $("opening").textContent = n + "%";
  engine.butterfly.rotation.x = (0.88 * n) / 100;
  moves.delete(engine.butterfly.rotation);
  request();
};
function workshop(view) {
  running = false;
  spin(false);
  actions();
  const saved = engine.angle,
    throttle = engine.butterfly.rotation.x / 0.88;
  openWorkshop("porsche", engine.group, view, {
    seek: engine.testStand,
    restore: () => engine.testStand(saved, throttle, true),
  });
}
$("openBench").onclick = () => workshop("workshop");
function actions() {
  $("openBench").hidden = focused !== "engine";
  $("throttles").hidden = mode !== "intake";
  $("timing").hidden = mode !== "timing" && mode !== "chain";
  if (mode !== "timing") $("firePin").hidden = true;
  $("actions").replaceChildren();
  const id = focused,
    open = mode !== "closed";
  const action = (name, fn) => button("actions", name, fn);
  const engineControl = () =>
    action(running ? "Stop engine" : "Run engine", () => {
      running = !running;
      move(engine.butterfly.rotation, "x", running ? 0.88 : 0);
      actions();
      request();
    });
  const toggle = (a, b) =>
    action(open ? a : b, () => inspect(id, open ? "closed" : "open"));
  switch (id) {
    case "hood":
      toggle("Close hood", "Open hood");
      action("Inspect cooling", () => inspect("cooling"));
      break;
    case "cooling":
      action(fan ? "Stop fans" : "Run fans", () => {
        fan = !fan;
        actions();
        request();
      });
      action(mode === "loom" ? "Radiator" : "Wiring", () =>
        inspect(id, mode === "loom" ? "open" : "loom"),
      );
      action("Hood view", () => inspect("hood"));
      break;
    case "passenger":
    case "driver":
      toggle("Close door", "Open door");
      action(mode === "window" ? "Raise glass" : "Lower glass", () =>
        inspect(id, mode === "window" ? "open" : "window"),
      );
      action("Cockpit", () => inspect("cockpit"));
      break;
    case "cockpit":
      if (mode === "chrono") {
        const timer = model.timer;
        action("Cockpit", () => cabinView(seat));
        action(timer.running ? "Pause" : "Start", toggleTimer);
        if (timer.running)
          action("Lap", () => {
            timer.split(performance.now());
            message("Lap  ·  " + timer.lap);
          });
        action("Reset timer", () => {
          timer.reset();
          actions();
          request();
        });
        break;
      }
      if (mode === "controls") {
        action("Cockpit", () => cabinView(seat));
        for (const { label, id } of switches) {
          const btn = action(label, () => adjust(id));
          btn.dataset.control = id;
          btn.title = model.dashboard.settings[id];
        }
        break;
      }
      if (mode === "gauges") {
        action("Cockpit", () => cabinView(seat));
        action("Screen", () => cabinView("screen"));
      } else if (mode === "screen") {
        action("Cockpit", () => cabinView(seat));
        action("Chrono", () => cabinView("chrono"));
        action(chassis ? "Engine data" : "Chassis", () =>
          switchDisplay(!chassis),
        );
      } else {
        action(mode === "right" ? "Driver seat" : "Passenger seat", () => {
          seat = mode === "right" ? "open" : "right";
          cabinView(seat);
        });
        action("Screen", () => cabinView("screen"));
      }
      if (mode !== "screen") action("Controls", () => cabinView("controls"));
      if (mode === "screen" && !chassis)
        action("Gauges", () => cabinView("gauges"));
      else if (mode !== "gauges") action("Steer", steer);
      action("Rev", () => {
        if (mode === "screen" && chassis) switchDisplay(false);
        rev = performance.now();
        request();
      });
      break;
    case "lights":
      action(lit ? "Lights off" : "Lights on", () => {
        lit = !lit;
        model.lights(lit);
        actions();
        request();
      });
      action(mode === "tail" ? "Headlights" : "Taillights", () =>
        inspect(id, mode === "tail" ? "front" : "tail"),
      );
      break;
    case "deck":
      toggle("Close deck", "Lift deck");
      if (mode === "bay") engineControl();
      else if (open)
        action(fan ? "Stop fans" : "Run fans", () => {
          fan = !fan;
          actions();
          request();
        });
      if (open)
        action(mode === "bay" ? "Wide view" : "Bay view", () =>
          inspect("deck", mode === "bay" ? "open" : "bay"),
        );
      action("View engine", () => inspect("engine"));
      break;
    case "engine":
      engineControl();
      action(engine.cover.visible ? "Cutaway" : "Covers", () => {
        engine.cover.visible = !engine.cover.visible;
        mode = engine.cover.visible ? "open" : "cutaway";
        fly(closeup("engine", mode));
        actions();
        request();
      });
      const detail = engine.cover.visible ? "fuel" : "ignition";
      action(
        mode === detail
          ? "Overview"
          : engine.cover.visible
            ? "Fuel system"
            : "Spark plug",
        () => {
          mode =
            mode === detail
              ? engine.cover.visible
                ? "open"
                : "cutaway"
              : detail;
          if (mode === "ignition" && !running)
            engine.seek(ignitionAngle(-1, 0));
          fly(closeup("engine", mode));
          actions();
        },
      );
      if (!engine.cover.visible)
        action(mode === "timing" ? "Hide timing" : "Timing", () => {
          mode = mode === "timing" ? "cutaway" : "timing";
          fly(closeup("engine", mode));
          actions();
        });
      if (engine.cover.visible) {
        action(mode === "intake" ? "Refit intake" : "Intake", () => {
          mode = mode === "intake" ? "open" : "intake";
          if (mode === "open")
            move(engine.butterfly.rotation, "x", running ? 0.88 : 0);
          fly(closeup("engine", mode));
          actions();
        });
      } else
        action(mode === "chain" ? "Return" : "Cam drive", () => {
          mode = mode === "chain" ? "cutaway" : "chain";
          fly(closeup("engine", mode));
          actions();
        });
      action("Rear deck", () => inspect("deck"));
      break;
    case "wing":
      toggle("Flatten wing", "Tilt wing");
      action("Rear deck", () => inspect("deck"));
      break;
    default:
      toggle("Refit wheel", "Remove wheel");
      if (open) {
        action(mode === "split" ? "Fit tire" : "Split tire", () =>
          inspect(id, mode === "split" ? "open" : "split"),
        );
        action(mode === "brake" ? "Wheel" : "Brakes", () =>
          inspect(id, mode === "brake" ? "open" : "brake"),
        );
      }
  }
}
function pin(id, p, visible) {
  const el = button("markers", "", () => inspect(id));
  el.className = "hotspot";
  el.setAttribute("aria-label", entries[id][0]);
  el.dataset.tip = entries[id][0];
  el.innerHTML = '<i data-lucide="plus"></i>';
  pins.push({ el, p: vec(...p), visible });
}
function makePins() {
  pin("wing", [0, 1.235, -2], (x, z, y) => z < 0.3 || y > 0.9);
  pin("deck", [0, 0.841, -2.14], (x, z, y) => z < -0.76 && y < 0.9);
  pin("hood", [0, 0.779, 1.55], (x, z, y) => z > -0.32 || y > 0.76);
  pin("lights", [0.7, 0.702, 1.782], (x, z, y) => z > 0.74 && y < 0.84);
  for (const s of [1, -1]) {
    pin(
      s > 0 ? "driver" : "passenger",
      [s * 0.884, 0.641, -0.16],
      (x, z, y) => x * s > 0.35 && y < 1.25,
    );
    for (const z of [-1.21, 1.24])
      pin(
        (z < 0 ? "rear" : "front") + (s > 0 ? "L" : "R"),
        [s * 0.94, 0.351, z],
        (x, d, y) => x * s > 0.5 && y < 0.83 && (z * d > -0.775 || !portrait()),
      );
  }
  icons();
}
function layoutPins() {
  document.body.classList.toggle("zoomed", pose[2] < 6);
  const visible = markers && !focused && !spinning && pose[2] > 4.7;
  $("markers").hidden = !visible;
  if (!visible) return;
  const used = [];
  for (const pin of pins) {
    const pt = pin.p.clone().project(camera);
    const x = ((pt.x + 1) * innerWidth) / 2,
      y = ((1 - pt.y) * innerHeight) / 2;
    const hide =
      !pin.visible(Math.sin(pose[0]), Math.cos(pose[0]), pose[1]) ||
      x < 18 ||
      x > innerWidth - 18 ||
      y < 60 ||
      y > innerHeight - 90 ||
      used.some((p) => Math.hypot(p.x - x, p.y - y) < 49);
    pin.el.hidden = hide;
    if (!hide) {
      pin.el.style.transform = "translate(" + x + "px," + y + "px)";
      used.push({ x, y });
    }
  }
}
const ease = (t) => t * t * (3 - 2 * t);
let drive;
const motionQuality = resolution();
let consecutive = false;
function draw(now) {
  frame = 0;
  if (graphicsLost) return;
  if (drive?.active) {
    consecutive = false;
    if (drive.render(now)) request();
    return;
  }
  // Sample only consecutive animation frames. Time spent inspecting a
  // stationary part says nothing about the cost of drawing it.
  if (consecutive && !document.hidden)
    motionQuality.sample((now - last) / 1000);
  const dt = Math.min(0.075, (now - last) / 1000);
  last = now;
  if (flight) {
    const t = clamp((now - flight.start) / 850, 0, 1);
    pose = flight.to.map((v, i) =>
      T.MathUtils.lerp(flight.from[i], v, ease(t)),
    );
    if (t === 1) flight = null;
  }
  for (const [obj, keys] of moves) {
    for (const [key, { start, initial, end }] of Object.entries(keys)) {
      const t = reduced.matches ? 1 : clamp((now - start) / 700, 0, 1);
      obj[key] = T.MathUtils.lerp(initial, end, ease(t));
      if (t === 1) delete keys[key];
    }
    if (!Object.keys(keys).length) moves.delete(obj);
  }
  if (spinning && !flight) pose[0] += dt * 0.28;

  if (running) engine.animate(dt);
  parts.updateBays();
  if (engine) {
    engine.display(focused === "engine", parts.fansRear.visible);
    engine.gear.visible = mode !== "ignition";
    engine.plenum.visible = mode !== "intake";
    const opening = clamp(engine.butterfly.rotation.x / 0.88, 0, 1);
    engine.setThrottle(opening);
    if (mode === "intake") {
      const percent = Math.round(opening * 100);
      $("throttle").value = percent;
      $("opening").textContent = percent + "%";
    }
  }
  if (fan) model.fans.forEach((o) => (o.rotation.y += dt * 5));
  const t = rev ? clamp((now - rev) / 2100, 0, 1) : 0;
  const rpm = 900 + Math.round(810 * Math.sin(Math.PI * Math.sqrt(t))) * 10;
  model.dashboard(rpm, chassis);
  if (focused === "cockpit") model.timer.update(now);
  if (t === 1) rev = 0;
  const [a, b, d, x, y, z, fov] = pose,
    target = vec(x, y, z);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.position.setFromSphericalCoords(d, Math.PI / 2 - b, a).add(target);
  camera.lookAt(target);
  consecutive = !!(flight || moves.size || spinning || fan || running || rev);
  // The final resting frame and the photo export always use full quality.
  const ratio =
    consecutive || drag?.moved
      ? motionQuality.ratio(
          innerWidth,
          innerHeight,
          Math.min(quality, 1350 / innerWidth),
        )
      : quality;
  if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
  if (build)
    beginner.update({
      model,
      lit,
      focused,
      engine,
      running,
      fanOn: fan,
      rpm,
      dt,
    });
  renderModel();
  if (mode === "timing" || mode === "chain") showTiming();
  layoutPins();
  if (!document.body.classList.contains("ready"))
    document.body.classList.add("ready");
  if (consecutive) request();
  else if (focused === "cockpit" && model.timer.running) {
    clearTimeout(timerFrame);
    timerFrame = setTimeout(request, mode === "chrono" ? 33 : 125);
  }
}
function resize() {
  if (!renderer) return;
  camera.aspect = innerWidth / innerHeight;
  quality = Math.min(
    2,
    Math.max(devicePixelRatio, 1.4),
    2300 / innerWidth,
    Math.sqrt(4500000 / innerWidth / innerHeight),
  );
  if (drive?.active) {
    request();
    return;
  }
  renderer.setDrawingBufferSize(innerWidth, innerHeight, quality);
  if (model) {
    if (focused) {
      previous = preset(view);
      fly(closeup(focused, mode), true);
    } else fly(preset(view), true);
  }
}
addEventListener("resize", resize);
const pointers = new Map();
let drag;
const gap = () => {
  const [p, q] = [...pointers.values()];
  return Math.hypot(p.x - q.x, p.y - q.y);
};
const ray = new T.Raycaster();
function pick(x, y) {
  ray.setFromCamera(
    { x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 },
    camera,
  );
  const rough =
    build === "noob" ||
    (build === "compare" && x < (innerWidth * slider.valueAsNumber) / 100);
  const hits = ray.intersectObject(rough ? beginner.root : model.root);
  const hit = hits.find(
    (h) => !h.object.material.transparent || h.object.material.opacity > 0.12,
  );
  if (!hit) return;
  let obj = hit.object,
    part;
  while (obj && !part) {
    part = obj.userData.part;
    obj = obj.parent;
  }
  if (
    !part &&
    [
      35, 36, 205, 206, 208, 209, 212, 213, 214, 215, 216, 217, 218, 219, 220,
      221,
    ].some((i) => hit.object === model.meshes[i])
  )
    part = "lights";
  if (part === "glassL") part = "driver";
  if (part === "glassR") part = "passenger";
  if (part?.startsWith("brake")) part = part.slice(5);
  if (part === "steering" || part === "tach") part = "cockpit";
  if (part && entries[part]) return inspect(part);
  if (hit.point.z < -1.65) return inspect("deck");
  if (hit.point.y > 1) return inspect("cockpit");
}
function interrupt() {
  flight = null;
  spin(false);
}
function zoom(k, x, y) {
  if (!pose) return;
  interrupt();
  if (focused === "cockpit") {
    pose[6] = clamp(pose[6] * k, 22, Math.max(90, closeup(focused, mode)[6]));
    request();
    return;
  }
  const d = pose[2],
    next = clamp(d * k, 0.37, Math.max(17, preset(0)[2] * 1.5));
  if (next < d) {
    const target = vec(...pose.slice(3, 6));
    const point = vec((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize();
    const dir = camera.getWorldDirection(vec());
    const offset = point
      .multiplyScalar(d / point.dot(dir))
      .add(camera.position)
      .sub(target)
      .multiplyScalar(1 - next / d);
    pose[3] += offset.x;
    pose[4] += offset.y;
    pose[5] += offset.z;
  }
  if (next > d) {
    const anchor = focused ? closeup(focused, mode) : preset(view);
    const k = clamp((next - d) / Math.max(0.001, anchor[2] - d), 0, 1);
    for (let j = 3; j < 6; j++)
      pose[j] = T.MathUtils.lerp(pose[j], anchor[j], k);
  }
  pose[2] = next;
  request();
}
canvas.onwheel = (e) => {
  if (drive?.active) return;
  e.preventDefault();
  zoom(Math.exp(clamp(e.deltaY * 0.0011, -0.35, 0.35)), e.clientX, e.clientY);
};
canvas.oncontextmenu = (e) => e.preventDefault();
function cabinHit(x, y) {
  ray.setFromCamera(
    { x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 },
    camera,
  );
  return ray.intersectObjects([
    parts.steering,
    parts.chrono,
    model.meshes[159],
    model.meshes[162],
    model.meshes[163],
    parts.tach,
  ])[0];
}
function wheelAngle(x, y) {
  const center = parts.steering.getWorldPosition(vec()).project(camera);
  return Math.atan2(
    y - ((1 - center.y) * innerHeight) / 2,
    x - ((1 + center.x) * innerWidth) / 2,
  );
}
canvas.onpointerdown = (e) => {
  if (drive?.active || !model) return;
  interrupt();
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  drag = {
    startX: e.clientX,
    startY: e.clientY,
    moved: pointers.size > 1,
    pan: e.shiftKey || e.button === 2,
  };
  if (focused === "cockpit" && !drag.pan && !drag.moved) {
    const hit = cabinHit(e.clientX, e.clientY);
    if (hit?.object.userData.control)
      drag.control = hit.object.userData.control;
    else if (hit?.object.parent === parts.chrono) drag.chrono = true;
    else if (hit?.object === model.meshes[159]) drag.screen = hit.uv;
    else if (hit && hit.object.parent !== parts.steering) drag.gauges = true;
    else if (hit && mode !== "gauges" && mode !== "controls") {
      drag.wheel = true;
      drag.angle = wheelAngle(e.clientX, e.clientY);
    }
  }
};
canvas.onpointermove = (e) => {
  const p = pointers.get(e.pointerId);
  if (!p || !drag) return;
  const old = pointers.size === 2 ? gap() : 0;
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y;
  p.x = e.clientX;
  p.y = e.clientY;
  if (Math.hypot(p.x - drag.startX, p.y - drag.startY) > 4) drag.moved = true;
  if (!drag.moved) return;
  if (old > 0) {
    const [a, b] = [...pointers.values()];
    zoom(old / Math.max(gap(), 1), (a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
  } else if (focused === "cockpit") {
    if (drag.wheel) {
      const angle = wheelAngle(e.clientX, e.clientY);
      const delta = angle - drag.angle;
      const rotation = parts.steering.rotation;
      moves.delete(rotation);
      rotation.z = clamp(
        rotation.z + Math.atan2(Math.sin(delta), Math.cos(delta)),
        -2.35,
        2.35,
      );
      drag.angle = angle;
      request();
      return;
    }
    const eye = camera.position.clone();
    const sensitivity = T.MathUtils.degToRad(pose[6]) / innerHeight;
    pose[0] += dx * sensitivity;
    pose[1] = clamp(pose[1] + dy * sensitivity, -1.35, 1.35);
    pose.splice(
      3,
      3,
      ...eye
        .sub(
          vec().setFromSphericalCoords(pose[2], Math.PI / 2 - pose[1], pose[0]),
        )
        .toArray(),
    );
  } else if (drag.pan) {
    const offset = vec(-dx, dy, 0)
      .applyQuaternion(camera.quaternion)
      .multiplyScalar((0.389 * pose[2]) / innerHeight);
    pose[3] += offset.x;
    pose[4] += offset.y;
    pose[5] += offset.z;
  } else {
    pose[0] -= dx * 0.006;
    pose[1] = clamp(
      pose[1] + dy * 0.005,
      focused === "engine" ? -1.53 : 0.01,
      1.567,
    );
  }
  request();
};
canvas.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  if (!drag) return;
  if (!drag.moved && !drag.pan) {
    if (!focused) pick(e.clientX, e.clientY);
    else if (focused === "cockpit") {
      if (drag.chrono) mode === "chrono" ? toggleTimer() : cabinView("chrono");
      if (drag.control) adjust(drag.control);
      if (drag.wheel) steer();
      if (drag.gauges) cabinView(mode === "gauges" ? seat : "gauges");
      if (drag.screen) {
        if (mode !== "screen") cabinView("screen");
        else if (drag.screen.y > 0.7) switchDisplay(drag.screen.x > 0.5);
        else switchDisplay(!chassis);
      }
    }
  }
  if (!pointers.size) {
    drag = null;
    request();
  }
};
canvas.onpointercancel = (e) => {
  pointers.delete(e.pointerId);
  drag = null;
  request();
};
document.addEventListener("keydown", (e) => {
  if (!model || drive?.active || $("drawer").open) return;
  if (e.target === slider && e.key.startsWith("Arrow")) return;
  if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
    if (e.code === "KeyH") document.body.classList.toggle("clean-studio");
    if (e.code === "KeyB") location.hash = build === "noob" ? "pro" : "noob";
  }
  if (e.key === "Escape") {
    if (document.body.classList.contains("clean-studio"))
      document.body.classList.remove("clean-studio");
    else if (!$("views").hidden) toggleMenu(false);
    else if (
      focused === "cockpit" &&
      ["screen", "gauges", "controls", "chrono"].includes(mode)
    )
      cabinView(seat);
    else if (focused) exit();
    else if (build) location.hash = "";
    else spin(false);
  }
  if (!focused && e.key === "ArrowRight") go(view + 1);
  if (!focused && e.key === "ArrowLeft") go(view - 1);
  if (e.key === "+" || e.key === "-")
    zoom(e.key === "+" ? 0.85 : 1.16, innerWidth / 2, innerHeight / 2);
});
$("photo").onclick = () => {
  if (!model) return;
  renderer.setPixelRatio(quality);
  renderModel();
  const c = document.createElement("canvas");
  c.width = canvas.width;
  c.height = canvas.height;
  const ctx = c.getContext("2d"),
    g = ctx.createLinearGradient(0, 0, 0, c.height);
  const colors = dark
    ? ["#111216", "#25262c", "#3c3e42", "#141416"]
    : ["#e6e6e9", "#fafafc", "#d7d8db", "#eeeef0"];
  [0, 0.42, 0.66, 1].forEach((v, i) => g.addColorStop(v, colors[i]));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(canvas, 0, 0);
  const link = document.createElement("a");
  link.download = "911-GT3-RS" + (build ? "-" + build : "") + ".png";
  link.href = c.toDataURL();
  link.click();
};
icons();
function driveOn(id, vehicle, film) {
  if (!model) return;
  if (drive?.active) {
    drive.enter(id, vehicle, film);
    return;
  }
  if ($("drawer").open) $("drawer").close();
  toggleMenu(false);
  spin(false);
  if (focused) exit();
  if (flight) {
    pose = flight.to;
    flight = null;
  }
  for (const [obj, keys] of moves)
    for (const [key, { end }] of Object.entries(keys)) obj[key] = end;
  moves.clear();
  parts.updateBays();
  clearTimeout(timerFrame);
  drag = null;
  pointers.clear();
  drive ??= createDrive({
    renderer,
    scene,
    model,
    request,
    iconButton,
    leave: () => {
      if (/^#(drive|film)(\/|$)/.test(location.hash)) {
        // A pathname alone cannot resolve against about:blank or some
        // standalone file URLs. Only remove the fragment from the full URL.
        const studio = new URL(location.href);
        studio.hash = "";
        try {
          history.replaceState(null, "", studio.href);
        } catch {
          location.hash = "";
        }
      }
      driveOff();
    },
  });
  drive.enter(id, vehicle, film);
}
function driveOff() {
  if (!drive?.active) return;
  const lastFilm = document.body.classList.contains("filming");
  drive.leave();
  model.lights(lit);
  resize();
  $(lastFilm ? "film" : "drive").focus({ preventScroll: true });
  request();
}
$("drive").onclick = () => (location.hash = "drive");
$("film").onclick = () => (location.hash = "film/miami");
function openLinkedPart() {
  if (graphicsLost) return;
  const [mode, id, vehicle] = location.hash.slice(1).split("/");
  if (!isBuild(mode)) chooseBuild("");
  if (mode === "drive" || mode === "film") {
    document.body.classList.remove("clean-studio");
    driveOn(
      routeIds.includes(id) ? id : "miami",
      cars.includes(vehicle) ? vehicle : "porsche",
      mode === "film",
    );
    return;
  }
  driveOff();
  if (mode === "engine" && isWorkshop(id)) {
    inspect("engine");
    workshop(id);
    return;
  }
  if (isBuild(mode)) {
    chooseBuild(mode);
    if (Object.hasOwn(entries, id)) inspect(id);
    return;
  }
  if (
    mode === "engine" &&
    ["chain", "timing", "cutaway", "intake", "fuel", "ignition"].includes(id)
  )
    inspect("engine", id);
  else if (["#engine", "#hood", "#deck", "#cockpit"].includes(location.hash))
    inspect(location.hash.slice(1));
  else if (!location.hash && focused) exit();
}
// Environment maps, the street reflection atlas and the current video
// frames all depend on this context. Abort the take on a GPU reset so
// a backgrounded phone cannot silently save a sequence of black frames.
function onGraphicsLoss(event) {
  event.preventDefault();
  graphicsLost = true;
  const dialog = $("graphics-loss");
  if (drive?.active) drive.leave();
  const file = drive?.lastFile;
  if (file) {
    const link = $("graphics-file");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.hidden = false;
  }
  dialog.oncancel = (e) => e.preventDefault();
  $("graphics-reload").onclick = () => location.reload();
  dialog.showModal();
}
async function start() {
  const [mode, id] = location.hash.slice(1).split("/");
  if (isBuild(mode)) $("poster").hidden = true;
  if (mode === "drive" || mode === "film") {
    const key = routeIds.includes(id) ? id : "miami";
    $("loading").querySelector("span").textContent =
      "Loading " + routes[key].label;
    document.body.classList.add("linked-tour");
    document.body.dataset.route = key;
  }
  renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  canvas.addEventListener("webglcontextlost", onGraphicsLoss, { once: true });
  renderer.toneMapping = T.NeutralToneMapping;
  resize();
  light = studio(renderer, scene);
  light(dark);
  model = await car(scene, (e) => {
    $("loading").querySelector("progress").value =
      (85 * e.loaded) / (e.total || 6550000);
  });
  if (graphicsLost) return;
  parts = model.parts;
  $("compare").disabled = $("drive").disabled = $("film").disabled = false;
  $("loading").querySelector("progress").value = 100;

  makePins();
  selectColor(paint);
  go(0, true);
  if (pendingPart) inspect(pendingPart);
  else openLinkedPart();
  window.addEventListener("hashchange", openLinkedPart);
}
start().catch((e) => {
  console.error(e);
  document.body.classList.add("failed");
  $("loading").textContent = renderer
    ? "Model unavailable. Reload to retry."
    : "Enable WebGL 2 to explore the 3D model.";
});
