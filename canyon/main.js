import {
  createElement,
  Flag,
  Layers,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Maximize,
  Minimize,
  EyeOff,
  SkipBack,
  SkipForward,
  ChevronsUp,
  CirclePause,
  Zap,
  Speech,
  ArrowLeft,
  Film,
  X,
} from "lucide";
import { exportPanel } from "./export.js";
import { world } from "./world.js";
import { duration, finish, stageAt, stages, trial, sat } from "./track.js";
import { soundtrack } from "./audio.js";

const $ = (id) => document.getElementById(id);
const canvas = $("view"),
  body = document.body;
const query = new URLSearchParams(location.search);
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
let mode = "show",
  paused = false,
  done = false,
  dirty = true,
  ready = false,
  wasPlaying = false;
let circuit,
  t = 0,
  when = 0,
  stage = -1,
  lastShot = 0,
  record = Infinity;
let pixel = 1,
  slow = 0,
  quick = 0,
  toastTimer,
  previousTime = 0;
const race = trial(),
  down = new Set(),
  pointers = new Map();
const sound = soundtrack(notice);
let mutedByChoice = false,
  locked = false,
  resumeAfterExport = false;
const icons = {
  Film,
  X,
  Flag,
  Layers,
  ChevronLeft,
  ChevronRight,
  SkipBack,
  SkipForward,
  ChevronsUp,
  CirclePause,
  Zap,
};
for (const el of document.querySelectorAll("[data-icon]"))
  el.append(createElement(icons[el.dataset.icon]));
function icon(id, graphic, name) {
  const el = $(id);
  if (el.dataset.action === name) return;
  el.setAttribute("aria-label", name);
  el.dataset.action = name;
  el.replaceChildren(createElement(graphic));
}
function controls() {
  icon(
    "listen",
    sound.on ? Volume2 : VolumeX,
    sound.on ? "Mute" : "Enable sound",
  );
  icon(
    "narrate",
    Speech,
    sound.voice ? "Disable narration" : "Enable narration",
  );
  icon("freeze", paused ? Play : Pause, paused ? "Play" : "Pause");
  icon("clean", EyeOff, "Hide controls");
  icon(
    "screen",
    document.fullscreenElement ? Minimize : Maximize,
    document.fullscreenElement ? "Exit full screen" : "Full screen",
  );
  icon("exit", ArrowLeft, "Exit to preview");
  $("screen").hidden = !document.fullscreenEnabled;
  $("narrate").hidden = mode !== "breakdown" || !sound.support;
  $("narrate").setAttribute("aria-pressed", sound.voice);
  $("narrate").title = sound.voice
    ? "Disable device narration (N)"
    : "Enable device narration (N)";
  $("exit").hidden = mode === "show";
  $("modes").hidden = mode !== "show";
  $("director").hidden = mode !== "breakdown";
  $("caption").hidden = mode !== "breakdown";
  $("pedals").hidden = $("fuel").hidden = $("keys").hidden = mode !== "race";
  $("seek").hidden = mode === "race";
  $("freeze").title = paused ? "Play (P)" : "Pause (P)";
  $("listen").title = sound.on ? "Mute (M)" : "Enable sound (M)";
}
function notice(msg) {
  clearTimeout(toastTimer);
  $("toast").textContent = msg;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => {
    $("toast").hidden = true;
    controls();
  }, 2800);
}
function layout() {
  if (!circuit || locked) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const maxPixels = query.get("quality") === "high" ? 2700000 : 1450000;
  const scale =
    Math.min(window.devicePixelRatio || 1, Math.sqrt(maxPixels / (w * h)), 2) *
    pixel;
  circuit.resize(
    Math.max(8, Math.round(w * scale)),
    Math.max(8, Math.round(h * scale)),
    query.get("quality") === "high",
  );
  dirty = true;
}
function changeCaption(speak) {
  const next = stageAt(t);
  if (next === stage || mode !== "breakdown") return;
  stage = next;
  const [, title, copy, line] = stages[stage];
  const el = $("caption");
  el.querySelector("h1").textContent = title;
  el.querySelector("p").textContent = copy;
  $("effect").textContent =
    String(stage + 1).padStart(2, "0") + " / " + stages.length;
  el.classList.remove("pop");
  void el.clientWidth;
  el.classList.add("pop");
  if (speak && !paused) sound.say(line);
}
function seek(value, speak = true) {
  if (mode === "race") return;
  sound.cancel();
  t = Math.min(duration - 0.001, Math.max(0, value));
  lastShot = performance.now();
  dirty = true;
  stage = -1;
  changeCaption(speak);
}
function skip(n) {
  if (mode === "race") return;
  seek(
    mode === "breakdown"
      ? stages[Math.max(0, Math.min(stages.length - 1, stage + n))][0]
      : t + n * 3,
  );
}
function keysOff() {
  down.clear();
  pointers.clear();
  for (const b of document.querySelectorAll("[data-key]"))
    b.classList.remove("down");
}
function start(k, t0 = 0, user = true) {
  keysOff();
  done = paused = false;
  dirty = true;
  stage = -1;
  previousTime = 0;
  $("panel").hidden = true;
  body.dataset.mode = mode = k;
  race.reset();
  t = t0;
  if (user) body.classList.remove("clean", "nohud");
  sound.cancel();
  if (k !== "breakdown") sound.speak(false);
  if (user && k !== "show" && !mutedByChoice) sound.sound(true);
  if (user && k === "breakdown" && sound.support && !mutedByChoice)
    sound.speak(true);
  sound.pause(false);
  changeCaption(true);
  controls();
  when = lastShot = performance.now();
  if (k === "race" && user) notice("Auto throttle on · Steer around rocks");
}
function pause(on) {
  if (!ready || done || locked) return;
  keysOff();
  paused = on;
  when = performance.now();
  sound.pause(on);
  controls();
  if (mode === "race") {
    $("panel").hidden = !on;
    if (on) {
      $("title").textContent = "Paused";
      $("subtitle").textContent = "Beat five rivals to the checkered gate.";
      $("continue").hidden = false;
      $("continue").focus({ preventScroll: true });
    }
  } else if (on) body.classList.remove("clean", "nohud");
  if (!on && mode === "breakdown" && t - stages[stage][0] < 0.64)
    sound.say(stages[stage][3]);
}
function end(rank) {
  paused = done = true;
  keysOff();
  sound.pause(true);
  body.classList.remove("clean", "nohud");
  const best = t < record;
  if (best) {
    record = t;
    try {
      localStorage.setItem("redmesa-best", String(record));
    } catch {}
  }
  $("panel").hidden = false;
  $("continue").hidden = true;
  $("title").textContent = rank === 1 ? "You won" : ordinal(rank) + " place";
  $("subtitle").textContent =
    t.toFixed(2) +
    " seconds · " +
    (best ? "Personal best" : "Best " + record.toFixed(2) + "s");
  $("reset").focus({ preventScroll: true });
}
function ordinal(n) {
  return n + (["th", "st", "nd", "rd"][n] || "th");
}
function has(k) {
  return down.has(k) || [...pointers.values()].includes(k);
}
function step(dt) {
  const input = {
    side: Number(has("right")) - Number(has("left")),
    brake: has("brake"),
    gas: has("gas"),
    fire: has("fire"),
  };
  if (mode === "race") {
    while (dt > 0) {
      const h = Math.min(dt, 1 / 100);
      race.step(h, input, circuit.barriers);
      dt -= h;
    }
    const state = race.read();
    t = state.clock;
    return state;
  }
  t += dt;
  if (t >= duration) {
    t %= duration;
    stage = -1;
  }
  changeCaption(true);
  return null;
}
function frame(now) {
  const elapsed = Math.max(0, (now - when) * 0.001);
  when = now;
  if (locked || (paused && !dirty) || document.hidden) {
    requestAnimationFrame(frame);
    return;
  }
  const dt =
    paused || dirty ? 0 : Math.min(elapsed, mode === "race" ? 0.12 : 0.5);
  const player = step(dt);
  const story = mode === "breakdown";
  const { p, rank, boost } = circuit.draw(t, story, player, dirty);
  if ($("interface").hidden) {
    $("loading").hidden = true;
    $("interface").hidden = false;
  }
  dirty = false;
  sound.update(p, boost, t, story);
  $("rank").textContent = ordinal(rank);
  $("speed").textContent = Math.round(p.speed * 2.23694);
  $("seek").value = t;
  $("line").style.transform =
    "scaleX(" + sat(player ? p.d / finish : t / duration) + ")";
  if (player) {
    $("fuel").firstElementChild.style.transform = "scaleX(" + p.charge + ")";
    $("distance").textContent =
      Math.max(0, finish - p.d).toFixed(0) + " m left";
    if (p.d >= finish) end(rank);
  } else if (previousTime === 0)
    $("distance").innerHTML = "Red Mesa <i></i> 2.35 km";
  previousTime = t;
  if (!paused && query.get("quality") !== "high" && now - lastShot > 1300) {
    slow = elapsed > 0.039 ? slow + 1 : Math.max(0, slow - 1);
    quick = elapsed < 0.021 ? quick + 1 : 0;
    if (slow > 7 && pixel > 0.62) {
      pixel = Math.max(0.62, pixel * 0.82);
      slow = 0;
      layout();
    } else if (quick > 150 && pixel < 1) {
      pixel = Math.min(1, pixel * 1.12);
      quick = 0;
      layout();
    }
  }
  requestAnimationFrame(frame);
}
function hide() {
  if (done) return;
  body.classList.toggle("clean");
  body.classList.remove("nohud");
}
function audioToggle() {
  mutedByChoice = sound.on;
  sound.sound(!sound.on);
  if (paused) sound.pause(true);
  controls();
}
function voiceToggle() {
  if (!sound.support || mode !== "breakdown") return;
  mutedByChoice = false;
  sound.speak(!sound.voice);
  if (sound.voice && !paused) sound.say(stages[stage][3]);
  controls();
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    notice("Full screen is unavailable here.");
  }
}
$("drive").onclick = $("raceNow").onclick = () => start("race");
$("story").onclick = () => start("breakdown");
$("exit").onclick = $("leave").onclick = () => start("show");
$("reset").onclick = () => start(mode);
$("continue").onclick = () => pause(false);
$("listen").onclick = audioToggle;
$("narrate").onclick = voiceToggle;
$("screen").onclick = fullscreen;
$("clean").onclick = hide;
$("freeze").onclick = () => pause(!paused);
$("previous").onclick = () => skip(-1);
$("next").onclick = () => skip(1);
$("seek").oninput = (e) => seek(e.target.valueAsNumber, false);
$("seek").onchange = () => {
  if (!paused && mode === "breakdown" && t - stages[stage][0] < 0.35)
    sound.say(stages[stage][3]);
};
canvas.onclick = () => {
  if (body.classList.contains("clean")) hide();
  else if (mode !== "race") pause(!paused);
};
for (const button of document.querySelectorAll("[data-key]")) {
  const k = button.dataset.key;
  button.onpointerdown = (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, k);
    button.classList.add("down");
  };
  button.onlostpointercapture = button.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    if (!has(k)) button.classList.remove("down");
  };
}
const keys = {
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  KeyW: "gas",
  ArrowUp: "gas",
  KeyS: "brake",
  ArrowDown: "brake",
  Space: "fire",
  ShiftLeft: "fire",
};
document.addEventListener("keydown", (e) => {
  if (
    !ready ||
    locked ||
    !$("slate").hidden ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  if (e.target === $("seek") && e.code.startsWith("Arrow")) return;
  if (mode === "race" && keys[e.code] && !paused) {
    e.preventDefault();
    down.add(keys[e.code]);
    return;
  }
  if (e.repeat) return;
  if (e.code === "Escape") {
    if (body.classList.contains("clean")) hide();
    else if (mode !== "show") start("show");
    return;
  }
  if (e.code === "KeyR") start(mode);
  if (done) return;
  if (e.code === "KeyP" || (e.code === "Space" && e.target === body)) {
    e.preventDefault();
    pause(!paused);
  }
  if (e.code === "KeyH") hide();
  if (e.code === "KeyM") audioToggle();
  if (e.code === "KeyN") voiceToggle();
  if (e.code === "KeyF") fullscreen();
  if (e.code === "ArrowRight") skip(1);
  if (e.code === "ArrowLeft") skip(-1);
});
document.addEventListener("keyup", (e) => down.delete(keys[e.code]));
window.addEventListener("blur", keysOff);
document.addEventListener("visibilitychange", () => {
  if (locked || !$("slate").hidden) return;
  if (document.hidden) {
    wasPlaying = !paused;
    pause(true);
  } else if (wasPlaying && mode !== "race") pause(false);
});
document.addEventListener("fullscreenchange", controls);
window.addEventListener("resize", layout);
$("retry").onclick = () => location.reload();
function fail(error) {
  $("loading").hidden = false;
  $("notice").textContent =
    error?.response ||
    error?.name === "TypeError" ||
    error?.target?.tagName === "IMG"
      ? "Couldn’t load the car or terrain. Check your connection and reload."
      : "The 3D scene needs WebGL 2 and hardware acceleration.";
  $("retry").hidden = false;
  sound.pause(true);
}
canvas.addEventListener("webglcontextlost", fail);
try {
  try {
    record = Number(localStorage.getItem("redmesa-best")) || Infinity;
  } catch {}
  circuit = await world(canvas, (event) => {
    if (!event.lengthComputable || !event.total) return;
    const percent = Math.round((event.loaded / event.total) * 100);
    $("notice").textContent =
      percent < 100
        ? "Loading 911 GT3 RS · " + percent + "%"
        : "Preparing Red Mesa";
  });
  layout();
  const k = query.get("mode"),
    initial = query.has("reel")
      ? "breakdown"
      : ["race", "breakdown"].includes(k)
        ? k
        : "show";
  const seconds =
    initial === "race" ? 0 : Math.max(0, Math.min(47.99, +query.get("t") || 0));
  start(initial, seconds, false);
  ready = true;
  exportPanel({
    circuit,
    canvas,
    lock() {
      resumeAfterExport = !paused;
      locked = true;
      keysOff();
      sound.pause(true);
    },
    restore() {
      locked = false;
      layout();
      when = lastShot = performance.now();
      if (resumeAfterExport) sound.pause(false);
    },
  });
  if (query.has("still") || (reduced && !query.has("reel"))) pause(true);
  if (query.has("reel") || query.has("clean")) body.classList.add("clean");
  if (query.has("clean")) body.classList.add("nohud");
  if (query.has("reel") && query.has("sound")) {
    paused = true;
    controls();
    $("slate").hidden = false;
    function take(mute) {
      $("slate").hidden = true;
      mutedByChoice = mute;
      start("breakdown", seconds);
      body.classList.add("clean");
      if (query.has("clean")) body.classList.add("nohud");
    }
    $("withsound").onclick = () => take(false);
    $("without").onclick = () => take(true);
  }
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  fail(error);
}
