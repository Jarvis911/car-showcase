import * as T from "three";
import { mesh } from "./forge";

// Scatter low fans of sedge and broken shale where the flight corridor
// precludes full trees. Each slope has its own repeatable clump pattern.
export function riverbanks(ground, bed, center, shale, stone, clock) {
  const leaves = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  leaves.onBeforeCompile = (shader) => {
    shader.uniforms.sway = clock;
    shader.vertexShader =
      "uniform float sway;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      transformed.x+=color.g*(.41*sin(position.z*1.1+sway*2.)+.14*sin(position.x*2.+sway*3.));
    `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      diffuseColor.rgb*=mix(vec3(1.35,1.24,.94),vec3(.44,.58,.78),cloud)+bolt*.98;
    `,
    );
  };
  return (g, z) => {
    let seed = 913 + z * 19;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pos = [],
      colors = [],
      indices = [];
    for (let j = 0; j < 302; j++) {
      const d = z + 85 * r(),
        s = j % 2 ? 1 : -1;
      const x = center(d) + s * (10 + 14 * r());
      const y = ground(x, d);
      if (y < bed(d) - 0.14) continue;
      const size = 0.24 + r() ** 2 * 0.87;
      const straw = r() > 0.65;
      if (j % 9 === 0) {
        const length = 0.88 + r() * 2.01;
        const ledge = mesh(
          g,
          stone,
          shale,
          [x, y - 0.29, -d],
          [0.17 * r(), 0.42 * r(), s * 0.14],
        );
        ledge.scale.set(length, 0.32 + 0.58 * r(), length * (0.6 + r()));
      }
      for (let k = 0; k < 20; k++) {
        const a = k * 2.4 + j;
        const reach = 0.38 + r() * 1.28;
        const cx = x + Math.cos(a) * reach,
          cz = d + Math.sin(a) * reach;
        const cy = ground(cx, cz) - 0.085;
        const h = size * (0.58 + r() * 0.89);
        const dx = Math.cos(a) * h,
          dz = Math.sin(a) * h;
        const w = 0.026 + 0.065 * r();
        const light = 0.17 + 0.63 * r();
        const b = pos.length / 3;
        pos.push(
          cx - dz * w,
          cy,
          -cz + dx * w,
          cx + dz * w,
          cy,
          -cz - dx * w,
          cx + 0.36 * dx - dz * w * 0.73,
          cy + 0.71 * h,
          -cz + 0.36 * dz + dx * w * 0.73,
          cx + 0.36 * dx + dz * w * 0.73,
          cy + 0.71 * h,
          -cz + 0.36 * dz - dx * w * 0.73,
          cx + dx * 0.87,
          cy + h * 0.84,
          -cz + dz * 0.87,
        );
        for (const f of [0.06, 0.06, 0.48, 0.63, 1.2]) {
          const value = f * light;
          colors.push(
            (straw ? 0.36 : 0.109) * value,
            (straw ? 0.24 : 0.22) * value,
            0.055 * value,
          );
        }
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    mesh(g, geo, leaves);
  };
}
