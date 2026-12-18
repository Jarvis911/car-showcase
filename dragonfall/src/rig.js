import * as T from "three";
import { V, clamp, lerp } from "./forge";
const { sin, cos } = Math;
const ease = (a, b, x) => T.MathUtils.smoothstep(x, a, b);

// Bind the merged scale, skin and keratin meshes to the same palette. All
// joint anchors are specified in the undeformed mesh's local coordinate frame.
function palette(group) {
  const bones = [],
    rest = [];
  function bone(name, p, parent) {
    const b = new T.Bone();
    b.name = name;
    b.position.copy(p);
    if (parent) b.position.sub(rest[parent.userData.index]);
    (parent || group).add(b);
    b.userData.index = bones.length;
    rest.push(p);
    bones.push(b);
    return b;
  }
  function bind(weights) {
    group.updateWorldMatrix(true, true);
    const skeleton = new T.Skeleton(bones);
    for (const item of [...group.children]) {
      if (!item.isMesh) continue;
      const geo = item.geometry,
        points = geo.attributes.position;
      const indices = new Uint16Array(points.count * 4),
        influence = new Float32Array(points.count * 4);
      for (let i = 0; i < points.count; i++) {
        const blend = weights(
          points.getX(i),
          points.getY(i),
          points.getZ(i),
          geo.attributes,
          i,
        );
        for (let j = 0; j < blend.length; j += 2) {
          indices[4 * i + j / 2] = blend[j].userData.index;
          influence[4 * i + j / 2] = blend[j + 1];
        }
      }
      geo.deleteAttribute("panel");
      geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(indices, 4));
      geo.setAttribute(
        "skinWeight",
        new T.Float32BufferAttribute(influence, 4),
      );
      const skin = new T.SkinnedMesh(geo, item.material);
      group.remove(item);
      group.add(skin);
      skin.bind(skeleton, group.matrixWorld);
      skin.frustumCulled = false;
    }
  }
  return { bone, bind };
}
const between = (a, b, t) => [a, 1 - t, b, t];

export function spine(body, head) {
  const { bone, bind } = palette(body);
  const core = bone("Pelvis", V(0, 0, 1.45));
  const chest = bone("Thorax", V(0, 0, 0), core);
  const base = bone("Cervical base", V(0, 0.41, -1.74), chest);
  const atlas = bone("Upper neck", V(0, 1.07, -2.81), base);
  // The pectoral fans pull the upper arm inward. Deform both armor and
  // underlying skin with the same displacement field before bone skinning.
  for (const item of body.children) {
    if (!item.isMesh) continue;
    const g = item.geometry,
      pos = g.attributes.position;
    const delta = new T.Float32BufferAttribute(
      new Float32Array(3 * pos.count),
      3,
    );
    const left = delta.clone(),
      right = delta.clone(),
      throat = delta.clone();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      const load = Math.exp(
        -((z + 0.63 + 0.32 * y) ** 2 * 2.2 + (y + 0.23) ** 2 * 1.92),
      );
      const tendon = Math.exp(-((y - 0.24) ** 2 * 12 + (z + 0.79) ** 2 * 3.9));
      // The scapula slides under the rows of armor. The outside of a
      // turn bears more load. Keep the dorsal midline fixed under the saddle.
      const shoulder =
        Math.exp(-((z + 0.73 - 0.44 * y) ** 2 * 2.8 + (y - 0.44) ** 2 * 4.6)) *
        ease(0.12, 0.77, Math.abs(x));
      const side = x < 0 ? left : right;
      side.setXYZ(i, 0.142 * x * shoulder, 0.123 * shoulder, -0.156 * shoulder);
      const gullet = Math.exp(
        -((z + 2.52) ** 2 * 2.46 + (y - 0.43 - 0.49 * (-z - 2.52)) ** 2 * 3.16),
      );
      throat.setXYZ(i, 0.212 * x * gullet, -0.128 * gullet, 0.051 * gullet);
      delta.setXYZ(
        i,
        x * (0.155 * load + 0.062 * tendon),
        (0.13 * Math.min(y, 0) * load + 0.094 * tendon) * Math.abs(x),
        -0.082 * load * (z + 0.72),
      );
    }
    g.morphAttributes.position = [delta, left, right, throat];
    g.morphTargetsRelative = true;
  }
  bind((x, y, z) => {
    if (z > -0.94) return between(chest, core, ease(0.1, 1.58, z));
    if (z > -2.25) return between(base, chest, ease(-2.18, -1.38, z));
    return between(atlas, base, ease(-3.11, -2.43, z));
  });
  atlas.add(head);
  head.position.sub(V(0, 1.07, -2.81));
  const pecs = body.children.filter((o) => o.isSkinnedMesh);
  return { chest, base, atlas, pecs };
}
export function limb(g, back) {
  const { bone, bind } = palette(g);
  const a = back ? -1 : 1;
  const shoulder = bone(back ? "Hip" : "Shoulder", V());
  const knee = bone(back ? "Knee" : "Elbow", V(0.37, -0.9, 0.46 * a), shoulder);
  const ankle = bone(back ? "Hock" : "Carpus", V(0.42, -1.64, -0.16 * a), knee);
  const toes = bone("Talons", V(0.42, -1.8, -0.3 * a), ankle);
  bind((x, y, z) => {
    if (y > -1.26) return between(knee, shoulder, ease(-1.12, -0.69, y));
    if (y > -1.73) return between(ankle, knee, ease(-1.73, -1.48, y));
    return between(ankle, toes, ease(-0.09, 0.25, -z - 0.3 * a));
  });
  return { shoulder, knee, ankle, toes, back, side: g.scale.x };
}

// Precompute a length coordinate along each arched digit. Vertices of the
// sail interpolate between neighboring fingers; their roots stay on the arm.
function ribSamples(path) {
  const points = path.getPoints(16),
    segments = [];
  for (let i = 0; i < 16; i++) {
    const a = points[i],
      v = points[i + 1].clone().sub(a);
    segments.push({ a, v, inv: 1 / v.lengthSq() });
  }
  return segments;
}
export function wingRig(group, curves, side) {
  const { bone, bind } = palette(group);
  const fixed = bone("Scapula", V());
  const arm = bone("Humerus", V(), fixed);
  const elbow = bone("Radius", V(1.69, 0.857, 0.432), arm);
  const wrist = bone("Carpals", curves[0].getPoint(0), elbow);
  const fingers = curves.slice(0, 5).map((path, i) => {
    const base = bone("Metacarpal " + i, path.getPoint(0), wrist);
    const mid = bone("Phalanx " + i, path.getPoint(0.38), base);
    const end = bone("Distal " + i, path.getPoint(0.715), mid);
    return { base, mid, end };
  });
  const ribs = curves.map(ribSamples);
  function digit(i, u) {
    if (i === 5) {
      if (u < 0.3) return between(wrist, elbow, ease(0.018, 0.245, u));
      if (u < 0.53) return between(elbow, arm, ease(0.32, 0.52, u));
      return between(arm, fixed, ease(0.53, 0.88, u));
    }
    const { base, mid, end } = fingers[i];
    if (u < 0.18) return between(wrist, base, ease(0, 0.15, u));
    return u < 0.55
      ? between(base, mid, ease(0.28, 0.5, u))
      : between(mid, end, ease(0.61, 0.83, u));
  }
  bind((x, y, z, { panel, uv }, k) => {
    if (panel) {
      const i = panel.getX(k),
        u = uv.getX(k),
        w = uv.getY(k);
      const a = digit(i, i === 5 ? (17 + u * 32) / 49 : u);
      const b = i === 5 ? between(arm, fixed, 0.5) : digit(i + 1, u);
      return [
        a[0],
        a[1] * (1 - w),
        a[2],
        a[3] * (1 - w),
        b[0],
        b[1] * w,
        b[2],
        b[3] * w,
      ];
    }
    if (x < 0.38 && z < 1) return between(fixed, arm, ease(-0.28, 0.38, x));
    if (x < 3.39 && z < 0.95 && z < 0.49 + (3.37 - x) * 1.2 - 1.57) {
      return x < 2.42
        ? between(arm, elbow, ease(1.39, 1.97, x))
        : between(elbow, wrist, ease(3.0, 3.5, x));
    }
    let nearest = 0,
      along = 0,
      best = Infinity;
    for (let i = 0; i < 6; i++) {
      let dist = Infinity,
        fraction = 0;
      for (let j = 0; j < 16; j++) {
        const { a, v, inv } = ribs[i][j],
          dx = x - a.x,
          dy = y - a.y,
          dz = z - a.z;
        const u = clamp((dx * v.x + dy * v.y + dz * v.z) * inv, 0, 1);
        const r =
          (dx - u * v.x) ** 2 + (dy - u * v.y) ** 2 + (dz - u * v.z) ** 2;
        if (r < dist) {
          dist = r;
          fraction = (j + u) / 16;
        }
      }
      if (dist < best) {
        best = dist;
        nearest = i;
        along = fraction;
      }
    }
    return digit(nearest, along);
  });
  const tip = new T.Object3D();
  fingers[0].end.add(tip);
  tip.position.copy(curves[0].getPoint(1)).sub(curves[0].getPoint(0.715));
  return { side, arm, elbow, wrist, fingers, tip };
}

// A powerful short downstroke and a longer recovery. The wrist trails the
// shoulder, flexion reduces projected area only on recovery, and the
// inner wing shortens in a turn. Fold sweeps the fingers along the flanks.
function stroke(w, t, p, power, bank, fold, flight, ventilation, flex) {
  const side = w.side;
  const tucked = fold,
    open = 1 - fold;
  // Load the leading edge first. Flex the elbow and sweep the distal
  // fingers together on the recovery stroke to reduce their frontal area.
  const a = p - 0.34 * sin(p) + 0.043 * side * bank;
  const drive = sin(a),
    recovery = ease(-0.45, 0.93, cos(a - 0.36)) * power;
  const inside = side * bank,
    trim = 0.046 * sin(2.67 * t + side) * open;
  const wave = flight ? power : 0;
  const rest = lerp(0.19 + 0.059 * ventilation, 0.082, flight);
  const settle = (1 - wave) * flight * open;
  const stroke =
    rest +
    drive * 0.56 * wave +
    0.068 * inside +
    trim +
    settle * (0.041 + 0.023 * sin(t * 1.84 + side * 0.3));
  const humerus = lerp(stroke, 0.165, tucked);
  w.arm.rotation.set(
    0.065 * wave * cos(a) - 0.092 * inside,
    -0.89 * tucked + 0.085 * wave * cos(a),
    humerus,
    "YXZ",
  );
  w.elbow.rotation.set(
    0.06 * tucked + 0.08 * recovery,
    -0.33 * recovery + 1.18 * tucked,
    -0.172 * recovery - 0.048 * tucked,
    "YXZ",
  );
  w.wrist.rotation.set(
    (-0.135 * cos(a - 0.41) * wave + 0.09 * inside) * open - 0.065 * tucked,
    -0.258 * recovery * open - 0.34 * tucked - 0.035 * inside,
    open * (-0.201 * cos(a - 0.15) * wave - 0.046 * inside) +
      0.037 * tucked +
      flex * 0.094 * open -
      settle * 0.056,
    "YXZ",
  );
  const fan = [-1.01, -0.644, -0.277, 0.047, 0.386];
  w.fingers.forEach(({ base, mid, end }, i) => {
    const span = 1 - i * 0.19;
    const lag = a - 0.35 - 0.09 * i;
    const sweep = (0.24 + 0.093 * inside) * recovery * open;
    base.rotation.y =
      fan[i] * (tucked + 0.085 * recovery * open) -
      sweep * span +
      0.065 * open * inside * (i - 2);
    base.rotation.z = span * (-0.12 * wave * cos(lag) - 0.1 * recovery) * open;
    base.rotation.x = -(1 - span) * 0.166 * cos(lag) * wave * open;
    mid.rotation.z =
      span * open * (-0.19 * cos(lag - 0.18) * wave - 0.051 * recovery + trim) +
      0.12 * tucked +
      span * open * flex * 0.112;
    mid.rotation.y = -0.12 * tucked - 0.075 * recovery * span * open;
    mid.rotation.x = (1 - span) * open * 0.16 * wave * cos(lag - 0.2);
    end.rotation.z =
      span *
        open *
        (-0.195 * cos(lag - 0.55) * wave + 0.039 * sin(4.4 * t + i)) +
      0.098 * tucked +
      span * open * flex * 0.141;
    end.rotation.x = (1 - span) * open * 0.157 * cos(lag - 0.58) * wave;
    end.rotation.y = -0.044 * tucked + 0.036 * open * sin(3.1 * t + i * 0.52);
  });
}
// Damped, independent loads at the wrists. Integrate the springs in small
// steps so a frame drop cannot fling a wing through the body.
function loadSpring(state, input, dt, reset) {
  if (reset) {
    state.value = input;
    state.rate = 0;
  }
  const n = Math.max(1, Math.ceil(dt * 120)),
    step = dt / n;
  for (let j = 0; j < n; j++) {
    state.rate += step * (156 * (input - state.value) - 17 * state.rate);
    state.value += step * state.rate;
  }
  return state.value;
}
export function animateRig({
  body,
  head,
  jaw,
  legs,
  tail,
  wings,
  ride,
  expression,
  energy,
  type,
  neck,
  sail,
}) {
  const history = Array.from({ length: 10 }, () => ({ yaw: 0, pitch: 0 }));
  const pressures = wings.map(() => ({ value: 0, rate: 0 }));
  let previous = -1,
    priorFlight = false;
  return (
    t,
    f,
    breath,
    flight,
    bank = 0,
    phase = 4.42 * t,
    power = 1,
    pitch = 0,
    preview = false,
    blend = flight ? 1 : 0,
    damp = 0,
    gaze = 0,
    gust = 0,
    heading = 0,
    jolt = 0,
    attention,
  ) => {
    const reset = previous < 0 || t < previous || flight !== priorFlight;
    const dt = clamp(t - previous, 0, 0.1);
    previous = t;
    priorFlight = flight;
    const air = flight ? power : 0;
    const lead = heading * (1 - 0.85 * breath);
    const glide = blend * (1 - air);
    const beat = sin(phase) * air;
    const inhale = sin(t * 1.51 + 0.19 * sin(t * 0.74)) + 0.13 * sin(t * 2.94);
    const fixate = Math.tanh(
      3.7 * sin(0.864 * t + type + 0.33 * sin(1.82 * t)),
    );
    const nod = (attention?.nod ?? 0) * (1 - breath);
    const glance =
      (attention?.turn ?? 0) * 0.15 +
      (0.073 * fixate + 0.029 * sin(t * 1.99)) * (1 - 0.74 * blend) +
      gaze * 0.073;
    const flinch = Math.abs(jolt);
    const brace = breath * 0.82 + 0.39 * flinch;
    const steer = bank * (1 - 0.72 * breath);
    ride(t, bank, flight && !preview, phase, air, pitch, flinch);

    sail.damp.value = damp;
    const tension = air * ease(-0.33, 0.88, -cos(phase + 0.37));
    energy(t, breath, flight, bank);
    sail.time.value = t;
    const lift = blend * (0.25 - 0.78 * air * cos(phase - 0.19));
    const loadScale = [1, 0.86, 1.1][type];
    for (let j = 0; j < wings.length; j++) {
      const w = wings[j];
      const shear =
        0.53 * flinch +
        0.31 * w.side * jolt +
        gust *
          (0.067 * sin(t * 6.5 + w.side * 0.93) +
            0.045 * sin(t * 10.1 + w.side * 2.01));
      const load = loadSpring(
        pressures[j],
        lift * loadScale * (1 - 0.27 * w.side * bank) + shear,
        dt,
        reset,
      );
      sail.load.value.setComponent(j, load + 0.41 * f);
      const recoil = (0.086 * flinch + 0.052 * w.side * jolt) * (1 - f);
      stroke(w, t, phase, air, bank, f + recoil, blend, inhale, load);
    }
    for (const mesh of neck.pecs) {
      const m = mesh.morphTargetInfluences;
      m[0] = 0.09 + 0.07 * inhale + 0.76 * tension + 0.06 * brace;
      for (let j = 0; j < 2; j++)
        m[j + 1] = clamp(
          0.21 +
            0.12 * inhale +
            0.61 * pressures[j].value +
            0.23 * tension +
            0.32 * f,
          0,
          1,
        );
      m[3] = clamp(
        0.16 + 0.15 * inhale + breath * (0.67 + 0.12 * sin(10 * t)),
        0,
        1,
      );
    }
    body.position.y =
      -0.246 * beat + 0.064 * inhale + 0.115 * tension - 0.145 * flinch;
    body.rotation.y =
      0.046 * jolt - 0.062 * lead + 0.014 * air * sin(phase - 0.9);
    body.rotation.x =
      -0.037 * air * cos(phase) + 0.024 * inhale - 0.041 * brace;
    body.rotation.z =
      0.026 * sin(phase - 0.47) * air + 0.019 * sin(t * 0.96) * (1 - blend);
    neck.base.scale.set(
      1 + 0.041 * inhale + 0.1 * breath,
      1 + 0.048 * inhale + 0.12 * breath,
      1,
    );
    const breathScale = inhale * 0.026 + brace * 0.032;
    neck.chest.scale.set(1 + breathScale, 1 + breathScale * 0.87, 1);
    neck.base.rotation.set(
      nod * 0.043 +
        0.037 * inhale -
        0.067 * brace +
        0.038 * beat -
        0.017 * tension,
      -steer * 0.098 + glance * 0.48 - 0.28 * lead,
      bank * 0.059,
    );
    neck.atlas.rotation.set(
      nod * 0.079 +
        lerp(0.012, -0.145, blend) -
        pitch * 0.14 +
        0.027 * sin(1.81 * t - 0.58),
      -0.071 * steer + glance * 0.47 - 0.23 * lead,
      0.07 * bank,
    );
    head.rotation.set(
      nod * 0.15 +
        lerp(-0.094, -0.14, blend) -
        pitch * 0.32 -
        0.045 * inhale +
        0.018 * beat +
        0.08 * brace,
      -0.055 * steer + glance * (1 - breath) - 0.19 * lead,
      0.34 * bank + 0.045 * sin(1.62 * t) * (1 - breath),
      "YXZ",
    );
    jaw.rotation.x =
      -0.034 -
      0.42 * breath -
      0.017 * inhale -
      0.012 * (1 + sin(t * 2.281)) -
      0.032 * tension -
      0.059 * Math.exp(-(((t % 8.32) - 5.83) ** 2) / 0.26);
    expression(t, breath, steer, inhale, gaze, flinch, attention);
    for (const { shoulder, knee, ankle, toes, back, side } of legs) {
      const swing =
        0.037 * sin(phase - 0.42 + side * 0.18) * air + 0.018 * inhale;
      const tuck = blend;
      shoulder.rotation.set(
        (back ? -0.51 : -0.17) -
          tuck * (back ? 0.61 : 0.64) +
          swing +
          0.084 * side * bank +
          0.04 * air * sin(phase - 0.94),
        side * 0.02 * sin(t),
        0.052 + 0.034 * inhale,
      );
      knee.rotation.x =
        (back ? -0.35 : 0.11) * tuck -
        swing * 0.76 +
        0.034 * sin(1.7 * t + side);
      ankle.rotation.x =
        -0.47 * tuck -
        0.082 +
        0.053 * sin(phase - 1.23) * air +
        0.071 * side * bank;
      toes.rotation.x = lerp(0.06, 0.43, blend) + 0.052 * sin(t * 2.23 + side);
    }
    // A damped travelling wave through the tail, strongest near the fin.
    let yaw = bank - 0.71 * lead,
      angle = pitch;
    for (let i = 0; i < tail.length; i++) {
      const h = history[i],
        follow = reset ? 1 : 1 - Math.exp(-dt * (17 - 0.68 * i));
      h.yaw += follow * (yaw - h.yaw);
      h.pitch += follow * (angle - h.pitch);
      yaw = h.yaw;
      angle = h.pitch;
      const u = i / (tail.length - 1);
      tail[i].rotation.set(
        (i === 0 ? 0.188 : -0.031) +
          (0.035 + 0.034 * u) * cos(t * 1.74 - 0.48 * i) +
          0.055 * air * sin(phase - 0.63 * i) -
          0.092 * angle,
        (0.047 + 0.071 * u) * (1 - 0.43 * glide) * sin(1.67 * t - 0.52 * i) -
          yaw * 0.088 +
          0.098 * (bank - yaw),
        -0.052 * yaw - 0.026 * sin(t * 2.42 - i * 0.64),
        "YXZ",
      );
    }
  };
}
