import * as T from "three";
import { V, group, mesh, surface, batch } from "./forge";
import { east, height, ease } from "./route";
import { thunder } from "./audio";

// Each channel is a ribbon expanded perpendicular to its projected tangent.
// This keeps both the white core and blue corona visible in orbit photos.
function plasma() {
  const material = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { strength: { value: 0 }, progress: { value: 1 } },
    vertexShader: `
      attribute vec3 along;
      attribute float radius;
      varying vec2 st;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        vec3 dir = mat3(modelViewMatrix)*along;
        vec3 side = cross(dir,p.xyz);
        p.xyz += side * inversesqrt(max(.000001,dot(side,side))) * radius * (uv.y*2.-1.);
        st=vec2(clamp((25.-position.y)/55.,0.,1.),uv.y);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform float strength,progress;
      void main(){
        float r=abs(2.*st.y-1.);
        float width=max(.083,fwidth(r)*.63);
        float core=(1.-smoothstep(.024,width,r))*min(1.,.12/width);
        float light=strength*(1.-smoothstep(progress,progress+.05,st.x));
        vec3 color=vec3(.86,.98,1.)*core+vec3(.16,.47,1.)*exp(-5.6*r);
        gl_FragColor=vec4(color,light);
      }`,
  });
  material.forceSinglePass = true;
  return material;
}

// Reuse the same buffers for the animated wing contacts and static forks.
function ribbon(parent, material, steps, radius, taper) {
  const geo = surface(steps, 1, () => [0, 0, 0]);
  geo.deleteAttribute("normal");
  const along = new T.BufferAttribute(new Float32Array((steps + 1) * 6), 3);
  const widths = new T.BufferAttribute(new Float32Array((steps + 1) * 2), 1);
  geo.setAttribute("along", along);
  geo.setAttribute("radius", widths);
  const object = mesh(parent, geo, material);
  object.frustumCulled = false;
  const points = Array.from({ length: steps + 1 }, () => V());
  const tangent = V();
  const pos = geo.attributes.position;
  function sync() {
    for (let i = 0; i <= steps; i++) {
      const p = points[i];
      tangent.subVectors(
        points[Math.min(steps, i + 1)],
        points[Math.max(0, i - 1)],
      );
      for (let j = 2 * i; j <= 2 * i + 1; j++) {
        pos.setXYZ(j, p.x, p.y, p.z);
        along.setXYZ(j, tangent.x, tangent.y, tangent.z);
        widths.setX(j, radius * (1 - (taper * i) / steps));
      }
    }
    pos.needsUpdate = along.needsUpdate = widths.needsUpdate = true;
  }
  return { points, sync };
}

function channel(parent, material, start, end, depth, random) {
  const count = depth === 2 ? 64 : depth === 1 ? 24 : 10;
  const line = ribbon(
    parent,
    material,
    count,
    [0.16, 0.4, 1.03][depth],
    depth === 2 ? 0.32 : 0.94,
  );
  const { points } = line;
  points[0].copy(start);
  points[count].copy(end);
  // Subdivide at multiple scales so small kinks inherit the large bends.
  function split(a, b) {
    if (b - a < 2) return;
    const mid = (a + b) >> 1;
    const spread = 0.32 * points[a].distanceTo(points[b]);
    const p = points[mid].lerpVectors(points[a], points[b], 0.5);
    p.x += (random() - 0.5) * spread;
    p.y += (random() - 0.5) * spread * 0.48;
    p.z += (random() - 0.5) * spread;
    split(a, mid);
    split(mid, b);
  }
  split(0, count);
  line.sync();
  if (depth) {
    for (let i = 6; i < count - 3; i += 10) {
      const p = points[i],
        scale = depth === 2 ? 1 : 0.32;
      const side = random() < 0.5 ? -1 : 1;
      const end = p
        .clone()
        .addScaledVector(
          V(side * (3 + random() * 11), -4 - random() * 15, random() * 11 - 6),
          scale,
        );
      channel(parent, material, p, end, depth - 1, random);
    }
  }
  return points;
}

export function nearStrike(parent, map, at, side, reduced) {
  const root = group(parent);
  root.name = "Forked lightning";
  root.visible = false;
  let seed = at;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bolts = plasma(),
    arcs = plasma();
  const field = group(root);
  const contacts = group(root);
  const tip = V(),
    forks = [V(), V()];
  const arms = [-1, 1].map((sign) => {
    const z = sign === side ? 4 : -5;
    const path = channel(
      field,
      bolts,
      V(0, 27, 0),
      V(sign * 12, 5, z),
      2,
      random,
    );
    const lower = channel(
      field,
      bolts,
      path.at(-1),
      V(sign * 14, -28, z + 2),
      2,
      random,
    );
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color: 0x528dff,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    halo.position.copy(path.at(-1));
    halo.scale.set(19, 43, 1);
    field.add(halo);
    return {
      sign,
      path: path.concat(lower),
      halo,
      arc: ribbon(contacts, arcs, 22, 0.43, 0.41),
    };
  });
  channel(field, bolts, V(side * 7, 64, -6), V(0, 27, 0), 2, random);
  // Batch the many stationary branches into one draw. The two conductors
  // attached to the wing bones are the only geometry rewritten in flight.
  batch(field);
  let anchored = false,
    heard = false;
  function reset() {
    anchored = heard = root.visible = false;
  }
  function frame(d, t, x, y, dragon) {
    const delta = d - at;
    root.visible = delta >= -12 && delta < 47;
    if (!root.visible) return 0;
    if (!anchored) {
      const target = at + 16;
      root.position.set(
        east(target) + x - east(d),
        height(target) + y - height(d),
        -target,
      );
      anchored = true;
    }
    const pulse = ease(-3, 0, delta) * (1 - ease(0, 15, delta));
    const current = ease(4, 12, delta) * (1 - ease(12, 42, delta));
    const strength =
      (0.21 + 1.24 * pulse + 0.83 * current) * (1 - ease(25, 47, delta));
    const gain = reduced ? 0.22 : 1;
    bolts.uniforms.strength.value = strength * gain;
    bolts.uniforms.progress.value = ease(-12, -3, delta);
    contacts.visible = current > 0 && !reduced;
    arcs.uniforms.strength.value = current * 1.45;
    for (const { sign, halo, arc } of arms) {
      halo.material.opacity =
        gain * (0.38 * pulse + 0.27 * current) * (sign === side ? 1 : 0.75);
      forks[sign < 0 ? 0 : 1].addVectors(halo.position, root.position);
      if (!contacts.visible) continue;
      dragon.tips[sign < 0 ? 0 : 1].getWorldPosition(tip).sub(root.position);
      // A rolling dragon can invert the left and right wingtips.
      const rail = arms[tip.x < 0 ? 0 : 1].path;
      let nearest = rail[0];
      for (const p of rail)
        if (tip.distanceToSquared(p) < tip.distanceToSquared(nearest))
          nearest = p;
      const amplitude = Math.min(0.52, tip.distanceTo(nearest) * 0.08);
      for (let i = 0; i < arc.points.length; i++) {
        const u = i / (arc.points.length - 1);
        const p = arc.points[i].lerpVectors(tip, nearest, u);
        const wobble = Math.sin(Math.PI * u) * amplitude;
        p.x += wobble * Math.sin(7.3 * i + 31 * t);
        p.y +=
          wobble *
          (Math.sin(3.3 * i - 40 * t) + 0.73 * Math.cos(1.27 * i + 24 * t));
        p.z += wobble * Math.sin(4.1 * i + 23 * t);
      }
      arc.sync();
    }
    if (!heard && delta >= 2) {
      heard = true;
      thunder(side);
    }
    return gain * (0.58 * pulse + 0.28 * current);
  }
  return { frame, reset, forks, source: forks[side < 0 ? 0 : 1], side, at };
}
