import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { group, mesh, oval, surface, sweep, V, lerp } from "./forge";
import { waterLevel, waterCenter } from "./skim";
import { ease } from "./route";

// A red-crowned crane in flight. Use one mesh for the flock, including
// the long primary feathers, the tucked legs and the red cap.
function crane() {
  const bird = group();
  const snow = new T.MeshBasicMaterial({ color: 0xfff5dc }),
    shade = new T.MeshBasicMaterial({ color: 0xc9d4d6 }),
    ink = new T.MeshBasicMaterial({ color: 0x202331 });
  sweep(
    bird,
    snow,
    [
      [0, 0, -0.34, 0.02],
      [0, 0.02, -0.17, 0.127, 0.124],
      [0, 0, 0.065, 0.157, 0.128],
      [0, 0.02, 0.36, 0.09, 0.07],
      [0, 0.068, 0.56, 0.012],
    ],
    14,
    20,
  );
  sweep(
    bird,
    ink,
    [
      [0, 0.01, -0.24, 0.066],
      [0, 0.04, -0.41, 0.045],
      [0, 0.064, -0.69, 0.033],
      [0, 0.075, -0.81, 0.043],
    ],
    9,
    16,
  );
  oval(bird, snow, [0, 0.082, -0.834], [0.058, 0.057, 0.108]);
  oval(
    bird,
    new T.MeshBasicMaterial({ color: 0xe1381b }),
    [0, 0.132, -0.857],
    [0.046, 0.022, 0.064],
  );
  sweep(
    bird,
    new T.MeshBasicMaterial({ color: 0xc29251 }),
    [
      [0, 0.083, -0.909, 0.026],
      [0, 0.078, -0.987, 0.021],
      [0, 0.06, -1.135, 0.001],
    ],
    6,
    8,
  );
  for (const s of [-1, 1]) {
    oval(bird, ink, [s * 0.052, 0.093, -0.873], [0.009, 0.009, 0.014]);
    sweep(
      bird,
      ink,
      [
        [s * 0.058, -0.045, 0.22, 0.027],
        [s * 0.061, -0.073, 0.59, 0.014],
        [s * 0.081, -0.077, 0.98, 0.011],
        [s * 0.089, -0.059, 1.09, 0.005],
      ],
      5,
      8,
    );
    // Coverts on the leading edge, then separated flight feathers.
    mesh(
      bird,
      surface(26, 6, (u, v) => [
        s * (0.088 + 1.05 * u),
        0.052 + 0.066 * Math.sin(v * Math.PI),
        -0.19 -
          0.061 * Math.sin(u * Math.PI) +
          0.23 * u ** 5 +
          v * (0.41 - 0.22 * u ** 4),
      ]),
      snow,
    );
    for (let i = 0; i < 22; i++) {
      const a = i / 21,
        outer = ease(0.56, 1, a);
      mesh(
        bird,
        surface(6, 3, (u, v) => {
          const width = 0.056 * (1 - 0.88 * u ** 3) * (2 * v - 1);
          return [
            s *
              (0.09 +
                0.942 * a +
                u * (0.052 + 0.348 * outer) +
                width * (1 - 0.9 * outer)),
            0.09 +
              0.028 * Math.sin(v * Math.PI) -
              u * u * (0.067 + 0.02 * Math.sin(i)),
            -0.033 +
              0.124 * a ** 4 +
              (0.43 + 0.066 * Math.sin(a * 3) - 0.4 * outer) * u -
              width * outer,
          ];
        }),
        i < 11 ? ink : i % 3 === 0 ? shade : snow,
      );
    }
  }
  const pieces = bird.children.map((o) => {
    const geo = o.geometry;
    const rgb = [],
      c = o.material.color;
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const light = 0.55 + 0.44 * ease(-0.12, 0.11, pos.getY(i));
      rgb.push(light * c.r, light * c.g, light * c.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    o.updateMatrix();
    return geo.applyMatrix4(o.matrix);
  });
  for (const material of new Set(bird.children.map((o) => o.material)))
    material.dispose();
  return mergeGeometries(pieces);
}

export function cranes(parent, clock) {
  const geo = crane();
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    shader.vertexShader =
      "uniform float clock;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float id=float(gl_InstanceID);
      float beat=clock*(10.1+1.4*sin(id*24.))+id*2.36;
      float span=max(0.,abs(position.x)-.127);
      float wing=sin(beat-.87*span-.44*position.z);
      float flex=cos(beat-.84*span);
      float angle=wing*.81+.22+.35*flex*smoothstep(.45,1.1,span);
      transformed.y+=sin(angle)*span-.049*sin(beat);
      transformed.x+=sign(position.x)*span*(cos(angle)-1.);
      transformed.z+=span*.062*(flex+.68);
    `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      diffuseColor.rgb*=mix(vec3(1.18,1.07,1.),vec3(.44,.6,.78),cloud)+bolt*vec3(.35,.68,1.);
    `,
    );
  };
  const flock = new T.InstancedMesh(geo, mat, 13);
  flock.layers.enable(1);
  flock.name = "Cranes";
  flock.frustumCulled = false;
  flock.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(flock);
  const pose = new T.Object3D(),
    sample = V(),
    next = V();
  function position(i, d, x, out) {
    const sign = i % 2 ? -1 : 1;
    const start = 634 + (i % 4) * 9 + 12 * Math.sin(i * 7.41);
    const age = Math.max(0, d - (start - 70 - i * 1.3));
    const flight = ease(0, 66, age);
    const dist = start + 0.32 * age * ease(-43, 76, age);
    const avoid = ease(-57, 6, d - dist);
    const reach = 1.3 + (i % 5) * 0.89 + Math.sin(i + age * 0.067) * 1.03;
    const away = lerp(
      waterCenter(dist) + sign * reach,
      x + sign * (11.7 + 2.2 * Math.sin(i)),
      avoid,
    );
    const climb =
      0.94 +
      flight * (3.8 + (i % 4)) +
      avoid * (5.4 + 2.3 * Math.sin(i * 5.2)) +
      Math.max(0, d - dist) * 0.25;
    return out.set(away, waterLevel(dist) + climb, -dist);
  }
  return (d, x) => {
    flock.visible = d > 492 && d < 802;
    if (!flock.visible) return;
    for (let i = 0; i < flock.count; i++) {
      position(i, d, x, sample);
      position(i, d + 1, x, next);
      pose.position.copy(sample);
      const turn = Math.atan2(
        next.x - sample.x,
        Math.max(0.19, sample.z - next.z),
      );
      pose.rotation.set(0.16 + 0.09 * Math.sin(i), -turn, -0.39 * turn, "YXZ");
      pose.scale.setScalar(
        (1.03 + 0.13 * Math.cos(i * 12.1)) * ease(492, 526, d),
      );
      pose.updateMatrix();
      flock.setMatrixAt(i, pose.matrix);
    }
    flock.instanceMatrix.needsUpdate = true;
  };
}
