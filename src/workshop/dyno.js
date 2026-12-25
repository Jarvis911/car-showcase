import { bank, soundStage } from "./exhaust.js";
import { motors, dynamics } from "./motors.js";

export const panel = `<section id="dyno" hidden>
<div class="benchHeading"><span id="standStatus" role="status">Ignition off</span><span id="limit"></span></div>
<div id="standReadout"><output id="standRpm">0</output> RPM</div>
<div class="standMeter"><div id="needle"></div></div>
<div class="benchRow"><button id="standStart">Start engine</button><button id="standMute" aria-pressed="false">Mute</button></div>
<div class="benchHeading"><label for="pedal">Throttle</label><output id="openingPct">0%</output></div>
<input id="pedal" type="range" min="0" max="100" value="0" disabled>
<div class="benchRow"><button id="standRev" disabled>Hold to rev</button><button id="standSweep" disabled>Sweep</button></div>
<div class="benchRow switches"><button id="standCut">Cutaway</button><button id="standSlow">Slow motion</button><button id="standShake">Vibration</button></div>
</section>`;

// Copy only moving transforms. The rig uses the same crank, valve and
// chain solvers as inspection, independent of removed parts in Assembly.
export function rig(source, solver) {
  const root = source.clone(true);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.setScalar(1);
  const motion = [],
    links = [],
    sparks = [],
    timing = [];
  function pair(a, b) {
    if (b !== root) {
      if (b.isGroup || (b.isMesh && b.children.some((c) => c.isSprite)))
        motion.push([a, b]);
      if (b.isInstancedMesh && !b.userData.hardware) links.push([a, b]);
      if (b.children.some((c) => c.isSprite)) sparks.push([a, b]);
      if (b.children.some((c) => /^Timing (chain|belt)$/.test(c.name)))
        timing.push(b);
      b.visible = b.name !== "Chassis plumbing";
    }
    for (let i = 0; i < b.children.length; i++)
      pair(a.children[i], b.children[i]);
  }
  pair(source, root);
  let cut = false;
  function pose(a, throttle) {
    solver.seek(a, throttle, cut);
    for (const [src, dst] of motion) {
      dst.position.copy(src.position);
      dst.quaternion.copy(src.quaternion);
      dst.scale.copy(src.scale);
    }
    for (const [src, dst] of sparks) dst.visible = cut && src.visible;
    if (cut) {
      for (const [src, dst] of links) {
        dst.instanceMatrix.array.set(src.instanceMatrix.array);
        dst.instanceMatrix.needsUpdate = true;
      }
    }
  }
  function layer(open) {
    cut = open;
    for (const o of root.children)
      o.visible = open
        ? ["Reciprocating assembly", "Rotating assembly"].includes(o.name)
        : o.name !== "Chassis plumbing";
    for (const o of timing) o.visible = cut;
  }
  function rest() {
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
  }
  layer(false);
  pose(0, 0);
  return { root, layer, pose, rest, restore: solver.restore };
}
export function controller(id, $, draw, describe) {
  const p = motors[id];
  let timer,
    view,
    rig,
    starting = false,
    active = false,
    session = 0,
    ctx,
    mix,
    sim,
    now = 0,
    state;
  let silent = false,
    slow = false,
    shake = !matchMedia("(prefers-reduced-motion: reduce)").matches,
    open = false,
    rev = false,
    sweep = null;
  const toggle = (k, v) => $(k).setAttribute("aria-pressed", String(v));
  const status = (t) => ($("standStatus").textContent = t);
  const report = () => {
    $("standStart").textContent =
      active || starting ? "Stop engine" : "Start engine";
    for (const id of ["pedal", "standRev", "standSweep"])
      $(id).disabled = !active;
    $("standMute").textContent = silent ? "Unmute" : "Mute";
    toggle("standMute", silent);
    toggle("standCut", open);
    toggle("standShake", shake);
    toggle("standSlow", slow);
    toggle("standRev", rev);
    toggle("standSweep", sweep !== null);
  };
  const meter = (rpm, pedal) => {
    $("standRpm").textContent = Math.round(rpm).toLocaleString("en-US");
    $("needle").style.transform = "scaleX(" + rpm / p.limit + ")";
    $("openingPct").textContent = Math.round(pedal * 100) + "%";
  };
  $("limit").textContent = p.limit.toLocaleString("en-US") + " limit";
  function stop() {
    ++session;
    clearInterval(timer);
    active = starting = rev = false;
    sweep = null;
    if (mix) mix.stop();
    else if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
    mix = ctx = null;
    $("pedal").value = 0;
    meter(0, 0);
    status("Ignition off");
    report();
    rig?.rest();
    if (rig) rig.pose(state?.spin || 0, 0);
    draw();
  }
  async function start() {
    if (active || starting) {
      stop();
      return;
    }
    starting = true;
    const key = ++session;
    status("Starting…");
    report();
    try {
      const c = (ctx = new AudioContext());
      const [, bytes] = await Promise.all([c.resume(), bank(id)]);
      if (key !== session) return;
      const audio = await c.decodeAudioData(bytes.slice(0));
      if (key !== session) return;
      mix = soundStage(c, id, audio);
    } catch {
      if (key !== session) return;
      status("Audio unavailable");
    }
    now = performance.now();
    sim = dynamics(id);
    state = sim.advance(0, 0);
    active = true;
    starting = false;
    report();
    tick(now);
    // Keep sample interpolation and spool response independent of GPU cadence.
    timer = setInterval(() => advance(performance.now()), 16);
  }
  function advance(time) {
    if (!active || time < now) return;
    const camera = view;
    let dt = Math.max(0, Math.min(0.85, (time - now) * 0.001));
    now = time;
    let input = $("pedal").valueAsNumber / 100;
    if (sweep !== null) {
      const t = (time - sweep) * 0.001;
      input = Math.min(1, Math.max(0, t / 2.6));
      if (t >= 3.4) {
        sweep = null;
        input = 0;
        report();
      }
      $("pedal").value = Math.round(100 * input);
    }
    if (rev) input = 1;
    while (dt > 0) {
      const h = Math.min(dt, 1 / 100);
      state = sim.advance(h, input, slow);
      dt -= h;
    }
    const { rpm, age } = state;
    if (mix) {
      const distance = camera?.position.length() || 2000;
      mix.update(
        state,
        silent ? 0 : 0.68,
        (camera?.position.x || 0) / distance,
        Math.min(1.2, Math.max(0.48, 2000 / distance)),
      );
      const text =
        age < 0
          ? "Cranking"
          : input > 0.98 && rpm > p.limit * 0.96
            ? "At limit"
            : input > 0.01
              ? "Under load"
              : rpm > p.idle * 1.4
                ? "Coasting"
                : "Idle";
      if ($("standStatus").textContent !== text) status(text);
    }
    meter(rpm, input);
  }
  function tick(time, camera) {
    if (!active) return false;
    view = camera;
    advance(time);
    const { vibration: v, spin, throttle } = state;
    rig.pose(spin, throttle);
    if (shake) {
      rig.root.position.set(v.x, v.y, v.z);
      rig.root.rotation.set(v.pitch, 0, v.roll);
    } else rig.rest();
    return true;
  }
  function hold(on) {
    if (!active) return;
    if (on && sweep !== null) {
      sweep = null;
      $("pedal").value = 0;
    }
    rev = on;
    report();
  }
  $("standStart").onclick = start;
  $("standMute").onclick = () => {
    silent = !silent;
    report();
  };
  $("standRev").onpointerdown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    hold(true);
  };
  $("standRev").onlostpointercapture = () => hold(false);
  $("standRev").onkeydown = (e) => {
    if (e.key === "Enter") hold(true);
  };
  $("standRev").onkeyup = (e) => {
    if (e.key === "Enter") hold(false);
  };
  $("standRev").onblur = () => hold(false);
  $("standSweep").onclick = () => {
    sweep = sweep === null ? performance.now() : null;
    rev = false;
    $("pedal").value = 0;
    report();
  };
  $("pedal").oninput = () => {
    sweep = null;
    rev = false;
    report();
    meter(state?.rpm || 0, $("pedal").valueAsNumber / 100);
  };
  $("standSlow").onclick = () => {
    slow = !slow;
    report();
    facts();
  };
  $("standShake").onclick = () => {
    shake = !shake;
    report();
  };
  $("standCut").onclick = () => {
    open = !open;
    rig.layer(open);
    rig.pose(state?.spin || 0, active ? state.throttle : 0);
    report();
    draw();
  };
  const hide = () => {
    if (document.hidden && (active || starting)) stop();
  };
  const blur = () => hold(false);
  document.addEventListener("visibilitychange", hide);
  window.addEventListener("blur", blur);
  window.addEventListener("pagehide", stop);
  function facts() {
    describe(
      p.title,
      p.type +
        " · " +
        (slow ? "Slowed mechanics with real-time sound. " : "") +
        "Hold Space to rev or use Sweep for a full pull. Sound and motion are simulated.",
    );
  }
  report();
  return {
    enter(model) {
      rig = model;
      rig.layer(open);
      rig.root.visible = true;
      facts();
      report();
      bank(id).catch(() => {});
    },
    leave() {
      stop();
      rig?.restore();
    },
    tick,
    hold,
    get live() {
      return active;
    },
    get cut() {
      return open;
    },
    dispose() {
      if (rig) {
        stop();
        rig.restore();
      }
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", blur);
      window.removeEventListener("pagehide", stop);
    },
  };
}
