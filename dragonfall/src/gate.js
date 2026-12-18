import * as T from "three";
import {
  V,
  group,
  mesh,
  box,
  surface,
  mat,
  oval,
  batch,
  sweep,
  tau,
} from "./forge";
import { east, height, ease } from "./route";
import { rupture } from "./audio";

export const threshold = 1645;
export function mountainGate(parent, rock, glow, reduced) {
  const root = group(parent, east(threshold), height(threshold), -threshold);
  root.name = "Gate of the sun";
  // Align the eaves with the approach, leaving clearance for the full
  // span at both steering limits. Everything inside the ring can break.
  const frame = group(root);
  const wood = mat(0x8e2515, 0.18, 0.56);
  const brass = mat(0xe49c42, 0.64, 0.32, {
    emissive: 0x7c3106,
    emissiveIntensity: 0.42,
  });
  const charcoal = mat(0x272c33, 0.34, 0.56, { side: T.DoubleSide });
  const amber = new T.MeshBasicMaterial({ color: 0xff8e22 });
  const sun = new T.MeshBasicMaterial({ color: 0xffde81 });
  const red = mat(0xa6190b, 0.03, 0.49, {
    emissive: 0xc01a07,
    emissiveIntensity: 0.81,
  });
  let seed = 81034;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function lantern(x, y, z, size) {
    const h = size;
    box(frame, brass, [x, y + 2 * h, z], [0.065, 4 * h, 0.065]);
    oval(frame, red, [x, y, z], [h * 0.76, h, h * 0.76], undefined, 16);
    for (const s of [-1, 1]) {
      mesh(
        frame,
        new T.CylinderGeometry(h * 0.42, h * 0.42, h * 0.17, 12),
        brass,
        [x, y + s * h * 0.87, z],
      );
      mesh(
        frame,
        new T.TorusGeometry(0.685 * h, 0.032 * h, 5, 18),
        amber,
        [x, y + s * 0.4 * h, z],
        [Math.PI / 2, 0, 0],
      );
    }
    for (let j = 0; j < 5; j++)
      box(
        frame,
        wood,
        [x + j * 0.097 - 0.19, y - h * 1.52, z],
        [0.073, h * (1.42 - 0.08 * j), 0.072],
      );
  }
  function roof(y, rise, half, wide) {
    const point = (u, v, side) => {
      const a = 2 * u - 1;
      return [
        a * (half - v * wide * 0.81),
        y + rise * v * v + rise * 0.74 * a ** 8 * (1 - v),
        side * wide * (1 - v),
      ];
    };
    for (const s of [-1, 1]) {
      mesh(
        frame,
        surface(80, 12, (u, v) => point(u, v, s)),
        charcoal,
      );
      for (let i = 0; i <= 90; i++) {
        const u = i / 90;
        sweep(
          frame,
          i % 10 === 0 ? brass : charcoal,
          Array.from({ length: 7 }, (_, k) => [...point(u, k / 6, s), 0.16]),
          5,
          8,
        );
      }
      sweep(
        frame,
        brass,
        Array.from({ length: 41 }, (_, k) => [...point(k / 40, 0, s), 0.27]),
        8,
        60,
      );
      for (let k = 0; k < 5; k++) {
        const x = s * (half - wide * 0.81 - 2 * k);
        sweep(
          frame,
          brass,
          [
            [x, y + rise, 0, 0.67],
            [x + s * 0.39, y + rise + 1, 0, 0.43],
            [x + s * 1.1, y + rise + 1.81, 0, 0.025],
          ],
          8,
          7,
        );
      }
    }
    box(frame, brass, [0, y + rise, 0], [2 * half - wide * 1.53, 0.71, 0.73]);
  }
  roof(35, 5.6, 57, 10);
  roof(44, 5.1, 49, 8);
  for (const side of [-1, 1]) {
    const x = side * 40;
    mesh(frame, new T.CylinderGeometry(2.55, 3.43, 108, 24), wood, [x, -9, 0]);
    for (const y of [-38, -29, -27, 24, 26, 30, 34, 38])
      mesh(frame, new T.CylinderGeometry(3.69, 3.69, 1.22, 24), brass, [
        x,
        y,
        0,
      ]);
    for (let i = 0; i < 18; i++) {
      const a = (i * tau) / 18;
      box(
        frame,
        brass,
        [x + 2.9 * Math.cos(a), -1, 2.9 * Math.sin(a)],
        [0.14, 49, 0.14],
      );
    }
    for (let i = 0; i < 6; i++) {
      box(
        frame,
        wood,
        [x, 27 + i * 1.49, 0],
        [9 + i * 2.1, 1.25, 6 + i * 1.48],
      );
      box(
        frame,
        brass,
        [x, 27.54 + i * 1.49, 0],
        [9.2 + i * 2.1, 0.16, 6.2 + i * 1.48],
      );
    }
    for (let j = 0; j < 23; j++) {
      const b = mesh(
        frame,
        new T.DodecahedronGeometry(1, 1),
        rock,
        [
          x + side * (random() * 19 + 1),
          -55 - random() * 63,
          random() * 18 - 9,
        ],
        [0, random() * 6, random() * 0.31],
      );
      b.scale.set(5 + 6 * random(), 18 + 31 * random(), 8 + random() * 8);
    }
    lantern(34 * side, 24, 5, 2.1);
    lantern(45 * side, 26, 7, 2.5);
    lantern(51 * side, 29, 6, 1.8);
    for (let j = 0; j < 14; j++) {
      box(frame, wood, [side * (j * 2.82 + 1), 39, 0], [1.58, 9, 7]);
      box(
        frame,
        brass,
        [side * (j * 2.82 + 1), 39, 3.64],
        [1.47, 1.47, 0.36],
        [0, 0, 0.785],
      );
    }
  }
  for (const y of [-33, 32, 36, 43]) {
    box(frame, wood, [0, y, 0], [92, 3.6, 5]);
    for (const side of [-1, 1])
      box(frame, brass, [0, y + side * 1.63, 0], [93, 0.44, 5.6]);
  }
  batch(frame);

  // Sandstone voussoirs with brass inlay and fractured edges. Each
  // segment carries its own trim, studs and run of the illuminated seam.
  const parts = [];
  const seal = group(root);
  const hot = new T.MeshBasicMaterial({ color: 0xffb84c });
  const stone = mat(0x42444a, 0.23, 0.48, {
    map: rock.map,
    normalMap: rock.normalMap,
    side: T.DoubleSide,
  });
  const iron = mat(0x20252d, 0.52, 0.41, { side: T.DoubleSide });
  const count = 24;
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.5) * tau) / count,
      h = tau / (count * 2);
    const v = V(Math.cos(a), Math.sin(a), 0);
    for (let tier = 0; tier < 3; tier++) {
      const lo = [0.7, 9.25, 18][tier],
        hi = [9.19, 17.92, 22.4][tier];
      const p = group(seal);
      const mid = (lo + hi) * 0.5;
      const point = (u, f, z) => {
        const angle = (2 * u - 1) * h;
        const radius = lo + (hi - lo) * f;
        return [Math.cos(angle) * radius - mid, Math.sin(angle) * radius, z];
      };
      const m = tier === 1 ? stone : iron;
      for (const s of [-1, 1]) {
        mesh(
          p,
          surface(6, 3, (u, f) => point(u, f, s * 1.38)),
          m,
        );
        mesh(
          p,
          surface(1, 6, (u, f) => point(f, (s + 1) / 2, (u - 0.5) * 2.76)),
          m,
        );
        mesh(
          p,
          surface(1, 4, (u, f) => point((s + 1) / 2, f, (u - 0.5) * 2.76)),
          m,
        );
      }
      for (const f of [0.04, 0.94])
        sweep(
          p,
          brass,
          Array.from({ length: 7 }, (_, j) => [...point(j / 6, f, 1.43), 0.14]),
          7,
          8,
        );
      box(p, tier === 1 ? brass : hot, [0, 0, 1.42], [hi - lo, 0.109, 0.134]);
      if (tier !== 0) {
        for (const k of [-1, 1])
          box(
            p,
            brass,
            [0, k * 0.81, 1.46],
            [2.41, 0.21, 0.18],
            [0, 0, k * 0.64],
          );
        oval(p, brass, [0, 0, 1.6], [0.61, 0.61, 0.37]);
        oval(p, sun, [0, 0, 1.89], [0.26, 0.26, 0.13]);
      } else {
        box(p, brass, [0, 0, 1.46], [2.91, 0.38, 0.21]);
        box(p, amber, [2.8, 0, 1.47], [0.68, 0.68, 0.17], [0, 0, 0.785]);
      }
      batch(p);
      const rest = v.clone().multiplyScalar(mid);
      parts.push({
        p,
        a,
        rest,
        tier,
        speed: 27 + random() * 18,
        spin: random() * 3 - 1.5,
        depth: random() * 28 - 6,
      });
    }
  }
  // Merge the idle doors into a few draws. Only enable independent
  // transforms for the brief instant the pressure front reaches the gate.
  const intact = group(root);
  for (const { p, a, rest } of parts) {
    p.position.copy(rest);
    p.rotation.z = a;
    p.updateMatrix();
    for (const o of p.children) {
      const piece = o.clone();
      piece.applyMatrix4(p.matrix);
      intact.add(piece);
    }
  }
  batch(intact);
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: 0xff9d30,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  root.add(halo);
  halo.position.z = 3;
  const chips = new T.InstancedMesh(new T.DodecahedronGeometry(1), stone, 342);
  const sparks = new T.InstancedMesh(new T.OctahedronGeometry(1), hot, 459);
  for (const m of [chips, sparks]) {
    m.frustumCulled = false;
    root.add(m);
  }
  const pebble = new T.Object3D();
  const debris = Array.from({ length: sparks.count }, () => [
    random() * tau,
    random(),
    random(),
    random(),
  ]);
  // Extend the breath plume from the articulated jaw to the keystone.
  // The leading edge reaches the stone at the early rupture distance.
  const stream = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: glow,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    260,
  );
  stream.frustumCulled = false;
  root.add(stream);
  const mouth = V();
  let start = null;
  function reset() {
    root.visible = false;
    start = null;
  }
  reset();
  return {
    reset,
    update(d, fire, dragon, light, clock) {
      const type = dragon.type;
      root.visible = d > 1390 && d < threshold + 108;
      if (!root.visible) return 0;
      const gap = threshold - d;
      const reach = fire > 0.38 ? 37 : 20;
      if (start === null && gap < reach) {
        start = d;
        rupture("stone");
      }
      const t = start === null ? 0 : Math.max(0, (d - start) / 39);
      const broken = t > 0;
      intact.visible = !broken;
      seal.visible = chips.visible = sparks.visible = broken && t < 1.9;
      const pulse = broken ? Math.exp(-4.5 * t) : 0;
      const power = reduced ? 0.29 : 1;
      hot.color
        .set(type === 1 ? 0x83e7ff : type === 2 ? 0xbfaaff : 0xffb547)
        .multiplyScalar(1.12 + 8 * pulse * power);
      halo.scale.setScalar(23 + 54 * (1 - pulse));
      halo.material.color.copy(hot.color);
      halo.material.opacity = (broken ? 0.58 * pulse : 0.13) * power;
      const intensity = fire * ease(86, 64, gap) * (1 - ease(0, 0.27, t));
      stream.visible = intensity > 0.01;
      if (stream.visible) {
        dragon.head
          .localToWorld(mouth.set(0, -0.464, -0.79))
          .sub(root.position);
        stream.material.color.set(
          type === 1 ? 0x50d9ff : type === 2 ? 0x9567ff : 0xff5711,
        );
        stream.material.opacity = intensity * 0.74 * power;
        pebble.rotation.set(0, 0, 0);
        const span = 0.14 + 0.86 * ease(78, 37, gap);
        for (let i = 0; i < stream.count; i++) {
          const [a, r, f, j] = debris[i];
          const u = ((i / stream.count + clock * 0.93) % 1) * span;
          const width = 0.2 + u * 2.25;
          const spread = width * (0.25 + 1.35 * r * r);
          const angle = a + u * 8 + clock * 2;
          pebble.position.copy(mouth).multiplyScalar(1 - u);
          pebble.position.x += spread * Math.cos(angle);
          pebble.position.y += spread * Math.sin(angle) + 3 * u * (1 - u);
          pebble.position.z += u * 2;
          pebble.scale.setScalar(
            (1.43 + width * 3.51) * (0.86 + f * 0.5) * (j > 0.82 ? 0.12 : 1),
          );
          pebble.updateMatrix();
          stream.setMatrixAt(i, pebble.matrix);
        }
        stream.instanceMatrix.needsUpdate = true;
      }
      if (!seal.visible) return 0;
      if (light) {
        light.position.copy(root.position);
        light.position.z += 5;
        light.distance = 61;
        light.color.set(
          type === 1 ? 0xb3f4ff : type === 2 ? 0xb388ff : 0xff802c,
        );
        light.intensity = 1840 * pulse * power;
      }
      for (const { p, a, rest, tier, speed, spin, depth } of parts) {
        const dt = Math.max(0, t - tier * 0.061);
        const r = dt * speed + 10 * ease(0, 0.34, dt);
        p.position.copy(rest);
        p.position.x += Math.cos(a) * r;
        p.position.y += Math.sin(a) * r - 12 * dt * dt;
        p.position.z = -dt * (12 + depth);
        p.rotation.set(spin * dt * 2, dt * Math.sin(a * 4) * 2, a + spin * dt);
        p.scale.setScalar(1 - ease(1.13, 1.88, t));
      }
      for (const m of [chips, sparks]) {
        const bright = m === sparks;
        for (let i = 0; i < m.count; i++) {
          const [a, r, f, j] = debris[i];
          const h = t * (bright ? 1.44 : 1);
          const length = 3 + 17 * r + (24 + 22 * f) * h;
          const depth = (j - 0.48) * 65 * h;
          pebble.position.set(
            Math.cos(a) * length,
            Math.sin(a) * length - 16 * h * h,
            depth,
          );
          pebble.rotation.set(3 * f + 5 * h, a + j * 7 * h, a * 1.4 + h * 3);
          const size =
            (bright ? 0.074 : 0.14 + f * f * 1.26) * (1 - ease(0.59, 1.56, h));
          pebble.scale.set(size * 0.72, size, bright ? size * 7 : size * 0.61);
          pebble.updateMatrix();
          m.setMatrixAt(i, pebble.matrix);
        }
        m.instanceMatrix.needsUpdate = true;
      }
      return pulse * power;
    },
  };
}
