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
    // Representative Wiebe heat-release curve starting 14° before TDC.
    fraction: 1 - Math.exp(-5.2 * (Math.min((t + 14) % 720, 62) / 62) ** 3),
    t,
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
  const ducts = {};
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
        const bend = new T.CatmullRomCurve3(
          port.map((p) => new T.Vector3(...p)),
        );
        const duct = bend;
        if (f === 1) ducts[d] = bend;
        // Remove the near face of the front port so the stream follows the duct.
        for (const radius of f === 1 ? [11, 9] : [11]) {
          const tube = new T.TubeGeometry(bend, 32, radius, 24);
          if (f === 1) {
            const ix = tube.index.array,
              verts = tube.attributes.position,
              keep = [];
            for (let j = 0; j < ix.length; j += 3) {
              if (
                (verts.getZ(ix[j]) +
                  verts.getZ(ix[j + 1]) +
                  verts.getZ(ix[j + 2])) /
                  3 >
                z + 2
              )
                continue;
              if (radius === 9) keep.push(ix[j + 1], ix[j], ix[j + 2]);
              else keep.push(ix[j], ix[j + 1], ix[j + 2]);
            }
            tube.setIndex(keep);
            if (radius === 9) {
              const n = tube.attributes.normal.array;
              for (let j = 0; j < n.length; j++) n[j] *= -1;
            }
          }
          k.add(
            radius === 9 ? m.iron : d < 0 ? m.alloy : m.exhaust,
            tube,
            [0, 0, 0],
          );
        }
        for (const t of [0.46, 0.73, 0.95])
          k.band(m.steel, duct, t, 12.5, 4, 20);
        k.cyl(m.brass, [d * 21, deck + 22, z], 6, 30);
        k.cyl(m.iron, [d * 21, deck + 29, z], 11, 3);
      }
    }
    sparkPlug(k, m, deck - 4, 0);
    k.cyl(m.rubber, [0, deck + 59, 0], 6.4, 19);
    for (let i = 0; i < 4; i++)
      k.ring(m.black, [0, deck + 53 + i * 3.3, 0], 6.4, 0.9, up);
    k.pipe(m.black, 3.7, [
      [0, deck + 67, 0],
      [0, deck + 79, -9],
      [0, deck + 85, -33],
      [6, deck + 73, -57],
      [25, deck + 37, -51],
    ]);
    for (const d of [-1, 1]) {
      k.box(m.cast, [d * 21, deck + 65, -34], [31, 20, 11], 4);
      k.cyl(m.steel, [d * 21, deck + 72, -34], 14.5, 9, Z, 36);
      k.strut(m.alloy, [d * 24, deck + 69, -36], [d * 54, deck + 5, -21], 5);
      k.strut(m.alloy, [d * 19, deck + 63, -38], [d * 11, deck + 8, -28], 4.8);
      k.box(m.cast, [d * 35, deck + 9, -21], [48, 17, 18], 3);
      k.box(m.steel, [d * 42, deck + 3, -16], [42, 3, 32], 0.8);
    }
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
    for (let j = 0; j < 30; j++) {
      const phase = (tau * j) / 30;
      const axis = [Math.cos(phase), 0, Math.sin(phase)];
      k.cyl(
        m.void,
        [axis[0] * (r - 0.81), 4, axis[2] * (r - 0.81)],
        1.06,
        1.15,
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          new T.Vector3(...axis),
        ),
        10,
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
  // Integrate emission and absorption along the visible ray through the
  // instantaneous cylinder volume. All distances here are millimetres.
  const gas = new T.Mesh(
    new T.CylinderGeometry(r - 0.7, r - 0.7, 1, 72),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        radius: { value: r - 0.7 },
        height: { value: 1 },
        frontRadius: { value: 0 },
        flame: { value: 0 },
        fill: { value: 0 },
        time: { value: 0 },
      },
      vertexShader: `
    varying vec3 local,eye;uniform float height;
    void main(){
      local=position*vec3(1.,height,1.);
      eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz*vec3(1.,height,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `
    varying vec3 local,eye;
    uniform float radius,height,frontRadius,flame,fill,time;
    void main(){
      vec3 ray=normalize(local-eye);
      float dist=max(.0,-2.*dot(ray.xz,local.xz)/max(dot(ray.xz,ray.xz),.00001));
      if(dot(local.xz,local.xz)<radius*radius*.994){
        float b=dot(ray.xz,local.xz),c=dot(local.xz,local.xz)-radius*radius;
        float a=max(dot(ray.xz,ray.xz),.00001);
        dist=(-b+sqrt(max(0.,b*b-a*c)))/a;
      }
      if(abs(ray.y)>.0001)dist=min(dist,(sign(ray.y)*height*.5-local.y)/ray.y);
      float stepLength=clamp(dist,0.,148.)/16.;
      float transmission=1.;
      vec3 sum=vec3(0.);
      for(int i=0;i<16;i++){
        vec3 p=local+ray*((float(i)+.5)*stepLength);
        p.y-=height*.5;
        vec3 eddies=sin(p.yzx*.18+time+sin(p.zxy*.11-time*.71));
        float swirl=dot(eddies,cos(p*.22+eddies.zxy*1.4-time))*.33;
        float turbulence=swirl+.29*sin(.62*p.y+.21*p.z+time*2.)*sin(.57*p.x-swirl*5.);
        float path=length(vec3(p.x,p.y+4.,p.z)*vec3(1.,.83,1.));
        float edge=path-frontRadius+7.3*turbulence;
        float burning=(1.-smoothstep(-6.,4.,edge))*flame;
        float shock=exp(-abs(edge)*.28)*flame;
        float arc=(1.-smoothstep(0.,7.,path))*max(0.,1.-frontRadius*.045)*flame;
        vec3 cold=mix(vec3(.38,.22,.115),vec3(.045,.37,.81),fill);
        vec3 fire=mix(vec3(1.12,.086,.009),vec3(1.43,.87,.31),clamp(burning*.89+turbulence*.89,0.,1.));
        vec3 rgb=mix(cold,fire,min(1.,burning*1.6))+shock*vec3(.38,.54,1.)+arc*vec3(3.,5.,8.);
        float density=max(.0001,(.003+burning*.052+arc*.3+shock*.016)*(1.+.67*turbulence));
        float absorb=1.-exp(-density*stepLength);
        sum+=transmission*absorb*rgb;
        transmission*=1.-absorb;
      }
      gl_FragColor=vec4(sum/max(.00001,1.-transmission),1.-transmission);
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
        const t = (a / 48 + i * 0.6180339) % 1,
          phi = i * 2.39996;
        const pos = fn(t, Math.sin(phi), Math.cos(phi), state);
        if (pos) mesh.setMatrixAt(count++, mat.makeTranslation(...pos));
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    };
  }
  function airflow(side, t, x, z, state) {
    const lift = side < 0 ? state.intake : state.exhaust;
    if (lift < 0.3) return null;
    const q = side < 0 ? 1 - t : t;
    if (q < 0.23) {
      const depth = Math.min(deck - state.crown - 2, 29);
      const f = 1 - q / 0.23;
      return [
        side * (21 - 11 * f) + x * (7 + 6 * f),
        deck + 2 - depth * f,
        14 + 5 * z,
      ];
    }
    const center = ducts[side].getPointAt((q - 0.23) / 0.77);
    return [center.x + x * 3, center.y + z * 3, center.z + x * 4];
  }
  const streams = [
    stream(0x73dbff, 122, 0.83, (...args) => airflow(-1, ...args)),
    stream(0xffbd58, 125, 0.72, (t, x, z, s) =>
      s.injection
        ? direct
          ? [
              -30 + t * (45 + x * 19),
              deck - 4 - (deck - s.crown - 6) * t * (0.59 + 0.18 * z),
              21 * t * z,
            ]
          : [-66 + 45 * t, deck + 41 - 37 * t + 6 * x, 18 + z * 6]
        : null,
    ),
    stream(0xff8150, 130, 0.88, (...args) => airflow(1, ...args)),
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
    u.height.value = deck - state.crown;
    u.frontRadius.value = spec.r * 1.4 * Math.cbrt(state.fraction);
    u.time.value = (state.t * Math.PI) / 30;
    u.flame.value = state.burn;
    u.fill.value =
      state.t >= 360
        ? Math.min(1, (state.t - 360) / 95) * (1 - state.fraction)
        : 1 - state.fraction;
    light.intensity = state.burn * 760;
    for (const fn of streams) fn(a, state);
    return state;
  }
  return { root, seek, spec, flow, gas };
}
