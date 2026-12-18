import * as T from "three";
import { group, mesh, mat, oval, sweep, batch, surface, V } from "./forge";

// Each lineage has its own crown profile, ear fans and responsive luminous markings.
export function crests(head, body, type, glow, M, spike) {
  const { ridge, metal, horn, membrane, bronze } = M;
  const crystal = mat(0xa9dfff, 0.36, 0.21, {
    flatShading: true,
    emissive: 0x187493,
    emissiveIntensity: 0.45,
  });
  const veins = mat(glow, 0.24, 0.42, {
    emissive: glow,
    emissiveIntensity: 0.16,
  });
  const ears = [];
  for (const s of [-1, 1]) {
    const fan = group(head, s * 0.466, 0.021, 0.169);
    fan.scale.x = s;
    ears.push(fan);
    const ribs = [];
    for (let k = 0; k < 5; k++) {
      const a = k * 0.293 - 0.53;
      const l =
        (type === 1 ? 1.16 : type === 0 ? 1.08 : 0.89) *
        (0.94 + 0.145 * Math.cos(k));
      const tip = V(
        l * (0.645 + 0.127 * Math.sin(k * 4)),
        l * Math.sin(a) * 1.28,
        l * Math.cos(a) * 0.91,
      );
      const knee = V(0.47, 0.53 * tip.y, 0.47);
      const path = new T.QuadraticBezierCurve3(
        V(0, 0.05 * k - 0.11, 0),
        knee,
        tip,
      );
      ribs.push(path);
      const coords = [0, 0.2, 0.57, 0.89, 1].map((q) => [
        ...path.getPoint(q).toArray(),
        0.082 * (1.01 - q),
      ]);
      sweep(fan, k % 2 === 0 ? bronze : metal, coords, 9, 14);
      const p = path.getPoint(0.84);
      spike(
        fan,
        horn,
        [...p.toArray(), 0.024],
        tip.toArray(),
        tip.clone().lerp(p, -0.34).toArray(),
      );
      if (k) {
        mesh(
          fan,
          surface(18, 10, (u, v) => {
            const p = path.getPoint(u).lerp(ribs[k - 1].getPoint(u), v);
            p.z -= 0.084 * Math.sin(v * Math.PI) * u ** 3;
            return p.toArray();
          }),
          membrane,
        );
      }
    }
    batch(fan);
    // Fine incandescent traces in the creases of the brow and behind the ear.
    for (let i = 0; i < 4; i++) {
      const y = 0.217 - 0.097 * i;
      sweep(
        head,
        veins,
        [
          [s * 0.503, y, -0.297, 0.001],
          [s * 0.559, y + 0.064, -0.168, 0.009],
          [s * 0.566, y + 0.04, -0.124, 0.014],
          [s * 0.608, y + 0.068, -0.052, 0.006],
          [s * 0.617, y + 0.057, 0.165, 0.001],
        ],
        6,
        11,
      );
    }
    for (let i = 0; i < 6; i++) {
      const u = i / 5,
        x = 0.26 + 0.22 * u,
        y = 0.471 + 0.071 * Math.cos(i),
        z = 0.044 + 0.527 * u;
      if (type === 1) {
        for (let j = 0; j < 2; j++) {
          const len = 0.51 + 0.47 * Math.sin(i * 2.8 + j) ** 2;
          const p = V(s * x, y, z),
            q = V(
              s * (0.44 + 0.175 * j + 0.21 * u),
              y + len * (1 - u * 0.51),
              z + len * (0.42 + j * 0.19),
            );
          const prism = mesh(
            head,
            new T.OctahedronGeometry(1),
            j ? crystal : horn,
            p.clone().lerp(q, 0.43).toArray(),
          );
          prism.scale.set(0.107, p.distanceTo(q) * 0.58, 0.145);
          prism.quaternion.setFromUnitVectors(V(0, 1, 0), q.sub(p).normalize());
        }
      } else if (type === 2) {
        spike(
          head,
          horn,
          [s * x, y, z, 0.086],
          [s * (x + 0.36), y + 0.354, z + 0.239],
          [s * (x + 0.565), y + 0.59 + 0.31 * Math.sin(i), z + 0.655],
          true,
        );
      } else {
        spike(
          head,
          metal,
          [s * x, y, z, 0.101],
          [s * (x + 0.111), y + 0.291, z + 0.179],
          [s * (x + 0.214), y + 0.401 + 0.151 * Math.sin(i), z + 0.401],
        );
      }
    }
    // Luminous flecks under each raised nape scute.
    for (let j = 0; j < 8; j++) {
      const z = -3.04 + j * 0.202,
        y = 1.11 - 0.124 * j,
        w = 0.49 + j * 0.027;
      for (let k = 0; k < 3; k++)
        oval(
          body,
          veins,
          [s * w * (1 - 0.044 * k), y + 0.117 * k, z + 0.08 * k],
          [0.025, 0.026, 0.068],
          [0.32, 0, 0],
          8,
        );
    }
  }
  return (time, power, flight, bank) => {
    veins.emissiveIntensity = 0.16 + 0.112 * Math.sin(time * 2.9) + power * 2.6;
    ears.forEach((ear, j) => {
      ear.rotation.y =
        (j ? 1 : -1) *
        (0.167 +
          0.177 * power +
          0.056 * Math.sin(time * 1.64 + j * 0.51) -
          (flight ? 0.19 : 0) +
          0.065 * bank);
      ear.rotation.x =
        0.037 * Math.sin(time * 2.67 + j) +
        0.14 * Math.exp(-((((time % 7.12) - 2.18 - j * 0.19) / 0.152) ** 2));
    });
  };
}
