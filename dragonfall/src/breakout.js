import * as T from "three";
import { V, group, mesh } from "./forge";
import { ease } from "./route";

// Named assemblies from rs.glb. Pivot each one in chassis space, including
// the spinning wheel hubs, without changing the rest pose or its materials.
export function bodywork(vehicle) {
  const nodes = new Map();
  vehicle.traverse((o) => {
    if (o.isMesh) nodes.set(+o.name.slice(1), o);
  });
  const pieces = [];
  const axis = V(),
    free = new T.Quaternion(),
    spin = new T.Quaternion(),
    local = new T.Quaternion();
  const path = V(),
    goal = V(),
    radial = V();
  const bounds = new T.Box3();
  function panel(name, ids, release, x, y, z) {
    const items = ids.map((id) =>
      typeof id === "number" ? nodes.get(id) : id,
    );
    bounds.makeEmpty();
    items.forEach((o) => bounds.expandByObject(o, true));
    const start = bounds.getCenter(V());
    const g = group(vehicle, ...start.toArray());
    g.name = name;
    items.forEach((o) => g.attach(o));
    g.traverse((o) => {
      if (o.isMesh) o.userData.fracture = 1 + release * 0.015;
    });
    pieces.push({
      g,
      start,
      release,
      end: V(x, y, z),
      angle: pieces.length * 2.4,
    });
  }
  panel("Carbon aerofoil", [0, 1, 2, 3], -15, -1.2, 3.3, 0.6);
  panel("Bonnet", [7, 10], -12, 1.5, 2.8, -2.4);
  panel("Roof", [4, 5], -10, 0.3, 4.7, -0.9);
  panel("Rear valance", [24, 25, 26, 28, 29], -6, -2, -2.3, 2.3);
  panel("Splitter", [32, 33, 35, 36], -4, 2, -2.3, -1.5);
  panel("Rear lamps", [37, 205, 206, 208, 209, 210], -5, 1.2, 1.6, 2.7);
  for (const side of [-1, 1]) {
    const left = side < 0;
    panel(
      "Door",
      left ? [41, 42, 179, 180, 175, 189] : [45, 46, 181, 182, 177, 200],
      left ? -14 : -12,
      side * 4.3,
      1.8,
      1.3,
    );
    panel("Fender", left ? [39, 11] : [73, 14], -8, side * 3.3, 0.7, -1.9);
    for (const rear of [false, true]) {
      const hub = nodes.get(left ? (rear ? 270 : 75) : rear ? 284 : 277).parent;
      panel(
        "Hub",
        [hub],
        rear ? -3 : -5,
        side * (rear ? 4.1 : 3.4),
        rear ? -0.7 : -1.9,
        rear ? 2.1 : -1.5,
      );
    }
  }
  // Rest coordinates keep cracks bonded to the metal once panels separate.
  vehicle.updateMatrixWorld(true);
  for (const o of nodes.values()) {
    const pos = o.geometry.attributes.position;
    const coords = new T.Float32BufferAttribute(
      new Float32Array(pos.count * 4),
      4,
    );
    for (let i = 0; i < pos.count; i++) {
      axis.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      coords.setXYZW(i, axis.x, axis.y, axis.z, o.userData.fracture || 0);
    }
    o.geometry.setAttribute("chassisPoint", coords);
  }
  function reset() {
    for (const p of pieces) {
      p.g.position.copy(p.start);
      p.g.quaternion.identity();
      p.g.scale.setScalar(1);
    }
  }
  return {
    reset,
    update(distance, drake) {
      if (distance <= -15 || distance >= 40) return;
      local.copy(vehicle.quaternion).invert();
      for (const { g, start, end, release, angle } of pieces) {
        const u = ease(release, 14 + release * 0.24, distance);
        if (!u) continue;
        const seal = ease(9, 39, distance);
        radial.copy(start).applyQuaternion(vehicle.quaternion);
        path
          .copy(radial)
          .multiplyScalar(1 + u * 0.63)
          .lerp(end, u);
        path.x += Math.sin(u * Math.PI) * Math.sign(end.x) * 1.1;
        path.y += Math.sin(u * Math.PI) * Math.cos(angle) * 0.81;
        path.z += Math.sin(u * Math.PI) * 0.62;
        if (seal > 0) {
          drake.tips[end.x < 0 ? 0 : 1]
            .getWorldPosition(goal)
            .sub(drake.root.position);
          if (goal.x * end.x < 0) goal.x *= -1;
          goal.multiplyScalar(0.46 + 0.4 * Math.abs(Math.sin(angle)));
          path.lerp(goal, seal);
        }
        g.position.copy(path).applyQuaternion(local);
        axis.set(Math.sin(angle), Math.cos(angle), 0.56).normalize();
        spin.setFromAxisAngle(axis, (distance - release) * 0.132);
        free.copy(vehicle.quaternion).slerp(spin, u);
        g.quaternion.multiplyQuaternions(local, free);
        g.scale.setScalar(1 - seal * 0.95);
      }
    },
  };
}

// A pressure front spreads in the plane of the first downstroke.
export function shockFront(world, tint) {
  const clock = { value: 0 };
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { clock, tint },
    vertexShader: `varying vec2 q;void main(){q=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 q;uniform float clock;uniform vec3 tint;
    void main(){
      float a=atan(q.y,q.x);
      float noise=.52*sin(a*13.+clock*4.)+.33*sin(a*37.-clock*5.)+.18*cos(a*71.);
      float r=length(q)+.044*noise;
      float crest=.81-r;
      float ring=exp(-abs(crest)*31.)+.28*exp(-abs(crest-.09)*13.);
      float arc=pow(abs(cos(a)),1.35)*(.64+.37*noise);
      vec3 c=mix(tint,vec3(1.,.79,.48),.36);
      gl_FragColor=vec4(c*1.52,ring*arc*(1.-clock)*smoothstep(.0,.13,clock));
      #include <colorspace_fragment>
    }`,
  });
  mat.forceSinglePass = true;
  const o = mesh(world, new T.PlaneGeometry(2, 2), mat);
  o.visible = false;
  return (d, root) => {
    const u = (clock.value = ease(8, 47, d));
    o.visible = u > 0 && u < 1;
    if (!o.visible) return;
    o.position.copy(root.position);
    o.position.z += u * 6;
    o.scale.set(2 + 22 * u, 1 + 13 * u, 1);
    o.rotation.x = -0.31;
  };
}
