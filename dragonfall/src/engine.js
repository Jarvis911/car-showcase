import { optics } from "./optics";
import { valleyReflections } from "./weather";
import { photoSession } from "./photo";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { V, group, radial, lerp } from "./forge";
import { dragon } from "./drake";
import { hit, mix } from "./audio";
import { course } from "./course";

import { breathFX } from "./breath";
export async function engine(canvas, keys, update, ending) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0, 0);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.05, 1000);
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.04).texture;
  const studioMap = scene.environment;
  let outside;
  room.dispose();
  pm.dispose();
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = 0.45;
  controls.zoomToCursor = true;
  controls.maxDistance = 110;
  controls.enablePan = true;
  controls.enableDamping = true;
  const sky = new T.HemisphereLight(0xdbe8ff, 0x9e5445, 1.15);
  function light(c, i, p) {
    const l = new T.DirectionalLight(c, i);
    l.position.set(...p);
    scene.add(l);
    return l;
  }
  const sun = light(0xffd9b2, 3, [6, 9, -7]),
    side = light(0x9bd5ff, 3, [-5, 4, 4]),
    rim = light(0xff6930, 4, [4, 2, 6]);
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const shadowSize = innerWidth < 800 ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, {
    left: -6,
    right: 6,
    top: 6,
    bottom: -6,
    near: 1,
    far: 28,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.009;
  sun.shadow.bias = -0.00022;
  const glowMap = radial();
  const embers = group(scene);
  const dust = new T.BufferGeometry().setFromPoints(
    Array.from({ length: 780 }, () =>
      V(
        Math.random() * 40 - 20,
        Math.random() * 18 - 9,
        Math.random() * 33 - 12,
      ),
    ),
  );
  embers.add(
    new T.Points(
      dust,
      new T.PointsMaterial({
        size: 0.113,
        map: glowMap,
        color: 0xff874e,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  );
  scene.add(sky);
  const choices = [];
  let trip,
    d,
    studio = false,
    running = false,
    paused = false,
    t = 0,
    last = 0,
    raf = 0,
    folded = false,
    soaring = false,
    flightMix = 0,
    cycle = 0,
    fire = false,
    detail = false,
    macro = false,
    f = 0,
    b = 0,
    focus = false;
  let gaze = 0;
  // Eyes lead, then the atlas and shoulders follow. A drag belongs to
  // OrbitControls. Let a tap hold the dragon's attention for a moment.
  const attention = { x: 0, y: 0, nod: 0, turn: 0 };
  const pointer = new T.Vector2();
  let until = 0;
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  function attend(e) {
    if (!studio || paused || quiet.matches || !e.isPrimary) return;
    if (e.type === "pointermove" && e.buttons) {
      until = 0;
      return;
    }
    pointer.set(
      (2 * e.clientX) / innerWidth - 1,
      1 - (2 * e.clientY) / innerHeight,
    );
    until = t + (e.pointerType === "touch" ? 2.3 : 3.8);
  }
  canvas.addEventListener("pointermove", attend);
  canvas.addEventListener("pointerdown", attend);
  canvas.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "touch") until = 0;
  });
  function follow(dt) {
    const weight = T.MathUtils.smoothstep(until - t, 0, 0.76);
    const x = weight * pointer.x,
      y = weight * pointer.y;
    const snap = 1 - Math.exp(-dt * 17),
      lag = 1 - Math.exp(-dt * 4.3);
    attention.x = lerp(attention.x, x, snap);
    attention.y = lerp(attention.y, y, snap);
    const amount = macro ? 0.12 : detail ? 0.62 : 1;
    attention.nod = lerp(attention.nod, attention.y * amount, lag);
    attention.turn = lerp(attention.turn, attention.x * amount, lag);
  }
  function eyePosition() {
    return d.head.localToWorld(V(0.536, 0.256, -0.468));
  }
  function homePose() {
    if (macro) {
      const point = eyePosition();
      const offset = V(1, 0.174, -0.443)
        .normalize()
        .multiplyScalar(Math.max(1.075, 0.98 / camera.aspect));
      return [point, point.clone().add(offset)];
    }
    const aspect = camera.aspect,
      dist = detail
        ? Math.max(5.65, 5.5 / aspect)
        : Math.max(19.8, (aspect < 1 ? 26.75 : 31.5) / aspect);
    const target = detail
      ? V(0, 1.21, -4.06)
      : aspect < 1
        ? V(0.23, -0.24, 0.36)
        : V(1.18, 0.155, 1.31);
    return [
      target,
      target
        .clone()
        .addScaledVector(
          (detail
            ? V(1, 0.29, -0.64)
            : aspect < 1
              ? V(1.12, 0.88, -1)
              : V(0.91, 0.217, -1)
          ).normalize(),
          dist,
        ),
    ];
  }
  let photo,
    slow = false,
    timeScale = 1;
  function resize(preserve = false) {
    if (photo) return photo.resize();
    camera.aspect = innerWidth / innerHeight;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        1.75,
        Math.sqrt((studio ? 2100000 : 1590000) / (innerWidth * innerHeight)),
      ),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    camera.updateProjectionMatrix();
    if (studio && preserve !== true) {
      const [target, pos] = homePose();
      controls.target.copy(target);
      camera.position.copy(pos);
      controls.update();
    }
  }
  addEventListener("resize", resize);
  controls.addEventListener("start", () => (focus = false));
  const landscape = optics(renderer, scene, sun);
  function draw(view) {
    if (studio) renderer.render(scene, view);
    else {
      trip.reflect(renderer, scene, view);
      landscape(view);
    }
  }
  function frame(now) {
    if (!running || paused) return;
    const wall = T.MathUtils.clamp((now - last) / 1000, 0, 0.08);
    timeScale = lerp(
      timeScale,
      slow ? 0.25 : studio ? 1 : trip.playbackRate(),
      1 - Math.exp(-wall * 14),
    );
    const dt = wall * timeScale;
    last = now;
    t += dt;
    if (studio) {
      if (focus) {
        const [target, pos] = homePose();
        const ease = 1 - Math.exp(-8 * dt);
        camera.position.lerp(pos, ease);
        controls.target.lerp(target, ease);
        if (camera.position.distanceTo(pos) < 0.01) focus = false;
      }
      controls.update();
      embers.position.y = Math.sin(t * 0.23) * 2;
      embers.rotation.y = t * 0.014;
      f = lerp(f, +folded, 1 - Math.exp(-4 * dt));
      b = lerp(b, +fire, 1 - Math.exp(-8 * dt));
      const track = macro
        ? eyePosition
        : detail
          ? () => d.head.localToWorld(V(0, 0.05, -0.38))
          : null;
      const lastPoint = track?.();
      flightMix = lerp(flightMix, +soaring, 1 - Math.exp(-dt * 3.6));
      const active = flightMix > 0.001;
      const intensity =
        flightMix *
        (0.19 + 0.81 * T.MathUtils.smoothstep(Math.cos(t * 1.14), -0.83, 0.22));
      cycle += dt * (2.74 + 1.59 * intensity);
      const bank = flightMix * 0.29 * Math.sin(0.91 * t);
      d.root.rotation.z = -bank * 0.55;
      const eyeToCamera = camera.position.x - camera.position.z * 0.19;
      gaze = lerp(
        gaze,
        Math.tanh(eyeToCamera * 0.4) * (macro ? 0.25 : detail ? 0.54 : 0.96),
        1 - Math.exp(-dt * 3.5),
      );
      follow(dt);
      d.animate(
        t,
        f,
        b,
        active,
        bank,
        cycle,
        intensity,
        0.089 * Math.sin(1.15 * t) * flightMix,
        true,
        flightMix,
        0,
        gaze,
        0,
        0,
        0,
        attention,
      );
      if (track) {
        const delta = track().sub(lastPoint);
        controls.target.add(delta);
        camera.position.add(delta);
      }
      d.fx(t, b, false);
      mix("viewer", 0, fire, 0, intensity * Math.max(0, -Math.cos(cycle)));
    } else trip.frame(dt, t);
    draw(camera);
    if (!paused && running) raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    controls.enabled = false;
  }
  async function start(v, i) {
    stop();
    if (d) d.root.removeFromParent();
    if (!choices[i]) {
      const dr = dragon(i);
      dr.fx = breathFX(dr, glowMap);
      choices[i] = dr;
    }
    d = choices[i];
    d.ignition.value = 1;
    scene.add(d.root);
    d.root.visible = true;
    d.root.position.set(0, 0, 0);
    d.root.rotation.set(0, 0, 0);
    d.root.scale.setScalar(1);
    studio = v === "viewer";
    renderer.shadowMap.enabled = studio;
    sun.castShadow = studio;
    scene.environment = studioMap;
    sky.color.set(0xdbe8ff);
    side.position.set(-5, 4, 4);
    side.color.set(0x9bd5ff);
    sun.position.set(6, 9, -7);
    d.root.traverse((o) => {
      if (o.isMesh && o.material.isMeshStandardMaterial) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    embers.visible = studio;
    embers.children[0].material.color.set(d.glow);
    rim.color.set(studio ? [0xff6930, 0x96bdff, 0xffb145][i] : 0xff6930);
    sun.color.set(studio && i === 1 ? 0xe4f4ff : 0xffd9b2);
    scene.fog = null;
    scene.background = null;
    scene.environmentIntensity = studio ? 0.127 : 0.66;
    sun.intensity = studio ? 3.4 : 2.45;
    side.intensity = studio ? 4.8 : 0.75;
    rim.intensity = studio ? 1.68 : 0.65;
    sky.intensity = studio ? 0.35 : 1.21;
    soaring = folded = fire = detail = macro = focus = false;
    gaze = flightMix = cycle = until = 0;
    attention.x = attention.y = attention.turn = attention.nod = 0;
    f = b = 0;
    camera.fov = studio ? 40 : 62;
    camera.rotation.order = "YXZ";
    controls.enabled = studio;
    if (trip) trip.hide();
    resize();
    if (!studio) {
      trip ??= await course(scene, camera, keys, update, ending, glowMap, {
        sun,
        sky,
        side,
        rim,
      });
      outside ??= valleyReflections(renderer, trip.sky);
      scene.environment = outside;
      trip.start(v, d);
    }
    t = 0;
    slow = false;
    timeScale = 1;
    last = performance.now();
    running = true;
    paused = false;
    frame(last);
  }
  function inspect(id) {
    if (id === "soar") {
      folded = false;
      return (soaring = !soaring);
    }
    if (id === "wings") {
      soaring = false;
      return (folded = !folded);
    }
    if (id === "breath") {
      if (!fire) hit(155, 32, 0.38, 1);
      return (fire = !fire);
    }
    focus = true;
    if (id === "eye") {
      detail = false;
      return (macro = !macro);
    }
    macro = false;
    if (id === "detail") return (detail = !detail);
    soaring = folded = fire = detail = false;
    return false;
  }
  return {
    start,
    stop,
    inspect,
    slowMotion() {
      return (slow = !slow);
    },
    roll(side) {
      return !paused && !studio && trip.roll(side);
    },
    openPhoto() {
      this.pause(true);
      const target = studio ? controls.target.clone() : trip.subject();
      photo = photoSession(renderer, camera, target, studio, draw);
    },
    savePhoto() {
      return photo.save();
    },
    closePhoto() {
      photo.close();
      photo = null;
      resize(true);
      this.pause(false);
    },
    pause(val) {
      if (val === paused || !running) return;
      paused = val;
      controls.enabled = studio && !val;
      if (!val) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else cancelAnimationFrame(raf);
    },
  };
}
