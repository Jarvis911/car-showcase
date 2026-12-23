import * as T from "three";
import { kit, finishes, tau, up, front, Z } from "../engine/parts.js";
import { sparkPlug } from "../engine/ignition.js";
import { specification } from "../garage/motor/specs.js";
import { component } from "../engine/castings.js";

const rad = Math.PI / 180;
export function cycleSpec(id) {
  const { bore, stroke, rod } =
    id === "porsche"
      ? { bore: 102, stroke: 81.5, rod: 154 }
      : specification(id);
  const direct = ["porsche", "laferrari"].includes(id);
  return {
    bore,
    stroke,
    rod,
    direct,
    r: bore / 2,
    deck: stroke / 2 + rod + 36,
  };
}
export function cycleState(spec, degrees) {
  const a = degrees * rad,
    q = spec.stroke / 2,
    x = q * Math.sin(a),
    y = q * Math.cos(a),
    h = y + Math.sqrt(spec.rod ** 2 - x * x);
  // Smooth approach to the seats and a short valve overlap.
  const t = ((degrees % 720) + 720) % 720;
  const lift = (center) =>
    Math.abs(t - center) < 119
      ? Math.cos(((t - center) * Math.PI) / 238) ** 2 * 9.2
      : 0;
  return {
    x,
    y,
    h,
    angle: Math.atan2(x, h - y),
    intake: lift(466),
    exhaust: lift(253),
    crown: h + 27,
    injection: spec.direct ? t >= 432 && t < 560 : t >= 350 && t < 466,
    burn:
      t < 134
        ? Math.min(1, (t + 14) / 24) * (1 - t / 134) ** 1.4
        : t > 706
          ? (t - 706) / 24
          : 0,
    stroke: ["Power", "Exhaust", "Intake", "Compression"][Math.floor(t / 180)],
  };
}

// A bisected cylinder for inspection. It is kept upright for every layout.
export function cycle(id) {
  const spec = cycleSpec(id),
    { deck, r, rod, direct } = spec;
  const root = new T.Group(),
    m = finishes();
  const build = (name, draw) => {
    const g = component(root, name),
      k = kit(g, m);
    draw(k);
    k.finish();
    return g;
  };
  const eye = [0, 0, 1];
  const wall = build("Water jacket", (k) => {
    const y = deck - 76;
    for (const [radius, mat] of [
      [r + 9, m.cast],
      [r + 4, m.iron],
      [r, m.steel],
    ]) {
      const geo = new T.CylinderGeometry(
        radius,
        radius,
        152,
        56,
        1,
        true,
        Math.PI * 0.5,
        Math.PI,
      );
      if (radius === r) {
        const ix = geo.index.array;
        for (let j = 0; j < ix.length; j += 3)
          [ix[j], ix[j + 1]] = [ix[j + 1], ix[j]];
        const normals = geo.attributes.normal.array;
        for (let j = 0; j < normals.length; j++) normals[j] *= -1;
      }
      k.add(mat, geo, [0, y, 0]);
    }
    for (const d of [-1, 1]) {
      k.box(m.zinc, [(r + 5) * d, y, -1], [10, 152, 2], 0.6);
      k.box(m.iron, [(r + 5) * d, y, -0.1], [4, 139, 1], 0.4);
      k.box(m.brass, [(r + 5) * d, y, 0], [2.3, 132, 0.9], 0.3);
      for (const dy of [-65, -28, 11, 61])
        k.bolt([d * (r + 5), y + dy, 1], eye, 2.1);
      k.box(m.alloy, [d * (r + 6), deck + 1, 0], [14, 3, 14], 0.6);
      k.box(m.cast, [d * (r + 7), deck + 13, -9], [15, 18, 24], 2);
      for (const f of [-1, 1]) {
        const z = f * 14;
        const port = [
          [d * 21, deck + 3, z],
          [d * 28, deck + 19, z],
          [d * 52, deck + 33, z],
          [d * 90, deck + 38, z],
          [d * 113, deck + 52, z],
        ];
        const duct = k.pipe(d < 0 ? m.alloy : m.exhaust, 11, port, 24, 18);
        for (const t of [0.46, 0.73, 0.95])
          k.band(m.steel, duct, t, 12.5, 4, 20);
        k.cyl(m.brass, [d * 21, deck + 22, z], 6, 30);
        k.cyl(m.iron, [d * 21, deck + 29, z], 11, 3);
      }
    }
    sparkPlug(k, m, deck - 4, 0);
    const needle = direct
      ? [
          [-31, deck + 2, 0],
          [-57, deck + 25, 0],
          [-80, deck + 45, 0],
        ]
      : [
          [-57, deck + 41, 11],
          [-67, deck + 68, 11],
          [-72, deck + 83, 11],
        ];
    const path = k.pipe(m.steel, 4.1, needle);
    for (const [t, mat, w, l] of [
      [0.14, m.brass, 4.8, 6],
      [0.41, m.chrome, 6, 7],
      [0.6, m.black, 7.6, 14],
      [0.81, m.teal, 6.1, 3],
      [0.97, m.steel, 7, 6],
    ])
      k.band(mat, path, t, w, l);
    const [x0, y0, z0] = needle[2];
    k.box(m.polymer, [x0, y0 + 6, z0], [21, 14, 15], 2);
    k.box(m.red, [x0, y0 + 14, z0], [10, 3, 10], 1);
    for (const d of [-1, 1])
      k.pipe(d === 1 ? m.teal : m.rubber, 1.4, [
        [x0 - 8, y0 + 5, z0 + d * 3],
        [x0 - 20, y0 + 8, z0 + d * 3],
        [x0 - 27, y0, z0 + d * 3],
        [x0 - 33, y0 - 19, z0 + 3 * d],
      ]);
    // Oil jet and return line alongside the sectioned liner.
    k.pipe(m.brass, 3, [
      [r + 6, y - 68, 0],
      [r + 5, y - 84, 0],
      [r - 5, y - 86, 0],
      [r - 13, y - 76, 0],
    ]);
    k.ring(m.steel, [0, 0, -23], 32, 5, eye);
    k.cyl(m.iron, [0, 0, -24], 29, 12, Z);
  });
  const piston = build("Piston", (k) => {
    k.cyl(m.alloy, [0, -2, 0], r - 0.8, 46, undefined, 72);
    k.cyl(m.zinc, [0, 15, 0], r - 0.35, 23, undefined, 72);
    k.cyl(m.steel, [0, 26, 0], r - 1, 2, undefined, 72);
    for (const y of [8, 14, 20]) {
      k.cyl(m.iron, [0, y, 0], r - 0.24, 3, undefined, 64);
      k.cyl(
        y === 8 ? m.bronze : m.chrome,
        [0, y, 0],
        r - 0.15,
        1.42,
        undefined,
        64,
      );
    }
    for (const d of [-1, 1]) {
      k.cyl(m.chrome, [0, 0, d * (r - 2)], 11, 6, Z, 32);
      k.ring(m.iron, [0, 0, d * (r + 1)], 9.6, 0.96, eye, 28);
      k.cyl(m.void, [0, 0, d * (r + 1)], 7, 1, Z);
      for (const f of [-1, 1])
        k.cyl(m.alloy, [19 * d, 27, 16 * f], 12, 0.46, undefined, 32);
    }
  });
  const conrod = build("Rod", (k) => {
    k.plate(
      m.zinc,
      [
        [-22, 6],
        [-10, 39],
        [-9, rod - 22],
        [-15, rod],
        [15, rod],
        [9, rod - 22],
        [10, 39],
        [22, 6],
      ],
      [0, 0, 0],
      11,
      1.1,
    );
    k.cyl(m.alloy, [0, 0, 0], 26, 21, Z, 42);
    k.cyl(m.bronze, [0, 0, 0], 21, 22, Z);
    k.cyl(m.steel, [0, 0, 0], 19, 24, Z);
    for (const s of [-1, 1]) {
      k.strut(m.steel, [s * 17, 15, 0], [s * 9, rod - 12, 0], 4.3);
      k.box(m.cast, [s * 23, 0, 0], [10, 22, 19], 2);
      k.bolt([s * 23, -11, 0], [0, -1, 0], 5);
    }
  });
  const crank = build("Crank", (k) => {
    k.plate(
      m.alloy,
      [
        [-30, -57],
        [-42, -34],
        [-35, -8],
        [-21, 52],
        [0, 61],
        [21, 52],
        [35, -8],
        [42, -34],
        [30, -57],
      ],
      [0, 0, -15],
      13,
      2.2,
    );
    k.cyl(m.chrome, [0, spec.stroke / 2, 0], 16, 29, Z, 32);
    for (const d of [-1, 1]) k.bolt([d * 22, -32, -8], eye, 8);
  });
  const valves = [-1, 1].map((d) => {
    const valve = build("Valve pair", (k) => {
      for (const z of [-14, 14]) {
        k.cyl(m.chrome, [0, 26, z], 3, 55);
        k.cyl(m.steel, [0, 1, z], 13.2, 3, undefined, 32, 10);
        k.cyl(m.zinc, [0, 55, z], 11, 12);
        k.cyl(m.steel, [0, 49, z], 12, 3);
      }
    });
    const springs = build("Return springs", (k) => {
      for (const z of [-14, 14])
        k.pipe(
          m.chrome,
          1.28,
          Array.from({ length: 101 }, (_, i) => [
            8 * Math.cos((i * tau) / 20),
            (20 * i) / 100,
            z + 8 * Math.sin((i * tau) / 20),
          ]),
          100,
          7,
        );
    });
    springs.position.set(d * 21, deck + 29, 0);
    const cam = build("Camshaft", (k) => {
      k.cyl(m.steel, [0, 0, 0], 7.5, 63, Z);
      for (const z of [-14, 14]) {
        const shape = Array.from({ length: 56 }, (_, i) => {
          const b = ((i - 28) * tau) / 56,
            L =
              10 +
              9.2 * (Math.abs(b) < 1.04 ? Math.cos((b * 180) / 119) ** 2 : 0);
          return [L * Math.sin(b), -L * Math.cos(b)];
        });
        k.plate(m.alloy, shape, [0, 0, z], 12, 0.55);
      }
      k.bolt([0, 0, 32], eye, 4);
    });
    cam.position.set(d * 21, deck + 72, 0);
    return (a, state) => {
      const lift = d === -1 ? state.intake : state.exhaust;
      valve.position.set(d * 21, deck - lift, 0);
      springs.scale.y = 1 - lift / 20;
      cam.rotation.z = ((a - (d < 0 ? 466 : 253)) * rad) / 2;
    };
  });
  // Gas shading occupies only the instantaneous volume above the crown.
  const gas = new T.Mesh(
    new T.CylinderGeometry(r - 0.7, r - 0.7, 1, 64),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { flame: { value: 0 }, fill: { value: 0 }, time: { value: 0 } },
      vertexShader:
        "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 p;uniform float flame,fill,time;
  void main(){
  float eddy=sin(.45*p.x+9.*p.y+time)*sin(.31*p.z-15.*p.y+time*.72)*.5+.5;
  float fire=clamp(flame*1.8-p.y*.3+eddy*.23,0.,1.);
  vec3 cold=mix(vec3(.44,.30,.2),vec3(.06,.53,1.),fill);
  vec3 hot=mix(vec3(1.,.15,.008),vec3(1.,.95,.48),fire*fire);
  gl_FragColor=vec4(mix(cold,hot,fire),.14+fire*.7+.05*eddy);
  }`,
    }),
  );
  root.add(gas);
  const light = new T.PointLight(0xff8a34, 0, 115, 1.5);
  light.position.y = deck - 8;
  root.add(light);
  // Deterministic trajectories make reverse scrubbing agree with playback.
  const flow = new T.Group();
  root.add(flow);
  function stream(color, n, radius, fn) {
    const mesh = new T.InstancedMesh(
      new T.SphereGeometry(radius, 6, 5),
      new T.MeshBasicMaterial({ color, toneMapped: false }),
      n,
    );
    flow.add(mesh);
    mesh.frustumCulled = false;
    const mat = new T.Matrix4();
    return (a, state) => {
      let count = 0;
      for (let i = 0; i < n; i++) {
        const t = (a / 51 + i * 0.6180339) % 1,
          phi = i * 2.39996;
        const pos = fn(t, Math.sin(phi), Math.cos(phi), state);
        if (pos) mesh.setMatrixAt(count++, mat.makeTranslation(...pos));
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    };
  }
  const streams = [
    stream(0x73dbff, 79, 1, (t, x, z, s) =>
      s.intake > 1
        ? [
            -119 + t * 112 + 6 * x,
            deck + 55 - 64 * t - 15 * t * t + 6 * z,
            24 + z * 4,
          ]
        : null,
    ),
    stream(0xffbd58, 125, 0.72, (t, x, z, s) =>
      s.injection
        ? direct
          ? [
              -30 + t * (45 + x * 19),
              deck - 4 - (deck - s.crown - 6) * t * 0.75,
              14 * t * z,
            ]
          : [-66 + 45 * t, deck + 41 - 37 * t + 6 * x, 18 + z * 6]
        : null,
    ),
    stream(0xff8150, 81, 1.13, (t, x, z, s) =>
      s.exhaust > 1
        ? [13 + 112 * t + 6 * x, deck - 15 + 78 * t + 4 * z, 24 + 5 * z]
        : null,
    ),
    stream(0xf6b636, 41, 0.84, (t, x, z, s) => [
      r - 13 - 10 * t + x * t * 4,
      deck - 152 + (s.h - 26 - deck + 152) * t,
      10 + 7 * z * t,
    ]),
    stream(0xffb92c, 48, 0.9, (t, x, z, s) => [r + 5, deck - 142 * t, 2]),
  ];
  function seek(a) {
    const state = cycleState(spec, a);
    crank.rotation.z = -a * rad;
    conrod.position.set(state.x, state.y, 0);
    conrod.rotation.z = state.angle;
    piston.position.y = state.h;
    for (const valve of valves) valve(a, state);
    gas.position.y = (state.crown + deck) / 2;
    gas.scale.y = deck - state.crown;
    const u = gas.material.uniforms;
    u.time.value = a * 0.11;
    u.flame.value = state.burn;
    u.fill.value = a % 720 >= 360 ? 1 : 0;
    light.intensity = state.burn * 760;
    for (const fn of streams) fn(a, state);
    return state;
  }
  return { root, seek, spec, flow, gas };
}
