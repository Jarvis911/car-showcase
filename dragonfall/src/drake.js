import { finControl, rudderLength } from "./skim";
import { cavity } from "./hide";
import { limb, spine, wingRig, animateRig } from "./rig";
import { rider } from "./rider";
import * as T from "three";
import { V, group, mesh, oval, sweep, batch, surface } from "./forge";

import { crests } from "./crests";
import { materials } from "./surfaces";
import { face, plate, mantle, talons, fingers, sheathe } from "./anatomy";
export function dragon(type) {
  const [scale, armor, band, bone, web, glow] = [
    [0x882a24, 0x491c1b, 0x995239, 0xb59777, 0x821928, 0xff5711],
    [0x81b2d4, 0x3e617d, 0xe0ecfa, 0x98eeff, 0x77cbf4, 0x44e7ff],
    [0x303342, 0x191827, 0x986432, 0xf9b953, 0x8c644a, 0xffba21],
  ][type];
  const root = group(),
    body = group(root),
    head = group(body, 0, 1.25, -3.66),
    jaw = group(head, 0, -0.18, 0.03);
  const M = materials(type, scale, armor, band, bone, web, glow);
  const { hide, metal, bronze, horn, ridge, membrane, gum, sail } = M;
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
      major ? 28 : m === M.ivory ? 14 : 9,
      major ? 55 : m === M.ivory ? 17 : 9,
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
      if (i % 2 === 1 || (type === 1 && i >= 4))
        spike(
          g,
          metal,
          [r * 0.74 * s, r * 0.39, 0.093, r * 0.27],
          [r * 1.23 * s, r * 0.65, 0.276],
          [
            r * [1.83, 2.15, 2.57][type] * s,
            r * [1.25, 1.86, 0.95][type],
            [0.612, 0.79, 0.56][type],
          ],
        );
      if (i === 8) {
        // A forked rudder, with three rays per side. The outer pair lead
        // the trailing edge and the central spine protects the webbing.
        const spread = [1.18, 0.82, 1.46][type];
        const blades = [
          [
            [0, 0.03, -0.14],
            [0.4, 0.03, 0.15],
            [0.71, 0.09, 0.54],
            [spread, type === 2 ? 0.44 : 0.18, [1.42, 1.81, 0.94][type]],
          ],
          [
            [0, 0.04, -0.07],
            [0.31, 0.015, 0.37],
            [0.46, 0.022, 0.87],
            [[0.51, 0.43, 0.82][type], 0.02, [1.18, 1.92, 1.62][type]],
          ],
          [
            [0, 0.06, 0.05],
            [0, 0.096, 0.47],
            [0, 0.13, 1.05],
            [0, 0.194, rudderLength[type]],
          ],
        ].map(
          (path) =>
            new T.CatmullRomCurve3(path.map(([x, y, z]) => V(s * x, y, z))),
        );
        for (let ray = 0; ray < 2; ray++) {
          mesh(
            g,
            surface(24, 13, (u, v) => {
              const p = blades[ray]
                .getPoint(u)
                .lerp(blades[ray + 1].getPoint(u), v);
              p.y += Math.sin(v * Math.PI) * u * 0.076;
              p.z -= Math.sin(v * Math.PI) * u ** 4 * (ray ? 0.34 : 0.29);
              return p.toArray();
            }),
            membrane,
          );
          sweep(
            g,
            ray ? ridge : bronze,
            Array.from({ length: 7 }, (_, q) => [
              ...blades[ray].getPoint(q / 6).toArray(),
              (0.082 - 0.027 * ray) * (1 - q / 7),
            ]),
            10,
            22,
          );
          const end = blades[ray].getPoint(1);
          spike(
            g,
            horn,
            [...blades[ray].getPoint(0.81).toArray(), 0.035],
            end.toArray(),
            end
              .clone()
              .addScaledVector(blades[ray].getTangent(1), 0.146)
              .toArray(),
          );
        }
      }
    }
    if (i >= 5)
      for (const s of [-1, 1])
        spike(
          g,
          horn,
          [0, 0, 0, 0.076],
          [s * 0.23, 0.04, 0.36],
          [s * (0.16 + 0.035 * i), 0.09, 0.71],
        );
    batch(g);
  }
  spike(parent, metal, [0, 0, 0.12, 0.137], [0, 0.124, 0.98], [0, 0.215, 1.98]);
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
      legs.push(limb(g, back));
    }
    const pivot = group(body, s * 0.65, 0.31, -0.73);
    pivot.scale.x = s;
    const wing = group(pivot);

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
    sheathe(wing, arm, M, 17, 8, 0.167, 0.847, 0.177, 0.479);
    // Separate deltoid and triceps bundles meet the wing elbow, with
    // a paired tendon that narrows into the wrist as the fingers sweep.
    for (const side of [-1, 1]) {
      sweep(
        wing,
        hide,
        [
          [-0.21, 0.014, 0.073, 0.061],
          [0.31, 0.216, 0.23 * side, 0.246, 0.286],
          [0.83, 0.48, 0.269 * side + 0.08, 0.243, 0.186],
          [1.4, 0.74, 0.34 + 0.18 * side, 0.136, 0.112],
          [1.72, 0.83, 0.429, 0.038],
        ],
        14,
        23,
        0.012,
      );
      sweep(
        wing,
        ridge,
        [
          [1.43, 0.77, 0.42 + 0.11 * side, 0.034],
          [1.86, 1.025, 0.36 + 0.118 * side, 0.105],
          [2.175, 1.26, 0.17 * side, 0.116],
          [2.93, 1.76, -0.81 + 0.141 * side, 0.084],
          [...palm, 0.032],
        ],
        11,
        22,
        0.009,
      );
    }
    // A staggered row of overlapping shields guards the shoulder.
    for (let j = 0; j < 15; j++) {
      const u = j / 14;
      plate(
        wing,
        j % 4 ? ridge : bronze,
        0.073 + u * 1.42,
        0.37 + 0.61 * u,
        0.13 + 0.4 * u * u,
        0.163 - 0.08 * u,
        0.54 - 0.21 * u,
        0.51,
        -0.53,
        -0.31,
      );
    }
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
    // Articulate the full outline, including the bony edge and wake markers,
    // from the same set of control points for each species.
    const outline = [
      [
        [10.03, -0.79, -1.15],
        [8.96, -1.04, 2.14],
        [6.64, -1.17, 4.67],
        [3.67, -0.63, 5.04],
        [1.28, -0.36, 3.74],
      ],
      [
        [11.22, 0.37, 1.54],
        [8.67, -0.33, 3.86],
        [5.82, -0.43, 4.91],
        [3.14, -0.5, 5.61],
        [1.15, -0.32, 4.13],
      ],
      [
        [9.28, -0.78, -1.46],
        [9.17, -1.62, 3.0],
        [7.02, -1.34, 5.37],
        [3.83, -0.98, 5.67],
        [1.34, -0.34, 4.1],
      ],
    ][type];
    for (const [j, tip] of outline.entries()) {
      const rib = ribs[j];
      const delta = V(...tip).sub(V(...rib[3]));
      for (const k of [1, 2])
        rib[k] = V(...rib[k])
          .addScaledVector(delta, k === 1 ? 0.13 : 0.48)
          .toArray();
      rib[3] = tip;
    }
    ribs[0][2][2] -= [1.2, 0.55, 0.81][type];
    const curves = ribs.map(
      (pts) => new T.CatmullRomCurve3(pts.map((p) => V(...p))),
    );
    // Keep the panel number through batching so both sides of each seam
    // follow the same digit, even when adjacent fingers overlap in a fold.
    function panel(i, geometry) {
      geometry.setAttribute(
        "panel",
        new T.Uint8BufferAttribute(
          new Uint8Array(geometry.attributes.position.count).fill(i),
          1,
        ),
      );
      mesh(wing, geometry, membrane);
    }
    for (let i = 0; i < 5; i++) {
      const tip = V(...ribs[i][3]);
      sweep(
        wing,
        i ? ridge : hide,
        ribs[i].map((p, k) => [...p, (i ? 0.1 : 0.17) * (1 - k * 0.295)]),
        10,
        20,
      );
      panel(
        i,
        surface(49, 40, (a, b) => {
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
            billow * a * a * (i === 4 ? 0.35 : [1.38, 0.88, 1.01][type]) +
              billow *
                Math.pow(a, 12) *
                (0.098 * Math.sin(b * 17 + i) +
                  0.25 *
                    Math.exp(
                      -(
                        ((b - 0.29 - 0.12 * Math.sin(17 * i + s)) / 0.036) **
                        2
                      ),
                    ) +
                  0.14 *
                    Math.exp(
                      -(
                        ((b - 0.71 - 0.083 * Math.cos(6 * i + s)) / 0.026) **
                        2
                      ),
                    ) +
                  0.058 * Math.cos(b * 42 + i) +
                  0.047 * Math.cos(b * 69)),
          );
          return p.toArray();
        }),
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
    panel(
      5,
      surface(32, 10, (a, b) =>
        curves[5]
          .getPoint((17 + a * 32) / 49)
          .lerp(V(0, 0, 0), b)
          .toArray(),
      ),
    );
    // Back-raked spurs along the radius and first finger.
    const count = [9, 6, 12][type];
    for (let j = 0; j < count; j++) {
      const a = 0.048 + (0.8 * j) / count,
        p = curves[0].getPoint(a);
      const size = (1 - a) * [0.58, 0.86, 0.49][type] * (j % 2 ? 0.61 : 1);
      spike(
        wing,
        j % 2 ? bronze : horn,
        [...p.toArray(), 0.096 * (1 - 0.63 * a)],
        [p.x + size * 0.29, p.y + 0.31 * size, p.z - 0.42 * size],
        [
          p.x + 0.96 * size,
          p.y + size * [0.59, 0.86, 0.28][type],
          p.z - size * 0.82,
        ],
      );
    }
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
    wings.push(wingRig(wing, curves, s));
  }
  batch(body);
  const neck = spine(body, head);
  cavity(root, M);
  // Only the silhouette needs to be drawn into the river.
  root.traverse((o) => {
    if (o.material === hide || o.material === membrane) o.layers.enable(1);
  });
  const animate = animateRig({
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
  });
  return {
    root,
    head,
    animate,
    glow,
    type,
    ignition: sail.ignition,
    fin: tail.at(-1),
    trailPoint: finControl(tail, type),
    tips: wings.map((w) => w.tip),
  };
}
