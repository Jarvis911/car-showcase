import { controller, rig as makeStand, panel } from "./dyno.js";
import { lens } from "./lens.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { photography } from "./photo.js";
import { wiring } from "./wiring.js";
import { cycle } from "./cycle.js";
import { boltStudy, teardown } from "./teardown.js";

const models = {
  porsche: ["911 GT3 RS", "4.0 L flat-six"],
  supra: ["Supra Mk IV", "2JZ-GTE · 3.0 L I6"],
  p1: ["McLaren P1", "M838TQ · 3.8 L V8"],
  laferrari: ["LaFerrari", "F140 FE · 6.3 L V12"],
  centenario: ["Centenario", "L539 · 6.5 L V12"],
};
const tabs = {
  workshop: "Assembly",
  dyno: "Dyno",
  bolts: "Fasteners",
  wiring: "Wiring",
  cycle: "Four-stroke",
};
export const isWorkshop = (key) => Object.hasOwn(tabs, key);
const vec = (...p) => new T.Vector3(...p);
const pad = (n) => String(n).padStart(3, "0");
const within = (value, min, max) => Math.min(max, Math.max(min, value));
const modeButton = (key, label) =>
  `<button data-tab="${key}">${label}</button>`;
export function openWorkshop(id, source, start = "workshop", solver) {
  if (document.getElementById("workshop")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "workshop";
  dialog.setAttribute("aria-label", "Engine workshop");
  dialog.innerHTML = `<div class="benchTop">
  <div class="benchName"><b>${models[id][0]}</b><span>${models[id][1]}</span></div>
  <nav aria-label="Workshop views">${Object.entries(tabs)
    .map(([key, label]) => modeButton(key, label))
    .join("")}</nav>
  <button id="benchClose" aria-label="Close workshop">×</button></div>
 <div class="benchScene"><canvas id="benchCanvas" aria-label="Interactive engine. Drag to orbit, pinch or scroll to zoom."></canvas>
   <div class="photoBar">
   <button id="benchLight" title="Change lighting" aria-label="Change lighting"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.3 2.3M18 18l2 2M4 20l2-2M18 6l2-2"/></svg><span>Studio</span></button>
   <button id="benchFocal" title="Change focal length · 55, 85, 35 mm">55 mm</button>
   <button id="benchLens" title="Shallow focus · Tap the subject to focus" aria-label="Shallow focus" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9.4"/><path d="M14 3l-5 8m11-4H12M21 15l-5-8m-6 14 5-8M4 17h8M3 9l5 8"/></svg></button>
   <button id="benchClean" title="Hide controls (H) · Tap to restore" aria-label="Hide controls"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg></button>
   <button id="benchPhoto" title="Save clean PNG" aria-label="Save clean PNG"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 6h4l2-3h6l2 3h4v14H3Z"/><circle cx="12" cy="13" r="4"/></svg></button>
   </div>
   <span id="benchFocus" hidden>Tap a part to focus</span>
   <div class="benchTools"><button id="benchFit">Fit view</button><button id="benchChamber" hidden>Chamber</button><button id="benchHead" hidden>Head detail</button><button id="benchPins" hidden>Pin detail</button></div><span id="benchHint"></span>
 </div>
 <div class="benchPanel">
 ${panel}
 <section id="mechanical">
  <div class="benchHeading"><label for="benchPart">Component</label><span id="partCount"></span></div>
  <select id="benchPart"></select>
  <div class="benchRow"><button id="benchSolo">Isolate</button><button id="benchRemove">Remove</button><button id="benchReset">Refit all</button></div>
  <div class="benchHeading"><label for="benchSpread">Separation</label><output id="benchPercent"></output></div>
  <input id="benchSpread" type="range" min="0" max="100" value="0">
 </section>
 <section id="hardware">
  <div class="benchHeading"><label for="benchBolt">Fastener</label><span id="boltCount"></span></div>
  <select id="benchBolt"></select>
  <div class="benchRow"><button id="benchUndo">Extract</button><button id="benchMacro">On engine</button><button id="benchFitAll">Refit all</button></div>
  <div class="benchHeading"><label for="benchLift">Extraction</label><output id="boltPercent"></output></div>
  <input id="benchLift" type="range" min="0" max="100" value="0">
 </section>
 <section id="chamber">
  <div class="benchHeading"><label for="benchAngle">Crank angle</label><output id="benchDegrees"></output></div>
  <input id="benchAngle" type="range" min="0" max="720" value="23">
  <div class="benchRow phases">${["Power", "Exhaust", "Intake", "Compress"].map((name, i) => `<button data-phase="${i}">${name}</button>`).join("")}</div>
  <div class="benchRow"><button id="benchPlay">Play</button><button id="benchFlow">Flow on</button><button id="benchBurn">Ignition</button></div>
 </section>
 <div class="benchFacts"><strong id="benchSubject"></strong><p id="benchDescription"></p></div>
 <small>Illustrative mechanical model</small>
 </div>`;
  document.body.append(dialog);
  const $ = (key) => dialog.querySelector("#" + key);
  const canvas = $("benchCanvas");
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(
      (2 * Math.atan(12 / 55) * 180) / Math.PI,
      1,
      0.05,
      25000,
    );
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = T.NeutralToneMapping;
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.zoomSpeed = 1.04;
  controls.rotateSpeed = 0.85;
  let dirty = true,
    frame,
    mode,
    active,
    macro = true,
    driven = false,
    angle = 23,
    run = false,
    pins = false;
  const assembly = teardown(source),
    study = boltStudy(),
    scope = cycle(id),
    loom = teardown(wiring(id).root, false);
  const engine = assembly.root,
    bolt = study.root;
  const roots = [engine, bolt, scope.root, loom.root];
  for (const root of roots) scene.add(root);
  // Lights are measured in the same physical scale as the section.
  const shadows = new T.DirectionalLight(0xfffaf7, 1.28);
  shadows.castShadow = true;
  shadows.shadow.mapSize.set(2048, 2048);
  shadows.shadow.normalBias = 0.1;
  shadows.shadow.bias = -0.00024;
  scene.add(shadows, shadows.target);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  for (const root of roots)
    root.traverse((o) => {
      if (o.isMesh && !o.material.transparent)
        o.castShadow = o.receiveShadow = true;
    });
  const photo = photography(renderer, scene, engine, shadows, () => {
    dirty = true;
  });
  let rig = 0,
    clean = false,
    preserve = false,
    lastMode,
    headView = false,
    chamberView = false;
  const aperture = lens(renderer);
  let focus = false;
  let focal = 55;
  $("benchFocal").onclick = () => {
    const next = focal === 55 ? 85 : focal === 85 ? 35 : 55;
    // Dolly by the focal length ratio so the subject holds its scale.
    camera.position
      .sub(controls.target)
      .multiplyScalar(next / focal)
      .add(controls.target);
    focal = next;
    camera.fov = (2 * Math.atan(12 / focal) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    controls.update();
    $("benchFocal").textContent = focal + " mm";
    dirty = true;
  };
  $("benchLens").onclick = () => {
    focus = !focus;
    aperture.aim();
    $("benchFocus").textContent = "Tap a part to focus";
    pressed("benchLens", focus);
    $("benchFocus").hidden = !focus;
    dirty = true;
  };
  photo.setup(rig);
  $("benchLight").onclick = () => {
    rig = (rig + 1) % 3;
    photo.setup(rig);
    $("benchLight").querySelector("span").textContent = [
      "Studio",
      "Low key",
      "Warm",
    ][rig];
  };
  function toggleChrome() {
    clean = !clean;
    preserve = true;
    dialog.classList.toggle("clean", clean);
    if (clean) {
      canvas.tabIndex = -1;
      canvas.focus({ preventScroll: true });
    } else $("benchClean").focus({ preventScroll: true });
    resize();
  }
  $("benchClean").onclick = toggleChrome;
  $("benchPhoto").onclick = () => {
    const size = renderer.getSize(vec()),
      aspect = size.x / size.y;
    const px = renderer.getPixelRatio(),
      height = Math.round(2560 / Math.max(1, aspect));
    try {
      renderer.setPixelRatio(1);
      renderer.setSize(
        aspect > 1 ? 2560 : Math.round(height * aspect),
        height,
        false,
      );
      draw();
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = id + "-" + mode + ".png";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      });
    } finally {
      renderer.setPixelRatio(px);
      renderer.setSize(size.x, size.y, false);
      dirty = true;
    }
  };
  const selected = () => active.parts[+$("benchPart").value];
  const current = () => assembly.bolts[+$("benchBolt").value];
  const pressed = (key, on) => $(key).setAttribute("aria-pressed", String(on));
  const describe = (subject, text) => {
    $("benchSubject").textContent = subject;
    $("benchDescription").textContent = text;
  };
  let dynoRig;
  const stand = controller(
    id,
    $,
    () => {
      dirty = true;
      photo.floor.mark();
      renderer.shadowMap.needsUpdate = true;
    },
    describe,
  );
  function fit(keepAngle = false) {
    if (!mode) return;
    aperture.aim();
    $("benchFocus").textContent = "Tap a part to focus";
    const a = camera.aspect;
    let center, span, direction, scale;
    if (mode === "bolts" && macro) {
      center = vec(0, -0.89, 0);
      span = 9.3 * Math.max(1, 0.68 / a);
      direction = vec(0.45, 0.62, 1);
      scale = 9;
      if (headView) {
        center = vec(0, 2.4, 0);
        direction = vec(0.5, 3, 0.866);
        span = 3.18 * Math.max(1, 1 / a);
      }
    } else if (mode === "cycle") {
      center = vec(0, 135, 0);
      span = 458 * Math.max(1, 0.64 / a);
      direction = vec(0.17, 0.074, 1);
      scale = 490;
      if (chamberView) {
        center = vec(0, scope.spec.deck - 22, 0);
        direction = vec(0.09, 0.055, 1);
        span = 155 * Math.max(1, 1.2 / a);
        scale = 292;
      }
    } else if (mode === "bolts") {
      const picked = current();
      picked.parent.updateWorldMatrix(true, false);
      const { p, axis, r } = picked.seat;
      const normal = vec(...axis).transformDirection(picked.parent.matrixWorld);
      center = picked.parent
        .localToWorld(vec(...p))
        .addScaledVector(normal, r * 3);
      direction = normal
        .clone()
        .multiplyScalar(0.77)
        .add(vec(0.62, 0.23, 0.68).cross(normal).normalize());
      span = r * 20 * Math.max(1, 1 / a);
      scale = 1450;
    } else if (active.solo && mode !== "dyno") {
      const b = new T.Box3();
      active.root.updateMatrixWorld(true);
      active.solo.node.traverseVisible((o) => {
        if (!o.isMesh || o.isInstancedMesh) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
      });
      if (b.isEmpty()) b.setFromObject(active.solo.node);
      center = b.getCenter(vec());
      const size = b.getSize(vec());
      span = Math.max(3, size.length() * 1.19) * Math.max(1, 0.95 / a);
      direction = mode === "wiring" ? vec(-0.86, 0.41, 1) : vec(0.71, 0.73, 1);
      scale = span;
    } else if (mode === "wiring" && pins) {
      center = vec(14 + active.gap * 36, 0, 0);
      span = (31 + active.gap * 21) * Math.max(1, 1.3 / a);
      direction = vec(-0.59, 0.63, 1);
      scale = 85;
    } else if (mode === "wiring") {
      center = vec(26 + active.gap * 13, -37 - active.gap * 20, 0);
      span = (244 + active.gap * 32) * Math.max(1, 0.96 / a);
      direction = vec(0.48, 0.45, 1);
      scale = 400;
    } else {
      const distance = mode === "dyno" ? 0 : active.gap;
      center = vec(
        id === "supra" ? -69 : 0,
        id === "porsche" ? -12 + distance * 16 : 100 + distance * 32,
        0,
      );
      span =
        (id === "porsche"
          ? 1240 + distance * 820
          : (id === "centenario" || id === "laferrari" ? 1110 : 1030) +
            distance * 910) * Math.max(1, (id === "porsche" ? 1.1 : 1.19) / a);
      direction = id === "porsche" ? vec(-0.86, 0.68, -1) : vec(0.94, 0.72, 1);
      scale = 1950;
    }
    if (keepAngle === true)
      direction = camera.position.clone().sub(controls.target);
    controls.target.copy(center);
    camera.position
      .copy(center)
      .addScaledVector(
        direction.normalize(),
        span / (2 * Math.tan((camera.fov * Math.PI) / 360)),
      );
    controls.minDistance = Math.max(0.6, span * 0.018);
    controls.maxDistance = span * 13;
    camera.near = Math.max(0.018, span * 0.00045);
    camera.far = span * 25 + 2500;
    camera.updateProjectionMatrix();
    const lightCenter = mode === "bolts" && !macro ? vec(0, 135, 0) : center;
    shadows.position.copy(lightCenter).addScaledVector(vec(-1, 2, 1.5), scale);
    shadows.target.position.copy(lightCenter);
    Object.assign(shadows.shadow.camera, {
      left: -scale * 0.73,
      right: scale * 0.73,
      top: scale * 0.73,
      bottom: -scale * 0.73,
      near: 0.01,
      far: scale * 5,
    });
    shadows.shadow.camera.updateProjectionMatrix();
    shadows.shadow.normalBias = scale * 0.00066;
    controls.update();
    dirty = true;
    renderer.shadowMap.needsUpdate = true;
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(
      Math.min(2, devicePixelRatio, 2150 / Math.max(w, h)),
    );
    renderer.setSize(w, h, false);
    const changed = camera.aspect !== w / h;
    camera.aspect = w / h;
    if (preserve || (!changed && lastMode === mode)) {
      camera.updateProjectionMatrix();
      dirty = true;
    } else fit();
    preserve = false;
    lastMode = mode;
  }
  function gap(value, refit = true) {
    active.gap = value;
    $("benchSpread").value = Math.round(value * 100);
    $("benchPercent").textContent = Math.round(value * 100) + "%";
    active.arrange(value, active.solo);
    photo.floor.mark();
    dirty = true;
    renderer.shadowMap.needsUpdate = true;
    if (refit && !active.solo) fit(true);
  }
  function choose() {
    const p = selected();
    active.choice = +$("benchPart").value;
    if (active.solo) active.solo = p;
    const num = active.parts.filter((o) => o.removed).length;
    $("partCount").textContent = num
      ? num + " removed"
      : active.parts.length + " parts";
    $("benchSolo").textContent = active.solo ? "Show all" : "Isolate";
    $("benchRemove").textContent = p.removed ? "Refit" : "Remove";
    $("benchRemove").disabled = !!active.solo;
    gap(active.gap, false);
    if (active.solo) fit();
    if (mode === "wiring" && p.label.startsWith("Wire "))
      describe(
        "19-strand conductor",
        "A central copper strand, six inner strands and twelve outer strands twist together inside the jacket. Isolate the wire to inspect the stripped end.",
      );
    else if (mode === "wiring")
      describe(
        "Ignition wiring",
        "Pull the connector apart to see crimp barrels, pin contacts and copper strands. The pin layout is illustrative.",
      );
    else
      describe(
        "Engine teardown",
        assembly.bolts.length +
          " selectable fasteners. Tap a component to select it or a bolt to inspect its thread.",
      );
  }
  function updateBolt() {
    const b = current();
    study.show(b);
    $("benchLift").value = Math.round(b.value * 100);
    $("boltPercent").textContent = Math.round(b.value * 100) + "%";
    $("boltCount").textContent =
      assembly.bolts.filter((o) => o.out).length + " out";
    $("benchMacro").textContent = macro ? "On engine" : "Magnify";
    $("benchUndo").textContent = b.out ? "Refit" : "Extract";
    describe(
      "Socket bolt " + pad(+$("benchBolt").value + 1),
      b.label +
        " · " +
        (b.seat.r * 1.06).toFixed(1) +
        " mm modeled thread diameter. Extract to separate the washer.",
    );
    dirty = true;
    renderer.shadowMap.needsUpdate = true;
  }
  function showBolt() {
    $("benchHead").hidden = !macro;
    bolt.visible = macro;
    assembly.arrange(0, null);
    // Expose the selected mounting point even when its assembly was removed.
    if (!macro) {
      const part = assembly.owner(current().parent);
      if (part) assembly.arrange(0, part);
    }
    engine.visible = !macro;
    updateBolt();
    fit();
  }
  function seek(value) {
    angle = value;
    const state = scope.seek(value);
    $("benchAngle").value = Math.round(value);
    $("benchDegrees").textContent = Math.round(value) + "°";
    dialog
      .querySelectorAll("[data-phase]")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(+b.dataset.phase === Math.floor((value % 720) / 180)),
        ),
      );
    describe(
      state.stroke +
        " · " +
        scope.spec.bore +
        " × " +
        scope.spec.stroke +
        " mm",
      (scope.spec.direct ? "Direct" : "Port") +
        " injection · Blue air, gold fuel, orange exhaust and oil return along the right wall. Single cylinder shown upright.",
    );
    dirty = true;
    renderer.shadowMap.needsUpdate = true;
  }
  function play(on) {
    run = on;
    $("benchPlay").textContent = on ? "Pause" : "Play";
  }
  for (const [i, b] of assembly.bolts.entries())
    $("benchBolt").add(new Option(pad(i + 1) + "   " + b.label, i));
  assembly.choice = Math.max(
    0,
    assembly.parts.findIndex((p) => /^Intake (manifold|plenums)/.test(p.label)),
  );
  assembly.gap = 0;
  loom.choice = loom.parts.findIndex((p) => p.label === "Connector housing");
  loom.gap = 0.57;
  function finishMotion() {
    if (driven) driven.pose(+driven.out);
    driven = false;
  }
  function change(key) {
    if (mode === key) return;
    if (mode === "dyno") stand.leave();
    mode = key;
    photo.floor.mark();
    $("dyno").hidden = mode !== "dyno";
    $("benchChamber").hidden = mode !== "cycle";
    $("benchHead").hidden = mode !== "bolts" || !macro;
    $("benchPins").hidden = mode !== "wiring";
    pins = false;
    play(false);
    finishMotion();
    for (const b of dialog.querySelectorAll("[data-tab]"))
      b.setAttribute("aria-pressed", String(b.dataset.tab === mode));
    $("mechanical").hidden =
      mode === "cycle" || mode === "bolts" || mode === "dyno";
    $("hardware").hidden = mode !== "bolts";
    $("chamber").hidden = mode !== "cycle";
    active = mode === "wiring" ? loom : assembly;
    for (const root of roots) root.visible = false;
    $("benchHint").textContent = "Drag to orbit  ·  Scroll or pinch to zoom";
    if (mode === "dyno") {
      if (!dynoRig) {
        dynoRig = makeStand(source, solver);
        dynoRig.root.traverse((o) => {
          if (o.isMesh && !o.material.transparent)
            o.castShadow = o.receiveShadow = true;
        });
        roots.push(dynoRig.root);
        scene.add(dynoRig.root);
      }
      stand.enter(dynoRig);
    } else if (mode === "bolts") showBolt();
    else if (mode === "cycle") {
      scope.root.visible = true;
      seek(angle);
    } else {
      active.root.visible = true;
      $("benchPart").replaceChildren();
      for (const [i, p] of active.parts.entries())
        $("benchPart").add(new Option(p.label, i));
      $("benchPart").value = active.choice;
      choose();
    }
    resize();
  }
  for (const b of dialog.querySelectorAll("[data-tab]"))
    b.onclick = () => change(b.dataset.tab);
  $("benchPart").onchange = choose;
  $("benchSolo").onclick = () => {
    active.solo = active.solo ? null : selected();
    choose();
    fit();
  };
  $("benchRemove").onclick = () => {
    selected().removed = !selected().removed;
    choose();
  };
  $("benchReset").onclick = () => {
    active.solo = null;
    pins = false;
    for (const p of active.parts) p.removed = false;
    if (active === assembly) resetBolts();
    active.gap = 0;
    choose();
    fit();
  };
  $("benchSpread").oninput = (e) => gap(e.target.valueAsNumber / 100);
  $("benchBolt").onchange = () => {
    finishMotion();
    showBolt();
  };
  $("benchMacro").onclick = () => {
    macro = !macro;
    showBolt();
  };
  $("benchLift").oninput = (e) => {
    driven = false;
    const b = current(),
      f = e.target.valueAsNumber / 100;
    b.pose(f);
    b.out = f > 0;
    updateBolt();
  };
  $("benchUndo").onclick = () => {
    const b = current();
    b.out = !b.out;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      b.pose(+b.out);
      updateBolt();
    } else driven = b;
  };
  function resetBolts() {
    driven = false;
    for (const b of assembly.bolts) {
      if (b.value) b.pose(0);
      b.out = false;
    }
    updateBolt();
  }
  $("benchFitAll").onclick = resetBolts;
  $("benchAngle").oninput = (e) => {
    play(false);
    seek(e.target.valueAsNumber);
  };
  $("benchPlay").onclick = () => play(!run);
  $("benchFlow").onclick = () => {
    scope.flow.visible = !scope.flow.visible;
    scope.gas.visible = scope.flow.visible;
    $("benchFlow").textContent = scope.flow.visible ? "Flow on" : "Flow off";
    dirty = true;
    renderer.shadowMap.needsUpdate = true;
  };
  $("benchBurn").onclick = () => {
    play(false);
    seek(13);
  };
  for (const b of dialog.querySelectorAll("[data-phase]"))
    b.onclick = () => {
      play(false);
      seek(180 * +b.dataset.phase + 73);
    };
  $("benchChamber").onclick = () => {
    chamberView = !chamberView;
    $("benchChamber").textContent = chamberView ? "Full cycle" : "Chamber";
    fit();
  };
  $("benchHead").onclick = () => {
    headView = !headView;
    $("benchHead").textContent = headView ? "Full bolt" : "Head detail";
    fit();
  };
  $("benchFit").onclick = () => {
    chamberView = false;
    $("benchChamber").textContent = "Chamber";
    headView = false;
    $("benchHead").textContent = "Head detail";
    pins = false;
    fit();
  };
  $("benchPins").onclick = () => {
    active.solo = null;
    pins = true;
    gap(1, false);
    choose();
    fit();
  };
  const ray = new T.Raycaster();
  let down;
  canvas.addEventListener(
    "pointerdown",
    (e) => (down = e.isPrimary ? [e.clientX, e.clientY] : null),
  );
  canvas.addEventListener("pointerup", (e) => {
    if (clean) {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) <= 5)
        toggleChrome();
      return;
    }
    if (
      !down ||
      Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 ||
      (!focus && (mode === "cycle" || mode === "bolts" || mode === "dyno"))
    )
      return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
      },
      camera,
    );
    const targets = [];
    for (const root of roots)
      root.traverseVisible((o) => {
        if (o.isMesh && !o.material.transparent) targets.push(o);
      });
    const hit = ray.intersectObjects(targets, false)[0];
    if (focus) {
      aperture.aim(hit?.point);
      dirty = true;
      $("benchFocus").textContent = hit
        ? "Focus locked · Tap to refocus"
        : "Tap a part to focus";
      return;
    }
    if (!hit) return;
    if (hit.object.userData.hardware) {
      const i = assembly.bolts.findIndex(
        (b) => b.parent === hit.object.parent && b.index === hit.instanceId,
      );
      if (i >= 0) {
        $("benchBolt").value = i;
        macro = true;
        change("bolts");
        return;
      }
    }
    const part = active.owner(hit.object);
    if (part) {
      $("benchPart").value = active.parts.indexOf(part);
      choose();
    }
  });
  controls.addEventListener("change", () => (dirty = true));
  function draw() {
    photo.floor.show(
      ((mode === "workshop" && !assembly.solo && assembly.gap === 0) ||
        (mode === "dyno" && !stand.cut)) &&
        camera.position.y > 0,
      mode === "dyno" ? dynoRig.root : engine,
    );
    if (focus) {
      photo.linear(true);
      try {
        aperture.draw(scene, camera, controls.target);
      } finally {
        photo.linear(false);
      }
    } else renderer.render(scene, camera);
  }
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.1, (now - last) * 0.001);
    last = now;
    if (mode === "dyno" && stand.tick(now, camera)) {
      dirty = true;
      renderer.shadowMap.needsUpdate = true;
    }
    if (run) seek((angle + dt * 126) % 720);
    if (driven) {
      const b = current(),
        goal = Number(b.out);
      b.pose(within(b.value + (goal ? dt : -dt) * 0.77, 0, 1));
      updateBolt();
      if (b.value === goal) driven = false;
    }
    if (dirty) {
      draw();
      dirty = false;
    }
    frame = requestAnimationFrame(tick);
  }
  const observer = new ResizeObserver(resize);
  const keyboard = (e) => {
    e.stopPropagation();
    if (mode === "dyno" && stand.live && e.code === "Space") {
      e.preventDefault();
      if (!e.repeat) stand.hold(true);
      return;
    }
    if (e.key === "Escape" && clean) {
      e.preventDefault();
      toggleChrome();
    }
    if (
      e.key.toLowerCase() === "h" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.repeat &&
      (clean || e.target.tagName !== "SELECT")
    )
      toggleChrome();
  };
  const up = (e) => {
    if (e.code === "Space") stand.hold(false);
  };
  document.addEventListener("keyup", up, true);
  document.addEventListener("keydown", keyboard, true);
  dialog.addEventListener(
    "close",
    () => {
      document.removeEventListener("keydown", keyboard, true);
      document.removeEventListener("keyup", up, true);
      stand.dispose();
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      shadows.shadow.dispose();
      for (const root of roots)
        root.traverse((o) => {
          if (o.isInstancedMesh) o.dispose();
          if ((root === scope.root || root === loom.root) && o.isMesh) {
            o.geometry.dispose();
            o.material.map?.dispose();
            o.material.dispose();
          }
        });
      aperture.dispose();
      photo.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      dialog.remove();
      if (location.hash === "#engine/" + start) {
        try {
          history.replaceState(null, "", "#engine");
        } catch {
          location.hash = "engine";
        }
      }
    },
    { once: true },
  );
  $("benchClose").onclick = () => dialog.close();
  dialog
    .querySelector('[data-tab="' + start + '"]')
    ?.setAttribute("autofocus", "");
  dialog.showModal();
  change(start);
  observer.observe(canvas);
  tick(performance.now());
}
