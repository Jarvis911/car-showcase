import { rider } from "./rider";
import * as T from "three";
import { V, lerp, group, mesh, oval, sweep, batch, surface } from "./forge";

import { crests } from "./crests";
import { materials } from "./surfaces";
import { face, plate, mantle, talons, fingers, sheathe } from "./anatomy";
export function dragon(type) {
  const [scale, armor, band, bone, web, glow] = [
    [0x8e2130, 0x521321, 0x8c372b, 0xb58e75, 0x9a0a1d, 0xff5711],
    [0x81b2d4, 0x3e617d, 0xe0ecfa, 0x98eeff, 0x77cbf4, 0x44e7ff],
    [0x303342, 0x191827, 0x986432, 0xf9b953, 0x8c644a, 0xffba21],
  ][type];
  const root = group(),
    body = group(root),
    head = group(body, 0, 1.25, -3.66),
    jaw = group(head, 0, -0.18, 0.03);
  const M = materials(type, scale, armor, band, bone, web, glow);
  const { hide, metal, bronze, horn, ridge, membrane, gum } = M;
  function spike(g, m, a, b, c, major = false) {
    const p = V(...a.slice(0, 3)),
      q = V(...b),
      r = V(...c);
    sweep(
      g,
      m,
      [
        a,
        [...p.clone().lerp(q, 0.23).toArray(), a[3] * 1.02],
        [...b, a[3] * 0.55],
        [...r.toArray(), 0.001],
      ],
      major ? 28 : 9,
      major ? 55 : 9,
      major ? 0.041 : 0.009,
    );
  }
  const profile = [
    [-3.94, 1.23, 0.1, 0.13],
    [-3.38, 1.28, 0.45, 0.49],
    [-2.93, 1.14, 0.48, 0.54],
    [-2.44, 0.84, 0.51, 0.6],
    [-1.85, 0.44, 0.64, 0.72],
    [-1.15, 0.13, 0.89, 0.93],
    [-0.52, 0.06, 1.06, 1.02],
    [0.12, -0.04, 0.95, 0.96],
    [0.71, -0.07, 0.72, 0.78],
    [1.44, -0.04, 0.77, 0.75],
    [2.03, -0.08, 0.69, 0.67],
    [2.64, -0.16, 0.48, 0.45],
    [3.12, -0.24, 0.36, 0.33],
    [3.4, -0.27, 0.05, 0.05],
  ];
  const torso = sweep(
    body,
    hide,
    profile.map(([z, y, w, h]) => [0, y, z, w, h]),
    48,
    (profile.length - 1) * 6,
  );
  mantle(body, profile, M, spike, torso);
  // Forked tail with independently bending links.
  let parent = body;
  const tail = [];
  for (let i = 0; i < 9; i++) {
    const g = group(parent, 0, i ? 0 : -0.21, i ? 0.62 : 2.86);
    tail.push(g);
    parent = g;
    const r = 0.415 - i * 0.041;
    sweep(
      g,
      hide,
      [
        [0, 0, -0.18, r],
        [0, 0, 0, r],
        [0, 0, 0.55, r * 0.95],
        [0, 0, 0.8, r * 0.74],
        [0, 0, 0.88, 0.01],
      ],
      14,
      10,
    );
    for (let j = 0; j < 3; j++) {
      plate(g, metal, 0, r * 0.93, j * 0.2, r * 0.85, 0.52);
      for (const s of [-1, 1])
        plate(
          g,
          ridge,
          s * r * 0.79,
          r * 0.38,
          j * 0.2,
          r * 0.55,
          0.43,
          -s * 1.12,
        );
    }
    spike(
      g,
      bronze,
      [0, r * 0.8, 0, r * 0.39],
      [0, r * 1.66, 0.19],
      [0, r * 2, 0.54],
    );
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        plate(
          g,
          j % 2 ? bronze : metal,
          r * 0.85 * s,
          -r * 0.434,
          j * 0.204,
          r * 0.52,
          0.43,
          -2 * s,
          0.22 * s,
        );
      if (i % 2 === 1)
        spike(
          g,
          metal,
          [r * 0.74 * s, r * 0.39, 0.093, r * 0.27],
          [r * 1.23 * s, r * 0.65, 0.276],
          [r * 1.58 * s, r * 0.87, 0.612],
        );
      if (i === 8) {
        const fin = surface(16, 6, (u, v) => [
          s *
            Math.sin(Math.PI * u) ** 0.71 *
            (0.54 + 0.11 * Math.sin(8 * u)) *
            v,
          0.118 + 0.082 * Math.sin(4 * u) - 0.129 * v,
          u * 1.425,
        ]);
        mesh(g, fin, membrane);
        sweep(
          g,
          bronze,
          [
            [0, 0.06, 0, 0.13],
            [s * 0.466, -0.01, 0.329, 0.051],
            [s * 0.425, -0.056, 0.854, 0.041],
            [0, 0.064, 1.425, 0.001],
          ],
          9,
          19,
        );
      }
    }
    if (i >= 7)
      for (const s of [-1, 1])
        spike(
          g,
          horn,
          [0, 0, 0, 0.12],
          [s * 0.23, 0.04, 0.36],
          [s * 0.43, 0.09, 0.76],
        );
    batch(g);
  }
  spike(parent, metal, [0, 0, 0.36, 0.21], [0, 0.16, 0.98], [0, 0.23, 1.72]);
  // Cranium, hooked snout, articulated lower jaw.
  sweep(
    head,
    hide,
    [
      [0, -0.11, -1.84, 0.012],
      [0, -0.023, -1.72, 0.238, 0.204],
      [0, 0.056, -1.37, 0.338, 0.244],
      [0, 0.09, -0.89, 0.36, 0.25],
      [0, 0.21, -0.32, 0.5, 0.41],
      [0, 0.18, 0.06, 0.585, 0.54],
      [0, 0.17, 0.44, 0.51, 0.45],
      [0, 0.13, 0.82, 0.06],
    ],
    26,
    42,
  );
  sweep(
    head,
    gum,
    [
      [0, -0.137, -1.74, 0.01],
      [0, -0.14, -1.52, 0.26, 0.062],
      [0, -0.12, -0.9, 0.36, 0.083],
      [0, -0.068, -0.31, 0.485, 0.14],
      [0, -0.1, 0.2, 0.06],
    ],
    16,
  );
  sweep(
    jaw,
    ridge,
    [
      [0, -0.046, -1.73, 0.01],
      [0, -0.108, -1.51, 0.25, 0.125],
      [0, -0.15, -0.91, 0.342, 0.14],
      [0, -0.13, -0.39, 0.414, 0.17],
      [0, -0.02, 0.01, 0.46, 0.23],
      [0, 0.03, 0.26, 0.04],
    ],
    22,
    24,
  );
  oval(jaw, gum, [0, -0.036, -0.89], [0.29, 0.086, 0.72]);
  const expression = face(head, jaw, type, M, spike);
  const energy = crests(head, body, type, glow, M, spike);
  for (let j = 0; j < 8; j++) {
    plate(
      head,
      j % 2 ? metal : ridge,
      0,
      0.242 + 0.41 * (j / 7) ** 2,
      -1.45 + j * 0.21,
      0.175 + j * 0.017,
      0.54,
      0,
      0,
      -0.25,
    );
    if (j % 2 === 0)
      spike(
        head,
        bronze,
        [0, 0.24 + 0.38 * (j / 7) ** 2, -1.46 + j * 0.21, 0.07],
        [0, 0.4 + 0.41 * (j / 7) ** 2, -1.36 + j * 0.21],
        [0, 0.51 + 0.43 * (j / 7) ** 2, -1.23 + j * 0.21],
      );
  }
  for (const s of [-1, 1]) {
    const pt = (x, y, z) => [x * s, y, z];
    sweep(
      head,
      ridge,
      [
        [...pt(0.24, 0.285, -0.935), 0.016],
        [...pt(0.399, 0.313, -0.635), 0.083, 0.058],
        [...pt(0.545, 0.442, -0.261), 0.146, 0.131],
        [...pt(0.68, 0.55, 0.125), 0.11, 0.13],
        [...pt(0.771, 0.694, 0.48), 0.006],
      ],
      12,
      19,
    );
    spike(
      head,
      bronze,
      [...pt(0.41, 0.386, -0.495), 0.049],
      pt(0.626, 0.5, -0.052),
      pt(0.81, 0.644, 0.333),
    );
    for (let j = 0; j < 5; j++) {
      const a = j * 0.164;
      plate(
        head,
        j % 2 ? ridge : metal,
        s * (0.434 + j * 0.041),
        0.037 + a * 0.22,
        -0.501 + a,
        0.184,
        0.62,
        -s * 1.32,
        0.234 * s,
        -0.29,
      );
      spike(
        head,
        j % 2 ? bronze : metal,
        [...pt(0.392 - a * 0.13, 0.332 - j * 0.118, -0.024), 0.151],
        pt(0.73, 0.468 - j * 0.17, 0.45),
        pt(1.03 - a * 0.27, 0.608 - j * 0.238, 1.145 - j * 0.103),
      );
    }
    for (let j = 0; j < 3; j++) {
      const x = 0.231 + j * 0.125,
        h = 0.431 - 0.114 * j,
        z = 0.184 + j * 0.197,
        L = type === 1 ? 1.83 : 1.49;
      spike(
        head,
        j === 0 ? horn : metal,
        [...pt(x, h, z), 0.227 - j * 0.031],
        pt(x + 0.312, h + 0.434, z + 0.72),
        pt(x + 0.39 + j * 0.152, h + L * (0.6 - 0.148 * j), z + L - j * 0.17),
        true,
      );
      for (let k = 0; k < 4; k++) {
        plate(
          head,
          k % 2 ? metal : ridge,
          s * (x + 0.011 * k),
          h + 0.126 + k * 0.073,
          z - 0.24 + k * 0.144,
          0.129,
          0.498,
          -s * 0.59,
          0.356 * s,
          -0.611,
        );
      }
      if (type === 2 || (j === 0 && type === 1))
        spike(
          head,
          horn,
          [...pt(x + 0.198, h + 0.242, z + 0.52), 0.091],
          pt(x + 0.43, h + 0.529, z + 0.625),
          pt(x + 0.61, h + 0.85, z + 0.765),
        );
    }
  }
  for (const part of [...head.children, ...jaw.children])
    if (part.isGroup && part !== jaw) {
      for (const detail of part.children) if (detail.isGroup) batch(detail);
      batch(part);
    }
  batch(head);
  batch(jaw);
  const legs = [],
    wings = [],
    ride = rider(body, type);
  for (const s of [-1, 1]) {
    for (const back of [false, true]) {
      const g = group(body, s * (back ? 0.54 : 0.74), 0, back ? 1.42 : -0.99);
      g.scale.x = s;
      legs.push({ g, back });
      const a = back ? -1 : 1;
      const leg = sweep(
        g,
        hide,
        [
          [0, 0.42, 0, 0.04],
          [0.065, 0.012, 0, 0.46],
          [0.234, -0.46, 0.13 * a, 0.397],
          [0.37, -0.899, 0.46 * a, 0.239],
          [0.42, -1.16, 0.25 * a, 0.247],
          [0.42, -1.61, -0.152 * a, 0.145],
          [0.42, -1.812, -0.3 * a, 0.181],
          [0.42, -1.889, -0.442 * a, 0.02],
        ],
        16,
        28,
      );
      sheathe(g, leg, M, 9, 8, 0.14, 0.81, 0.185, 0.447);
      talons(g, a, M, spike);
      batch(g);
    }
    const pivot = group(body, s * 0.65, 0.31, -0.73);
    pivot.scale.x = s;
    const wing = group(pivot);
    wings.push(wing);
    const palm = [3.437, 2.039, -1.644];
    const arm = sweep(
      wing,
      hide,
      [
        [-0.54, -0.1, 0.07, 0.15],
        [0, 0, 0, 0.411],
        [0.78, 0.542, 0.01, 0.32],
        [1.69, 0.857, 0.432, 0.205],
        [2.178, 1.198, -0.039, 0.222],
        [...palm, 0.178],
        [3.66, 2.093, -1.716, 0.02],
      ],
      16,
      30,
    );
    sheathe(wing, arm, M, 14, 7, 0.167, 0.847, 0.193, 0.537);
    const ribs = [
      [palm, [5.857, 1.78, -1.68], [8.08, 0.978, -1.036], [9.76, -0.24, -0.34]],
      [palm, [5.47, 1.47, -0.32], [7.52, 0.45, 1.18], [8.81, -1.306, 2.72]],
      [palm, [4.89, 1.187, 0.59], [5.84, 0.212, 2.436], [6.294, -1.103, 4.31]],
      [
        palm,
        [3.796, 1.248, 0.587],
        [3.826, 0.142, 2.65],
        [3.606, -0.913, 4.824],
      ],
      [palm, [2.56, 1.217, 0.03], [1.71, 0.344, 1.71], [1.26, -0.392, 3.624]],
      [palm, [1.69, 0.857, 0.432], [0.5, 0.13, 0.7], [-0.29, -0.479, 2.641]],
    ];
    const curves = ribs.map(
      (pts) => new T.CatmullRomCurve3(pts.map((p) => V(...p))),
    );
    for (let i = 0; i < 5; i++) {
      const tip = V(...ribs[i][3]);
      sweep(
        wing,
        i ? ridge : hide,
        ribs[i].map((p, k) => [...p, (i ? 0.1 : 0.17) * (1 - k * 0.295)]),
        10,
        20,
      );
      mesh(
        wing,
        surface(49, 27, (a, b) => {
          const p = curves[i].getPoint(a).lerp(curves[i + 1].getPoint(a), b);
          const billow = Math.sin(Math.PI * b) * a;
          p.y +=
            billow * (0.34 + 0.12 * Math.sin(a * 5)) +
            billow *
              0.023 *
              (Math.sin(b * 36 + a * 6) + Math.sin(b * 17 - a * 4));
          p.addScaledVector(
            V(...palm)
              .sub(p)
              .normalize(),
            billow * a * a * (i === 4 ? 0.35 : 1.12) +
              billow *
                Math.pow(a, 12) *
                (0.114 * Math.sin(b * 17) +
                  0.058 * Math.cos(b * 42 + i) +
                  0.047 * Math.cos(b * 69)),
          );
          return p.toArray();
        }),
        membrane,
      );
      const v = curves[i].getPoint(0.95);
      spike(
        wing,
        horn,
        [...v.toArray(), 0.044],
        tip.toArray(),
        tip.lerp(v, -0.51).toArray(),
      );
    }
    // webbing between elbow and armpit
    mesh(
      wing,
      surface(14, 10, (a, b) =>
        curves[5]
          .getPoint(0.333 + a * 0.667)
          .lerp(V(0, 0, 0), b)
          .toArray(),
      ),
      membrane,
    );
    fingers(wing, curves, M, spike);
    spike(
      wing,
      horn,
      [...palm, 0.184],
      [3.547, 2.54, -1.99],
      [3.772, 2.754, -2.53],
      true,
    );
    batch(wing);
  }
  batch(body);
  // All wing surfaces share the same bend field, including their spars and claws.
  const flutter = { value: 0 },
    bend = { value: 0 },
    fold = { value: 0 };
  const wingMaterials = new Map();
  wings.forEach((w) =>
    w.children.forEach((item) => {
      if (!wingMaterials.has(item.material)) {
        const m = item.material.clone();
        const isWeb = item.material === membrane;
        m.userData.movingWing = true;
        m.onBeforeCompile = (shader) => {
          shader.uniforms.flutter = flutter;
          shader.uniforms.bend = bend;
          shader.uniforms.fold = fold;
          shader.vertexShader =
            "uniform float flutter;uniform float bend;uniform float fold;\n" +
            shader.vertexShader
              .replace(
                "#include <beginnormal_vertex>",
                `
 #include <beginnormal_vertex>
 // Inverse transpose of the span-wise bend, for moving highlights.
 if(position.x>2.5){
 objectNormal.x=(objectNormal.x-objectNormal.y*(bend*(position.x-2.5)*.182-fold*.275)-objectNormal.z*fold*1.07)/(1.-fold*.74);
 }
 `,
              )
              .replace(
                "#include <begin_vertex>",
                `
 #include <begin_vertex>
 float reach=max(0.,position.x-2.5);
 transformed.y+=bend*reach*reach*.091;
 transformed.x-=reach*fold*.74;
 transformed.z+=reach*fold*1.07;
 transformed.y-=fold*reach*.275;
 ${isWeb ? "transformed.y+=flutter*sin(uv.y*3.14159265)*uv.x*uv.x*sin(uv.y*8.+uv.x*5.);" : ""}
 `,
              );
        };
        m.customProgramCacheKey = () => (isWeb ? "sailFlex" : "wingBend");
        wingMaterials.set(item.material, m);
      }
      item.material = wingMaterials.get(item.material);
    }),
  );
  function animate(
    t,
    f,
    breath,
    flight,
    bank = 0,
    phase = 4.42 * t,
    power = 1,
  ) {
    ride(t, bank, flight);
    expression(t, breath);
    energy(t, breath);
    const beat = flight ? Math.sin(phase) * power : Math.sin(t * 1.36);
    bend.value = flight ? -0.61 * Math.cos(phase) * power : beat * 0.12;
    flutter.value =
      (0.074 + Number(flight) * 0.173) *
      Math.sin(flight ? phase * 2 : t * 2.72);
    fold.value = f;
    for (const w of wings) {
      w.rotation.order = "YXZ";
      w.rotation.z =
        (flight ? 0.39 * beat + 0.045 : 0.253 + 0.076 * beat) * (1 - f) +
        0.344 * f;
      w.rotation.y = -0.31 * f;
      w.scale.z = 1 - 0.44 * f;
    }
    for (let i = 0; i < tail.length; i++) {
      tail[i].rotation.y = 0.11 * Math.sin(1.74 * t - i * 0.54) - bank * 0.08;
      tail[i].rotation.x =
        0.072 * Math.cos(2.28 * t - i * 0.56) + (i === 0 ? 0.28 : -0.044);
    }
    legs.forEach(
      ({ g, back }) =>
        (g.rotation.x =
          (flight ? (back ? -1.33 : -1.05) : back ? -0.55 : -0.13) +
          0.064 * beat),
    );
    head.rotation.y = breath ? 0 : 0.052 * Math.sin(1.4 * t);
    head.rotation.x = (flight ? -0.21 : -0.086) + 0.046 * beat;
    jaw.rotation.x = -0.069 - 0.38 * breath - 0.021 * (1 + beat);
    body.position.y = flight ? 0.12 * beat : 0.09 * beat;
  }
  return { root, head, animate, glow, type };
}
