import { asset } from "./forge";
import "./style.css";
import {
  createElement,
  ArrowLeft,
  Flame,
  Snowflake,
  Zap,
  Camera,
  Download,
  Smartphone,
  Gamepad2,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Box,
  Play,
  MapPin,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Move,
  Bird,
  Wind,
  Eye,
  Scan,
  Timer,
  RotateCw,
  RotateCcw,
  Pause,
  X,
} from "lucide";
import { sound, hit, mix } from "./audio";
import { engine } from "./engine";
const icons = {
  ArrowLeft,
  Flame,
  Snowflake,
  Zap,
  Camera,
  Download,
  Smartphone,
  Gamepad2,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Box,
  Play,
  MapPin,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Move,
  Bird,
  Wind,
  Eye,
  Scan,
  Timer,
  RotateCw,
  RotateCcw,
  Pause,
  X,
};
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const shape = (name) => createElement(icons[name]);
for (const node of all("[data-icon]"))
  node.replaceWith(shape(node.dataset.icon));
const dragons = [
  ["Vaelor", "Fire Drake", "Flame", "a fire-breathing dragon", "#ff6530"],
  ["Nivara", "Frost Drake", "Snowflake", "an ice-armored dragon", "#99e7ff"],
  ["Rhaen", "Storm Drake", "Zap", "a thunder-wielding dragon", "#ffcc75"],
];
let pick = 0,
  view = "home",
  game,
  modal = "",
  busy = false,
  enabled = false;
const dialog = $("dialog"),
  intro = $(".intro"),
  keys = new Set();
const setTitle = (button, title) => {
  button.title = title;
  button.setAttribute("aria-label", title);
};
dragons.forEach(([name], i) => {
  const url = "url(" + asset(name.toLowerCase() + ".webp") + ")";
  const bg = document.createElement("div");
  bg.style.backgroundImage = url;
  $("#art").append(bg);
  const btn = document.createElement("button");
  btn.className = "portrait";
  btn.style.backgroundImage = url;
  setTitle(btn, name);
  btn.onclick = () => select(i);
  $("#choices").append(btn);
});
const query = new URLSearchParams(location.search);
const shortcuts = {
  ignition: [
    "Zap",
    "Replay ignition",
    "Drift off Tianmen Mountain and watch the 911 break apart as your wings unfold.",
  ],
  gate: [
    "Zap",
    "Break the seal",
    "Approach the golden gate. Hold breath to shatter its stone seal early.",
  ],
  storm: [
    "Zap",
    "Fly the storm",
    "Dive into the gorge and roll between the lightning forks above the river.",
  ],
  river: [
    "Wind",
    "Fly the river",
    "Trail your tail through the water below the falls. Hold dive for a longer skim or climb to break away.",
  ],
};
const startPoint = Object.keys(shortcuts).find((k) => query.has(k)) ?? "ride";
if (startPoint !== "ride") {
  const launch = $(".intro .primary");
  launch.dataset.go = startPoint;
  const [icon, label] = shortcuts[startPoint];
  launch.replaceChildren(shape(icon), label);
}
function select(n) {
  pick = (n + dragons.length) % dragons.length;
  const [name, kind, symbol, description] = dragons[pick];
  all(".portrait").forEach((p, i) =>
    p.setAttribute("aria-pressed", i === pick),
  );
  all("#art div").forEach((p, i) => p.classList.toggle("on", i === pick));
  $("#name").textContent = $("#caption h2").textContent = name;
  $("#kind").textContent = $("#caption small").textContent = kind;
  $(".eyebrow svg").replaceWith(shape(symbol));
  $("#breath svg").replaceWith(shape(symbol));
  $("#synopsis").textContent =
    shortcuts[startPoint]?.[2] ??
    "Race off the edge of Tianmen Mountain and take flight as " +
      description +
      ".";
  intro.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 380 });
  hit(154, 44, 0.18);
}
select(0);
const motes = $("#motes"),
  ctx = motes.getContext("2d");
const stars = Array.from({ length: 106 }, () => [
  Math.random(),
  Math.random(),
  0.3 + Math.random(),
  Math.random() * 10,
]);
let prev = 0;
function sparks(t) {
  if (view !== "home") return;
  requestAnimationFrame(sparks);
  if (t - prev < 33) return;
  prev = t;
  if (motes.width !== innerWidth || motes.height !== innerHeight) {
    motes.width = innerWidth;
    motes.height = innerHeight;
  }
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.globalCompositeOperation = "lighter";
  for (const [a, b, c, d] of stars) {
    const v = (b + t * 0.000053 * c) % 1,
      x = a * innerWidth + v * 50 + Math.sin(t * 0.001 + d) * 16,
      y = innerHeight * (1 - v * 0.57);
    ctx.fillStyle = ctx.shadowColor = dragons[pick][4];
    ctx.shadowBlur = 6;
    ctx.globalAlpha =
      (0.45 + 0.28 * Math.sin(t * 0.003 + d)) * Math.sin(v * Math.PI);
    ctx.beginPath();
    ctx.ellipse(x, y, c * 0.82, c * 2.1, 0.54, 0, Math.PI * 2);
    ctx.fill();
  }
}
requestAnimationFrame(sparks);
function setView(v) {
  view = v;
  document.body.dataset.view = v;
  keys.clear();
  if (v === "home") {
    document.body.removeAttribute("data-clean");
    game?.stop();
    mix("home", 0, false);
    requestAnimationFrame(sparks);
  }
}
function close() {
  if (dialog.open) dialog.close();
  modal = "";
  keys.clear();
  game?.pause(false);
}
function popup(id, body) {
  modal = id;
  keys.clear();
  game?.pause(true);
  mix("pause", 0, false);
  $("article").innerHTML = body;
  if (!dialog.open) dialog.showModal();
  $("article")
    .querySelectorAll("[data-go]")
    .forEach((btn) => (btn.onclick = () => go(btn.dataset.go)));
}
const jumps =
  '<div class="jumps">' +
  ["ignition", "river", "storm", "gate"]
    .map(
      (k) =>
        `<button class="secondary" data-go="${k}">${shortcuts[k][1]}</button>`,
    )
    .join("") +
  "</div>";
function pause() {
  popup(
    "paused",
    '<small>Tianmen Mountain</small><h2>Paused</h2><button class="primary" data-go="resume">Resume</button>' +
      jumps +
      '<button class="secondary" data-go="ride">Restart ride</button><button class="secondary" data-go="home">Main menu</button>',
  );
}
function controls() {
  const row = (label, ...k) =>
    '<div class="row">' +
    label +
    "<span>" +
    k.map((v) => "<kbd>" + v + "</kbd>").join("") +
    "</span></div>";
  popup(
    "controls",
    "<small>Dragonfall</small><h2>Controls</h2>" +
      row("Steer", "A", "D", "←", "→") +
      row("Accelerate / climb", "W", "↑") +
      row("Brake / dive", "S", "↓") +
      row("Boost / breath", "Space") +
      row("Barrel roll", "Q", "E") +
      row("Quarter speed", "T") +
      row("Hide controls", "H") +
      row("Photo mode", "P") +
      row("Pause", "Esc") +
      '<p>The car accelerates toward the cliff. After the fall, steer between the peaks and dive through the clouds. Release the controls to follow the valley. At the falls, hold dive to skim longer or climb to lift off. Hold breath to strike the water or shatter the golden seal before the final ascent.</p><p>On touchscreens, hold the arrows and the lightning button.</p><button data-go="resume" class="primary">Got it</button>',
  );
}
$("#map").onclick = () =>
  popup(
    "map",
    '<small>Hunan, China</small><h2>Tianmen Mountain</h2><img alt="Tianmen peaks at dusk" src="' +
      asset("tianmen.webp") +
      '"><p>Take the silver 911 GT3 RS down the mountain road. Beyond the last gate, the road gives way. Tumble into open air and spread your wings.</p><p>Follow the river through the pines, cross the storm and climb into the sunset.</p><button class="primary" data-go="ride">Start Ride</button><button class="secondary" data-go="credits">Credits</button>',
  );
function ending() {
  popup(
    "end",
    '<small>Tianmen Mountain</small><h2>Flight complete</h2><button class="primary" data-go="fly">Fly again</button>' +
      jumps +
      '<button class="secondary" data-go="ride">Ride again</button><button class="secondary" data-go="home">Main menu</button>',
  );
}
function update(s) {
  if ($("#hud").dataset.mode !== s.mode) $("#hud").dataset.mode = s.mode;
  $("#speed").textContent = Math.round(s.speed);
  if ($("#prompt").dataset.stage !== s.mode) {
    $("#prompt").dataset.stage = s.mode;
    $("#prompt")
      .getAnimations()
      .forEach((a) => a.cancel());
    $("#prompt").animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.76 }, { opacity: 0 }],
      { duration: 4800, fill: "forwards" },
    );
    $("#prompt").innerHTML =
      s.mode === "drive"
        ? "<kbd>A</kbd><kbd>D</kbd> Steer <kbd>W</kbd> Accelerate <kbd>Space</kbd> Boost"
        : s.mode === "fly"
          ? "<kbd>A</kbd><kbd>D</kbd> Steer <kbd>W</kbd><kbd>S</kbd> Climb / dive <kbd>Space</kbd> Breath <kbd>Q</kbd><kbd>E</kbd> Roll"
          : "";
  }
}
async function go(v) {
  if (busy) return;
  close();
  if (v === "resume") return;
  if (v === "home") {
    setView("home");
    return;
  }
  if (v === "credits") {
    popup(
      "credits",
      '<h2>Credits</h2><p>Dragonfall features three original dragon designs, procedural 3D models and illustrated menu artwork.</p><p>911 GT3 RS model adapted from Porsche GT3 RS by Black Snow. Geometry, materials and animation modified.</p><a href="https://sketchfab.com/3d-models/porsche-gt3-rs-e738eae819c34d19a31dd066c45e0f3d" target="_blank" rel="noopener">Original model ↗</a><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0 ↗</a><button class="primary" data-go="resume">Close</button>',
    );
    return;
  }
  busy = true;
  $("#loading").hidden = false;
  hit();
  await new Promise((r) => setTimeout(r, 32));
  try {
    game ??= await engine($("#world"), keys, update, ending);
    const studio = v === "viewer";
    for (const b of all(".bar button")) {
      b.classList.remove("on");
      if (b.id !== "reset") b.setAttribute("aria-pressed", "false");
    }
    $("#wings").title = $("#wings span").textContent = "Fold wings";
    $("#detail span").textContent = "Head";
    $("#prompt").dataset.stage = "";
    await game.start(v, pick);
    $("#tempo").setAttribute("aria-pressed", "false");
    $("#tempo span").textContent = "1×";
    document.body.removeAttribute("data-clean");
    setView(studio ? "viewer" : "ride");
  } catch (err) {
    console.error(err);
    setView("home");
    popup(
      "error",
      '<h2>3D unavailable</h2><p>Enable WebGL 2 and hardware acceleration in your browser, then try loading the scene again.</p><button class="primary" data-go="resume">Back</button>',
    );
  } finally {
    $("#loading").hidden = true;
    busy = false;
  }
}
all("[data-go]").forEach((b) => (b.onclick = () => go(b.dataset.go)));
function tempo() {
  if (busy || modal || view === "home") return;
  const on = game.slowMotion();
  $("#tempo").setAttribute("aria-pressed", on);
  $("#tempo span").textContent = on ? "¼×" : "1×";
}
$("#tempo").onclick = tempo;
for (const button of all("[data-roll]"))
  button.onclick = () => game.roll(Number(button.dataset.roll));
$("#world").addEventListener("pointerdown", () =>
  document.body.removeAttribute("data-clean"),
);
function togglePhoto() {
  if (busy || view === "home" || (modal && modal !== "photo")) return;
  keys.clear();
  if (modal === "photo") {
    modal = "";
    document.body.removeAttribute("data-photo");
    $("#photolab").hidden = true;
    game.closePhoto();
    $("#photo").focus({ preventScroll: true });
    return;
  }
  modal = "photo";
  mix("pause", 0, false);
  document.body.dataset.photo = "";
  $("#photolab").hidden = false;
  game.openPhoto();
  $("#exitPhoto").focus({ preventScroll: true });
}
$("#photo").onclick = $("#exitPhoto").onclick = togglePhoto;
$("#savePhoto").onclick = async () => {
  const button = $("#savePhoto");
  button.disabled = true;
  try {
    await game.savePhoto();
  } catch (error) {
    console.error(error);
    alert("Couldn't save this photo. Please try again.");
  } finally {
    button.disabled = false;
  }
};
$("#pause").onclick = pause;
$("#help").onclick = controls;
$("#back").onclick = () => go("home");
function dismiss() {
  if (modal === "end") go("home");
  else close();
}
$("#close").onclick = dismiss;
dialog.oncancel = (e) => {
  e.preventDefault();
  dismiss();
};
dialog.onclick = (e) => {
  if (e.target === dialog) dismiss();
};
function icon() {
  $("#sound").replaceChildren(shape(enabled ? "Volume2" : "VolumeX"));
  setTitle($("#sound"), enabled ? "Mute" : "Turn sound on");
  const full = !!document.fullscreenElement;
  $("#screen").replaceChildren(shape(full ? "Minimize" : "Maximize"));
  setTitle($("#screen"), full ? "Exit fullscreen" : "Enter fullscreen");
}
icon();
$("#sound").onclick = () => {
  enabled = !enabled;
  sound(enabled);
  icon();
  hit(216, 130, 0.09);
};
if (!document.fullscreenEnabled) $("#screen").style.display = "none";
$("#screen").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
document.onfullscreenchange = icon;
for (const button of all(".bar button"))
  button.onclick = () => {
    let on = game.inspect(button.id);
    if (button.id === "reset") {
      all(".bar button").forEach((b) => b.classList.remove("on"));
      $("#detail span").textContent = "Head";
      $("#wings").title = $("#wings span").textContent = "Fold wings";
    } else button.classList.toggle("on", on);
    if (button.id === "detail") $("#eye").classList.remove("on");
    if (button.id === "eye") $("#detail").classList.remove("on");
    if (button.id === "soar") {
      $("#wings").classList.remove("on");
      $("#wings").title = $("#wings span").textContent = "Fold wings";
    }
    if (button.id === "wings") {
      $("#soar").classList.remove("on");
      $("#wings").title = $("#wings span").textContent = on
        ? "Spread wings"
        : "Fold wings";
    }
    for (const item of all(".bar button:not(#reset)"))
      item.setAttribute("aria-pressed", item.classList.contains("on"));
  };
const alias = {
  KeyW: "ArrowUp",
  KeyS: "ArrowDown",
  KeyA: "ArrowLeft",
  KeyD: "ArrowRight",
};
onkeydown = (e) => {
  if (
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    (e.code === "KeyP" || (modal === "photo" && e.code === "Escape"))
  ) {
    if (!e.repeat) togglePhoto();
    return;
  }
  if (busy || modal) return;
  if (view !== "home" && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) {
    if (e.code === "KeyT") return tempo();
    if (view === "ride") {
      if (e.code === "KeyH") return document.body.toggleAttribute("data-clean");
      if (e.code === "KeyQ" || e.code === "KeyE")
        return game.roll(e.code === "KeyQ" ? -1 : 1);
    }
  }
  let k = alias[e.code] || e.code;
  if (k === "Escape") {
    e.preventDefault();
    return view === "ride" ? pause() : view === "viewer" ? go("home") : null;
  }
  if (view === "home") {
    if (k === "ArrowLeft" || k === "ArrowRight")
      select(pick + (k === "ArrowLeft" ? -1 : 1));
    if (k === "Enter" && e.target === document.body) go(startPoint);
  } else if (view === "ride" && (k.startsWith("Arrow") || k === "Space")) {
    e.preventDefault();
    keys.add(k);
  }
};
onkeyup = (e) => keys.delete(alias[e.code] || e.code);
onblur = () => {
  keys.clear();
  if (view === "ride" && !busy && !modal) pause();
};
for (const b of all("[data-key]")) {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    keys.add(b.dataset.key);
  };
  b.onlostpointercapture =
    b.onpointercancel =
    b.onpointerup =
      () => keys.delete(b.dataset.key);
  b.oncontextmenu = (e) => e.preventDefault();
}
