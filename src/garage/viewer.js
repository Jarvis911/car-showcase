import { isWorkshop, openWorkshop } from "../workshop/index.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  createIcons,
  Play,
  Download,
  Share,
  Moon,
  Sun,
  Maximize,
  Minimize,
  ChevronLeft,
  ChevronRight,
  Camera,
  Rotate3d,
  RotateCcw,
  Box,
  ScanLine,
  X,
  Lightbulb,
  EyeOff,
  Eye,
  ArrowLeft,
} from "lucide";
import { studio } from "../studio";
import { assemble, cars } from "./model";
import { v, pi } from "./hardware";

import laferrari from "./ferrari.svg?inline";
import centenario from "./lamborghini.svg?inline";
import p1 from "./mclaren.svg?inline";
import supra from "./toyota.svg?inline";

const wordmarks = { laferrari, centenario, p1, supra };
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const icon = (name) => `<i data-lucide="${name}"></i>`;
const drawIcons = () =>
  createIcons({
    icons: {
      Play,
      Download,
      Share,
      Moon,
      Sun,
      Maximize,
      Minimize,
      ChevronLeft,
      ChevronRight,
      Camera,
      Rotate3d,
      RotateCcw,
      Box,
      ScanLine,
      X,
      Lightbulb,
      EyeOff,
      Eye,
      ArrowLeft,
    },
  });
const tool = (id, name, label, cls = "circle") =>
  `<button class="${cls}" id="${id}" aria-label="${label}" title="${label}">${icon(name)}</button>`;
const vals = [
  "driver",
  "passenger",
  "windows",
  "hood",
  "deck",
  "steering",
  "wheel0",
  "wheel1",
  "wheel2",
  "wheel3",
  "tire0",
  "tire1",
  "tire2",
  "tire3",
];
const blanks = () => Object.fromEntries(vals.map((k) => [k, 0]));

export async function mount(id, [make, model], picker) {
  const cfg = cars[id],
    su = id === "supra";
  const views = {
    exterior: "Front ¾",
    rear: "Rear ¾",
    profile: "Profile",
    open: "Open all",
    cockpit: "Cockpit",
    bay: "Engine bay",
    engine: cfg.name,
    wheel0: "Front wheel",
    wheel2: "Rear wheel",
  };
  const paints = [
    [cfg.color, cfg.finish],
    ["#aaacb2", "Titanium"],
    ["#111216", "Obsidian"],
    ["#154ba0", "Sapphire"],
    ["#134536", "Racing Green"],
    su ? ["#d41917", "Super Red"] : ["#f6f7fa", "Pearl White"],
  ];
  const app = $("#studio");
  app.className = "showroom";
  const credits = $("#model-credits").href;
  app.innerHTML = `<canvas id="viewport" aria-label="${make} ${model}. Drag to orbit, pinch to zoom or select a component."></canvas>
 <header><img class="brand" src="${wordmarks[id]}" alt="${make}" />
 <div class="tools">
 ${tool("night", "moon", "Dark studio", "icon")}${tool("full", "maximize", "Full screen", "icon")}${tool("lights", "lightbulb", "Lights")}
 <button class="pill solid" id="inspect">${icon("scan-line")} Inspect</button></div></header>
 <div class="title"><div class="series">${cfg.year}<span>/</span>${cfg.power}</div><h1>${model}</h1></div>
 <aside id="components" hidden><div><strong>${model}</strong>${tool("dismiss", "x", "Close", "icon")}</div>
 <p>${cfg.name} · ${cfg.layout}</p>
 ${Object.entries({
   driver: "Driver door",
   passenger: "Passenger door",
   windows: "Side windows",
   hood: su ? "Engine hood" : "Front service bay",
   deck: su ? "Rear hatch" : "Engine cover",
   cockpit: "Cockpit",
   bay: "Engine bay",
   engine: "Engine stand",
   wheel0: "Left front wheel",
   wheel1: "Right front wheel",
   wheel2: "Left rear wheel",
   wheel3: "Right rear wheel",
   open: "Open all panels",
 })
   .map(
     ([key, label]) =>
       `<button data-part="${key}">${label} ${icon("chevron-right")}</button>`,
   )
   .join("")}
 <small>Mechanical details and motion are illustrative. <a href="${credits}" ${credits?.startsWith("data:") ? 'download="Credits.txt"' : 'target="_blank" rel="noopener"'}>Model credits</a></small></aside>
 <div id="loading" role="status">Loading ${model}…</div>
 <div id="engineTools" hidden><select id="engineView" aria-label="Engine close-up"></select><span id="degrees"></span><button id="openBench">Workshop</button></div>
 <div id="context" hidden></div>
 <footer><div class="paint"><div id="paintName"></div><div id="colors">${paints.map(([color, name], i) => `<button style="--paint:${color}" class="swatch" aria-label="${name}" title="${name}" data-paint="${i}"></button>`).join("")}</div></div>
 <div class="selector">${tool("previous", "chevron-left", "Previous view", "icon")}<button id="view">${icon("box")}<span>Front ¾</span></button>${tool("next", "chevron-right", "Next view", "icon")}
 <div id="views" hidden>${Object.entries(views)
   .map(([k, label]) => `<button data-view="${k}">${label}</button>`)
   .join("")}</div></div>
 <div class="utilities">${tool("spin", "rotate-3d", "Auto rotate")}${tool("reset", "rotate-ccw", "Reset view and close parts")}${tool("snap", "camera", "Save photo")}</div></footer>
 ${tool("clean", "eye", "Hide controls (H)", "circle")}`;
  picker($(".brand"));
  drawIcons();
  const canvas = $("#viewport"),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(23, 1, 0.006, 90);
  let renderer, car, light;
  try {
    renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.toneMapping = T.NeutralToneMapping;
    light = studio(renderer, scene);
    light(false);
    car = await assemble(id, scene);
  } catch (err) {
    console.error(err);
    $("#loading").innerHTML =
      'Unable to load 3D. <button onclick="location.reload()">Retry</button>';
    return;
  }
  const { data, motor } = car,
    controls = new OrbitControls(camera, canvas);
  // Each preset specifies an inspection layer, orbit, distance and a
  // target measured from the centre of the crankshaft in millimetres.
  const { half, inline, p1, tilt } = motor.spec;
  const presets = {
    all: ["Full engine", 0],
    fuel: [
      "Fuel & ignition",
      0,
      1.36,
      0.69,
      1.22,
      inline ? 94 : 340,
      inline ? 338 : 225,
      10,
    ],
    gas:
      p1 || inline
        ? [
            "Turbochargers",
            0,
            0.33,
            0.26,
            0.77,
            inline ? 245 : 309,
            inline ? 155 : 95,
            inline ? 183 : -97,
          ]
        : ["Exhaust headers", 0, 1.89, 0.13, 1.57, 298, 57, 0],
    belt: ["Belt drive", 0, 0.22, 0.19, 1.49, 0, 31, half + 85],
    timing: [
      inline ? "Timing belt" : "Cam chains",
      2,
      0.12,
      0.09,
      1.32,
      0,
      145,
      half + 40,
    ],
    rear: ["Flywheel", 2, 2.94, 0.21, 1.1, 0, 0, -half - 30],
    cams: [
      "Valvetrain",
      2,
      1.22,
      0.86,
      0.98,
      299 * Math.sin(tilt),
      299 * Math.cos(tilt),
      0,
    ],
    spark: [
      "Spark plug",
      2,
      1.53,
      0.04,
      0.35,
      252 * Math.sin(tilt),
      252 * Math.cos(tilt),
      motor.spec.gap / 2 + (inline ? 0 : 12),
    ],
    crank: ["Pistons & rods", 2, 1.43, 0.25, 1.33, 104 * Math.sin(tilt), 92, 0],
  };
  const engineView = $("#engineView");
  for (const [id, [name]] of Object.entries(presets))
    engineView.add(new Option(name, id));
  const readAngle = () =>
    ($("#degrees").textContent = Math.round((angle * 180) / pi) + "°");
  engineView.onchange = () => {
    layer = presets[engineView.value][1];
    if (engineView.value === "spark" && !running) {
      const z = presets.spark[7];
      angle = motor.spec.cylinders.find((c) => c.z === z).tdc % (4 * pi);
      motor.update(angle);
      readAngle();
    }
    rotate(false);
    motor.cut(
      layer,
      engineView.value === "gas" && (inline || p1) ? "turbo" : engineView.value,
    );
    panel();
    frameView();
  };
  controls.enableDamping = false;
  controls.minDistance = 0.11;
  controls.maxDistance = 65;
  controls.minPolarAngle = 0.01;
  controls.maxPolarAngle = pi / 2 + 0.033;
  controls.zoomSpeed = 0.86;
  controls.rotateSpeed = 0.64;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let mode = "exterior",
    transition,
    spin = false,
    running = false,
    angle = 0.6,
    lights = false,
    dirty = true,
    layer = 0,
    ready = false;
  let t = blanks(),
    target = blanks(),
    last = performance.now();
  const pressed = (selector, b) =>
    $(selector)?.setAttribute("aria-pressed", String(b));
  const setIcon = (selector, key) => {
    $(selector).innerHTML = icon(key);
    drawIcons();
  };
  function paint(i) {
    car.lacquer.color.set(paints[i][0]);
    $("#paintName").textContent = paints[i][1];
    for (const b of all("[data-paint]"))
      b.setAttribute("aria-pressed", String(+b.dataset.paint === i));
    dirty = true;
  }
  paint(0);
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(2, devicePixelRatio, 2100 / Math.max(innerWidth, innerHeight)),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    if (ready) frameView(true);
  }
  resize();
  window.addEventListener("resize", resize);
  function frameView(instant = false) {
    const ar = camera.aspect,
      narrow = ar < 1;
    let a = 0.915,
      e = 0.218,
      d =
        ((9.4 * data.length) / 4.7) * Math.max(1, (narrow ? 1.28 : 1.505) / ar),
      focus = [0, 0.565, 0],
      fov = 23;
    if (mode === "rear") a = -2.207;
    if (mode === "profile") {
      a = pi / 2;
      e = 0.118;
      d *= 1.065;
    }
    if (mode === "open") {
      a = 1.04;
      e = 0.407;
      d *= 1.245;
      focus[1] = 0.962;
    }
    if (mode === "engine") {
      a = 0.86;
      e = 0.494;
      d = 3.51 * Math.max(1, 1.08 / ar);
      focus = [0, 0.354, 0];
      if (engineView.value !== "all") {
        const [, , azimuth, elevation, distance, x, y, z] =
          presets[engineView.value];
        a = azimuth;
        e = elevation;
        d = distance * Math.max(1, 1.32 / ar);
        const scale = 0.001 * data.scale;
        focus = [x * scale, 0.215 + y * scale, z * scale];
      }
    }
    if (mode === "cockpit") {
      a = pi;
      e = 0.271;
      focus = data.column;
      d = id === "laferrari" ? 0.488 : 0.527;
      fov = narrow ? 76 : 62;
    }
    if (mode === "bay" || mode === "hood" || mode === "deck") {
      const front = mode === "bay" ? su : mode === "hood";
      a = front ? 0.59 : su ? 2.68 : 1.08;
      e = front ? 1.017 : 1.159;
      d = 4.73 * Math.max(1, 1.25 / ar);
      focus = [
        0,
        0.65,
        front ? (su ? 1.32 : 1.56) : su ? -1.49 : data.engine[2],
      ];
    }
    if (mode.startsWith("wheel")) {
      const w = car.wheels[+mode.at(-1)];
      a = w.s * 0.769;
      e = 0.357;
      d = 3.94 * Math.max(1, 1.26 / ar);
      focus = [w.x + w.s * 0.505, w.r, w.z];
    }
    if (["driver", "passenger"].includes(mode)) {
      a = (mode === "driver" ? 1 : -1) * 1.997;
      e = 0.303;
      d *= 0.83;
      focus = [0, 0.753, 0.19];
    }
    const sph = new T.Spherical().setFromVector3(
      camera.position.clone().sub(controls.target),
    );
    const to = v(...focus);
    const diff = Math.atan2(Math.sin(a - sph.theta), Math.cos(a - sph.theta));
    const old = controls.target.clone(),
      oldFov = camera.fov;
    const begin = performance.now();
    const duration = instant || reduced ? 0 : 720;
    transition = (now) => {
      const u = duration
          ? Math.max(0, Math.min(1, (now - begin) / duration))
          : 1,
        q = u * u * (3 - 2 * u);
      controls.target.lerpVectors(old, to, q);
      camera.position
        .setFromSphericalCoords(
          T.MathUtils.lerp(sph.radius, d, q),
          T.MathUtils.lerp(sph.phi, pi / 2 - e, q),
          sph.theta + diff * q,
        )
        .add(controls.target);
      camera.fov = T.MathUtils.lerp(oldFov, fov, q);
      camera.updateProjectionMatrix();
      controls.update();
      if (u === 1) transition = null;
    };
    transition(begin);
    dirty = true;
  }
  function rotate(on) {
    spin = on;
    controls.autoRotate = on;
    controls.autoRotateSpeed = 0.92;
    pressed("#spin", on);
  }
  controls.addEventListener("start", () => {
    transition = null;
    rotate(false);
  });
  controls.addEventListener("change", () => (dirty = true));
  function panel() {
    const bar = $("#context"),
      wheel = mode.startsWith("wheel");
    const special =
      mode === "engine" ||
      mode === "cockpit" ||
      wheel ||
      mode === "open" ||
      mode === "bay" ||
      !Object.hasOwn(views, mode);
    app.classList.toggle("detailMode", special);
    bar.hidden = !special;
    if (!special) return;
    let html = `<button id="exit" title="Return to car">${icon("arrow-left")} Car</button>`;
    if (mode === "engine") {
      html += `<button id="run">${running ? "Pause" : "Run"}</button><input id="crank" type="range" min="0" max="720" value="${(angle * 180) / pi}" aria-label="Crank angle"><button id="layer">${["Remove covers", "Cutaway", "Reassemble"][layer]}</button>`;
    } else if (wheel)
      html += `<button id="split">${target["tire" + mode.at(-1)] ? "Fit tire" : "Separate tire"}</button><button id="turn">Spin</button>`;
    else if (mode === "cockpit")
      html +=
        '<label for="steer">Steer</label><input id="steer" aria-label="Steering angle" type="range" min="-125" max="125" value="0"><button id="center">Center</button>';
    else if (mode === "bay" || mode === (su ? "hood" : "deck"))
      html += '<button id="stand">Inspect engine</button>';
    else if (mode === "open")
      html += '<button id="stand">Engine stand</button>';
    else
      html += `<button id="closePart">Close ${{ driver: "door", passenger: "door", hood: "hood", deck: "hatch" }[mode]}</button>`;
    bar.innerHTML = html;
    drawIcons();
    $("#exit").onclick = () => go("exterior");
    if ($("#closePart")) $("#closePart").onclick = () => go("exterior");
    if ($("#stand")) $("#stand").onclick = () => go("engine");
    if (wheel) {
      $("#split").onclick = () => {
        const key = "tire" + mode.at(-1);
        target[key] = 1 - target[key];
        panel();
      };
      $("#turn").onclick = () => {
        running = !running;
        $("#turn").textContent = running ? "Stop" : "Spin";
      };
      $("#turn").textContent = running ? "Stop" : "Spin";
    }
    if (mode === "engine") {
      $("#run").onclick = () => {
        running = !running;
        $("#run").textContent = running ? "Pause" : "Run";
      };
      $("#crank").oninput = (e) => {
        running = false;
        $("#run").textContent = "Run";
        angle = (+e.target.value * pi) / 180;
        motor.update(angle);
        readAngle();
        dirty = true;
      };
      $("#layer").onclick = () => {
        if (engineView.value !== "all") {
          engineView.value = "all";
          frameView();
        }
        layer = (layer + 1) % 3;
        motor.cut(layer);
        panel();
        dirty = true;
      };
    }
    if (mode === "cockpit") {
      $("#steer").oninput = (e) =>
        (target.steering = (+e.target.value * pi) / 180);
      $("#center").onclick = () => {
        $("#steer").value = target.steering = 0;
      };
    }
  }
  function hideMenus() {
    $("#views").hidden = $("#components").hidden = true;
  }
  function go(next, instant = false) {
    const wasStand = mode === "engine";
    rotate(false);
    running = false;
    layer = 0;
    hideMenus();
    mode = next;
    $("#engineTools").hidden = next !== "engine";
    engineView.value = "all";
    if (next === "engine") {
      motor.update(angle);
      readAngle();
    }
    target = blanks();
    if (next === "engine" || wasStand) {
      car.isolate(next === "engine");
      instant = true;
      motor.cut(0);
    }
    if (next === "open")
      Object.assign(target, { hood: 1, deck: 1, driver: 1, passenger: 1 });
    if (next === "bay") target[su ? "hood" : "deck"] = 1;
    if (Object.hasOwn(target, next)) target[next] = 1;
    pressed('[data-part="windows"]', false);
    if (instant || reduced) t = { ...target };
    car.pose(t);
    app.classList.toggle("inCar", mode === "cockpit");
    $("#view span").textContent =
      views[mode] ||
      {
        driver: "Driver",
        passenger: "Passenger",
        deck: "Rear cover",
        hood: "Hood",
      }[mode] ||
      "Wheel";
    for (const b of all("[data-view]"))
      b.classList.toggle("selected", b.dataset.view === mode);
    panel();
    frameView(instant);
  }
  function choose(key) {
    hideMenus();
    if (key === "windows") {
      target.windows = 1 - target.windows;
      pressed('[data-part="windows"]', target.windows);
      return;
    }
    go(key === mode ? "exterior" : key);
  }
  for (const b of all("[data-paint]"))
    b.onclick = () => paint(+b.dataset.paint);
  for (const b of all("[data-part]")) b.onclick = () => choose(b.dataset.part);
  for (const b of all("[data-view]")) b.onclick = () => go(b.dataset.view);
  $("#view").onclick = () => {
    $("#components").hidden = true;
    $("#views").hidden = !$("#views").hidden;
  };
  $("#inspect").onclick = () => {
    $("#views").hidden = true;
    $("#components").hidden = !$("#components").hidden;
  };
  $("#dismiss").onclick = hideMenus;
  function cycle(dir) {
    const keys = Object.keys(views),
      i = Math.max(0, keys.indexOf(mode));
    go(keys[(i + dir + keys.length) % keys.length]);
  }
  $("#next").onclick = () => cycle(1);
  $("#previous").onclick = () => cycle(-1);
  $("#reset").onclick = () => go("exterior");
  $("#spin").onclick = () => rotate(!spin);
  $("#lights").onclick = () => {
    car.lights((lights = !lights));
    pressed("#lights", lights);
    dirty = true;
  };
  $("#night").onclick = () => {
    const dark = document.body.classList.toggle("dark");
    light(dark);
    setIcon("#night", dark ? "sun" : "moon");
    pressed("#night", dark);
    dirty = true;
  };
  $("#full").onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : app.requestFullscreen();
  if (!document.fullscreenEnabled) $("#full").hidden = true;
  document.addEventListener("fullscreenchange", () =>
    setIcon("#full", document.fullscreenElement ? "minimize" : "maximize"),
  );
  $("#snap").onclick = () => {
    renderer.render(scene, camera);
    const c = document.createElement("canvas");
    c.width = canvas.width;
    c.height = canvas.height;
    const ctx = c.getContext("2d"),
      g = ctx.createLinearGradient(0, 0, 0, c.height);
    const palette = document.body.classList.contains("dark")
      ? ["#111216", "#393940", "#131417"]
      : ["#e3e4e7", "#f4f4f6", "#d3d4d8", "#eeeef0"];
    palette.forEach((col, i) => g.addColorStop(i / (palette.length - 1), col));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(canvas, 0, 0);
    const a = document.createElement("a");
    a.download = id + "-" + mode + ".png";
    a.href = c.toDataURL();
    a.click();
  };
  $("#clean").onclick = () => {
    hideMenus();
    const clean = app.classList.toggle("clean");
    setIcon("#clean", clean ? "eye-off" : "eye");
  };
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!$("#views").hidden || !$("#components").hidden) hideMenus();
      else if (app.classList.contains("clean")) $("#clean").click();
      else go("exterior");
    }
    if (
      e.target.tagName === "INPUT" ||
      e.target.tagName === "SELECT" ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey
    )
      return;
    const shortcut = {
      ArrowLeft: "previous",
      ArrowRight: "next",
      h: "clean",
      r: "reset",
      l: "lights",
      d: "night",
    }[e.key];
    if (shortcut) $("#" + shortcut).click();
  });
  let down = null;
  canvas.addEventListener("pointerdown", (e) => {
    hideMenus();
    down = e.isPrimary ? [e.clientX, e.clientY] : null;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (
      !down ||
      Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 ||
      mode === "engine" ||
      app.classList.contains("clean")
    )
      return;
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    );
    const hit = ray.intersectObject(car.rig, true).find(({ object }) => {
      for (let o = object; o; o = o.parent) if (!o.visible) return false;
      return true;
    });
    for (let o = hit?.object; o; o = o.parent)
      if (o.userData.action) {
        choose(o.userData.action);
        break;
      }
  });
  const workshop = (view) => {
    running = false;
    rotate(false);
    panel();
    openWorkshop(id, motor.root.children[0], view, {
      seek: motor.testStand,
      restore: () => motor.testStand(angle, 0, true),
    });
  };
  $("#openBench").onclick = () => workshop("workshop");
  function linkedView() {
    const [hash, detail] = location.hash.slice(1).split("/");
    go(
      Object.hasOwn(views, hash) ||
        ["driver", "passenger", "hood", "deck", "wheel1", "wheel3"].includes(
          hash,
        )
        ? hash
        : "exterior",
      true,
    );
    if (hash === "engine" && isWorkshop(detail)) workshop(detail);
    if (hash === "engine" && Object.hasOwn(presets, detail)) {
      engineView.value = detail;
      engineView.onchange();
      frameView(true);
    }
  }
  linkedView();
  window.addEventListener("hashchange", linkedView);
  ready = true;
  document.body.classList.add("ready");
  function render(now) {
    const dt = Math.min(0.07, (now - last) / 1000);
    last = now;
    if (transition) transition(now);
    if (spin) controls.update(dt);
    let moved = false;
    for (const k of vals)
      if (t[k] !== target[k]) {
        const diff = target[k] - t[k];
        t[k] +=
          reduced || Math.abs(diff) < 0.002
            ? diff
            : diff * (1 - Math.exp(-dt * 7.3));
        moved = true;
      }
    if (moved) {
      car.pose(t);
      dirty = true;
    }
    if (running) {
      if (mode === "engine") {
        angle = (angle + dt * 3.4) % (4 * pi);
        motor.update(angle);
        readAngle();
        $("#crank").value = (angle * 180) / pi;
      } else car.wheels[+mode.at(-1)].spin.rotation.x += dt * 2;
      dirty = true;
    }
    if (dirty) {
      renderer.render(scene, camera);
      dirty = false;
    }
    requestAnimationFrame(render);
  }
  render(performance.now());
  $("#loading").hidden = true;
  app.classList.add("ready");
}
