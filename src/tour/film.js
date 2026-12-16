import { routes, routeIds, vehicleList, cars } from "./palettes";
import { marks, lenses, length } from "./timeline";
import { resolution } from "../resolution";
import { exportPanel, trackURL } from "./export";
import "./film.css";

const $ = (id) => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export function createFilm({ stage, renderer, request, leave, iconButton }) {
  const hud = $("film-ui"),
    canvas = renderer.domElement,
    picker = $("film-select");
  const scale = $("film-scale"),
    seek = $("film-time"),
    clock = $("film-stamp");
  const quality = resolution();
  let active = false,
    locationId,
    car,
    angle = "auto",
    vertical = false,
    clean = false;
  let running = false,
    stamp = 0,
    previous = 0,
    scrubbing = false,
    music,
    muted = true;
  let resumed = false,
    modal = false,
    display;
  function audio() {
    if (!music) return;
    if (!active || document.hidden || !running || muted || modal || scrubbing) {
      music.pause();
    } else if (music.paused) {
      if (music.readyState) music.currentTime = stamp % length;
      music.play().catch(() => {
        if (music.paused && running && active && !muted && !modal) {
          muted = true;
          soundIcon();
        }
      });
    }
  }
  function soundIcon() {
    iconButton(
      "film-audio",
      muted ? "volume-x" : "volume-2",
      muted ? "Turn on music" : "Mute music",
    );
    $("film-audio").removeAttribute("data-tip");
  }
  function setPlayback(on) {
    running = on;
    previous = 0;
    iconButton(
      "film-play",
      on ? "pause" : "play",
      on ? "Pause film" : "Play film",
    );
    $("film-play").removeAttribute("data-tip");
    audio();
    request();
  }
  function toggle() {
    if (!running && stamp === length) stamp = 0;
    setPlayback(!running);
  }
  function sound() {
    if (!music) {
      music = new Audio(trackURL);
      music.loop = true;
      music.volume = 0.68;
    }
    muted = !muted;
    soundIcon();
    if (!muted && !running) setPlayback(true);
    else audio();
  }
  function updateDisplay() {
    const spec = vehicleList[car];
    $("film-city").textContent = routes[locationId].label;
    $("film-place").textContent = routes[locationId].subtitle;
    $("film-car").querySelector("b").textContent = spec.model;
    $("film-car").querySelector(".car-dot").style.background =
      car === "porsche"
        ? document
            .querySelector("#colors [aria-pressed=true]")
            .style.getPropertyValue("--paint")
        : spec.color;
    $("film-lens").querySelector("b").textContent = lenses[angle];
    $("film-lens").dataset.lens = angle;
    $("film-lens").setAttribute("aria-description", lenses[angle]);
    $("film-location").setAttribute(
      "aria-description",
      routes[locationId].label,
    );
    $("film-car").setAttribute(
      "aria-description",
      spec.name + " " + spec.model,
    );
    $("film-cuts").hidden = angle !== "auto";
    $("film-crop").setAttribute("aria-pressed", String(vertical));
    document.body.classList.toggle("vertical", vertical);
    canvas.setAttribute(
      "aria-label",
      spec.name +
        " " +
        spec.model +
        " in " +
        routes[locationId].label +
        ". " +
        lenses[angle] +
        ".",
    );
    seek.value = stamp;
    clock.textContent = "0:" + String(Math.floor(stamp)).padStart(2, "0");
    scale.style.width = (100 * stamp) / length + "%";
  }
  function hide(value) {
    clean = value;
    $("film-hud").hidden = clean;
    $("film-reveal").hidden = !clean;
    if (active) hud.focus({ preventScroll: true });
  }
  function open(id, vehicle) {
    const continuing = id === locationId;
    locationId = id;
    car = vehicle;
    active = true;
    if (!continuing) stamp = 0;
    if (car !== "porsche" && angle === "cockpit") angle = "auto";
    document.body.classList.add("filming");
    hud.hidden = false;
    hide(false);
    updateDisplay();
    setPlayback(continuing ? resumed : !reduced.matches);
  }
  function close() {
    if (!active) return;
    active = false;
    resumed = running;
    audio();
    panel.close();
    if (picker.open) picker.close();
    modal = false;
    previous = 0;
    display = null;
    scrubbing = false;
    hud.hidden = true;
    document.body.classList.remove("vertical", "filming");
  }
  function render(now) {
    if (!active || panel.busy || document.hidden || (modal && display))
      return false;
    const live = running && !modal && !scrubbing;
    if (live && previous && now > previous) {
      const dt = (now - previous) / 1000;
      quality.sample(dt);
      // A busy GPU can lag in preview. Never skip an entire cut to
      // compensate. Export uses the selected frame rate and skips nothing.
      stamp = (stamp + Math.min(0.18, dt)) % length;
      if (
        music &&
        !muted &&
        music.readyState >= 2 &&
        Math.abs(music.currentTime - stamp) > 0.31
      )
        music.currentTime = stamp;
    }
    previous = live ? now : 0;
    const w = vertical ? minFrameWidth() : innerWidth,
      h = vertical ? (w * 16) / 9 : innerHeight;
    const ratio = live
      ? quality.ratio(w, h, Math.min(2, Math.max(devicePixelRatio, 1.36)))
      : Math.min(2.3, Math.sqrt(2330000 / (w * h)));
    const width = Math.max(1, Math.round(w * ratio)),
      height = Math.max(1, Math.round(h * ratio));
    const key = [stamp, width, height, angle, live || scrubbing].join(":");
    if (display !== key) {
      stage.shoot(stamp, angle, width, height, !live && !scrubbing);
      display = key;
      clock.textContent = "0:" + String(Math.floor(stamp)).padStart(2, "0");
      seek.value = stamp;
      scale.style.width = (100 * stamp) / length + "%";
    }
    return live;
  }
  function minFrameWidth() {
    return Math.min(innerWidth, (innerHeight * 9) / 16);
  }
  function modalState(value) {
    modal = value;
    previous = 0;
    if (!value) display = null;
    audio();
    if (value && scrubbing) scrubbing = false;
    if (active) request();
  }
  const panel = exportPanel({ renderer, stage, modalState });
  function choose(kind) {
    const locations = kind === "location",
      vehicles = kind === "car";
    const choices = locations
      ? routeIds
      : vehicles
        ? cars
        : Object.keys(lenses).filter(
            (l) => l !== "cockpit" || car === "porsche",
          );
    const selected = locations ? locationId : vehicles ? car : angle;
    $("select-heading").textContent = locations
      ? "Location"
      : vehicles
        ? "Car"
        : "Camera";
    const options = $("film-options");
    options.dataset.kind = kind;
    options.replaceChildren();
    options.classList.toggle("seven", choices.length === 7);
    let focus;
    for (const id of choices) {
      const el = document.createElement("button");
      el.setAttribute("aria-pressed", id === selected);
      el.dataset.choice = id;
      if (locations) {
        el.dataset.route = id;
        el.innerHTML = `<span><b>${routes[id].label}</b><small>${routes[id].subtitle}</small></span>`;
      } else if (vehicles) {
        const spec = vehicleList[id];
        el.innerHTML = `<span class="car-dot"></span><span><small>${spec.name}</small><b>${spec.model}</b></span>`;
        el.firstChild.style.background =
          id === "porsche"
            ? $("film-car").querySelector(".car-dot").style.background
            : spec.color;
      } else {
        const count = id === "auto" ? "<small>5 shots · 15 s</small>" : "";
        el.innerHTML = `<span>${count}<b>${lenses[id]}</b></span>`;
      }
      if (id === selected) focus = el;
      el.onclick = () => {
        picker.close();
        if (id === selected) return;
        if (locations || vehicles) {
          const hash =
            "film/" +
            (locations ? id : locationId) +
            "/" +
            (vehicles ? id : car);
          location.hash = hash;
        } else {
          angle = id;
          updateDisplay();
          request();
        }
      };
      options.appendChild(el);
    }
    modalState(true);
    picker.showModal();
    focus.focus({ preventScroll: true });
  }
  $("film-cuts").innerHTML = marks
    .slice(1, -1)
    .map((t) => `<i style="left:${(100 * t) / length}%"></i>`)
    .join("");
  $("film-location").onclick = () => choose("location");
  $("film-car").onclick = () => choose("car");
  $("film-lens").onclick = () => choose("camera");
  $("film-back").onclick = leave;
  $("film-drive").onclick = () => {
    location.hash = "drive/" + locationId + "/" + car;
  };
  $("film-audio").onclick = sound;
  $("film-clean").onclick = () => hide(true);
  $("film-reveal").onclick = () => hide(false);
  $("film-play").onclick = toggle;
  $("film-crop").onclick = () => {
    vertical = !vertical;
    updateDisplay();
    request();
  };
  $("film-export").onclick = () => panel.open(locationId, car, angle, stamp);
  picker.querySelector("[data-dismiss]").onclick = () => picker.close();
  picker.onclose = () => {
    if (!picker.open) modalState(false);
  };
  picker.onclick = (e) => {
    if (e.target === picker && outside(e, picker)) picker.close();
  };
  seek.onpointerdown = () => {
    scrubbing = true;
    audio();
  };
  seek.oninput = () => {
    stamp = Number(seek.value);
    previous = 0;
    request();
  };
  function endScrub() {
    if (!scrubbing) return;
    scrubbing = false;
    previous = 0;
    audio();
    request();
  }
  seek.onchange =
    seek.onpointerup =
    seek.onpointercancel =
    seek.onlostpointercapture =
      endScrub;
  addEventListener("keydown", (e) => {
    if (
      !active ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      modal ||
      document.querySelector("dialog[open]")
    )
      return;
    if (e.code === "Escape") {
      clean ? hide(false) : leave();
    } else if (e.code === "KeyH") hide(!clean);
    else if (e.code === "KeyM") sound();
    else if (e.code === "KeyF") $("film-crop").click();
    else if (e.code === "Space" && !e.repeat) {
      if (e.target.tagName === "BUTTON" && e.target.matches(":focus-visible"))
        return;
      e.preventDefault();
      toggle();
    } else if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      e.preventDefault();
      stamp = Math.min(
        length,
        Math.max(
          0,
          stamp +
            (e.code === "ArrowRight" ? 1 : -1) * (e.shiftKey ? 1 : 1 / 30),
        ),
      );
      if (running) setPlayback(false);
      request();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (!active) return;
    previous = 0;
    audio();
    if (!document.hidden) request();
  });
  return {
    open,
    render,
    close,
    get lastFile() {
      return panel.last;
    },
  };
}

function outside(e, node) {
  const { left, right, top, bottom } = node.getBoundingClientRect();
  return (
    e.clientX < left ||
    e.clientX > right ||
    e.clientY < top ||
    e.clientY > bottom
  );
}
