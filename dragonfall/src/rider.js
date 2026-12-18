import * as T from "three";
import { group, oval, mat, mesh, sweep, batch, surface } from "./forge";
export function rider(body, type) {
  const saddle = group(body, 0, 1.03, -0.56);
  const gold = mat(0xfccd77, 0.72, 0.32),
    steel = mat(0x404452, 0.74, 0.36),
    leather = mat(0x381c18, 0.1, 0.7);
  const cloth = mat([0x1d354e, 0x762344, 0x69311d][type], 0.21, 0.6, {
    side: T.DoubleSide,
  });
  // Embroider a split diamond and a narrow border in the moving fabric's UVs.
  cloth.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 silk;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n silk=uv;",
      );
    shader.fragmentShader =
      "varying vec2 silk;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 st=abs(silk-vec2(.56,.5));
      float edge=min(min(silk.x,1.-silk.x),.5-st.y);
      float diamond=dot(st,vec2(.91,1.));
      float goldThread=min(abs(edge-.056),min(abs(diamond-.214),abs(diamond-.123)));
      float line=1.-smoothstep(.007,.011+min(.022,fwidth(goldThread)),goldThread);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.49,.11),line);
    `,
      );
  };
  oval(saddle, leather, [0, 0, 0.04], [0.59, 0.205, 0.71]);
  oval(saddle, steel, [0, 0.044, 0.396], [0.55, 0.31, 0.18]);
  const knight = group(saddle, 0, 0.216, 0.071);
  sweep(knight, steel, [
    [0, -0.14, 0, 0.17],
    [0, 0.083, 0, 0.27, 0.219],
    [0, 0.47, -0.035, 0.32, 0.193],
    [0, 0.715, -0.091, 0.371, 0.247],
    [0, 0.822, -0.106, 0.152],
    [0, 0.911, -0.1, 0.108],
  ]);
  for (let j = 0; j < 4; j++)
    oval(
      knight,
      j === 1 ? gold : leather,
      [0, 0.14 + j * 0.063, -0.02],
      [0.283, 0.074, 0.229],
    );
  oval(knight, steel, [0, 1.04, -0.147], [0.21, 0.264, 0.244]);
  for (const y of [0.964, 1.123])
    oval(knight, gold, [0, y, -0.147], [0.221, 0.036, 0.253]);
  sweep(knight, gold, [
    [0, 1.111, -0.339, 0.051],
    [0, 1.306, -0.188, 0.067],
    [0, 1.309, 0.028, 0.043],
    [0, 1.194, 0.168, 0.01],
  ]);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      oval(
        knight,
        gold,
        [
          s * (0.297 + 0.061 * Math.sin(j * 0.71)),
          0.753 - 0.018 * j,
          -0.31 + 0.093 * j,
        ],
        [0.029, 0.029, 0.029],
      );
    }
    oval(knight, gold, [s * 0.21, 1.042, -0.127], [0.033, 0.077, 0.066]);
    oval(knight, leather, [s * 0.23, 1.042, -0.127], [0.02, 0.046, 0.043]);
    sweep(knight, leather, [
      [s * 0.099, 0.05, 0, 0.141],
      [s * 0.416, 0.023, -0.279, 0.187],
      [s * 0.596, -0.216, -0.307, 0.128],
      [s * 0.79, -0.535, -0.031, 0.114],
      [s * 0.836, -0.644, -0.169, 0.095],
      [s * 0.84, -0.679, -0.351, 0.019],
    ]);
    sweep(knight, steel, [
      [s * 0.228, 0.701, -0.14, 0.126],
      [s * 0.445, 0.384, -0.141, 0.111],
      [s * 0.384, 0.233, -0.476, 0.134],
      [s * 0.319, 0.225, -0.681, 0.072],
    ]);
    oval(knight, leather, [s * 0.321, 0.225, -0.653], [0.085, 0.098, 0.103]);
    for (let j = 0; j < 3; j++)
      oval(
        knight,
        j === 1 ? gold : steel,
        [s * (0.317 + 0.034 * j), 0.691 - 0.079 * j, -0.094],
        [0.193, 0.122, 0.253],
        [0, 0, -s * 0.4],
      );
    sweep(
      saddle,
      leather,
      [
        [s * 0.319, 0.49, -0.592, 0.021],
        [s * 0.426, 0.221, -1.084, 0.022],
        [s * 0.526, 0.331, -1.85, 0.022],
        [s * 0.473, 0.19, -2.43, 0.025],
      ],
      6,
    );
  }
  const cape = mesh(
    knight,
    surface(24, 12, (a, b) => [
      (b - 0.5) * (0.6 + a * 0.39),
      0.779 - 0.417 * a + 0.079 * Math.cos(b * 21) * a,
      -0.065 + a * (1.48 - 0.35 * Math.abs(b - 0.5)),
    ]),
    cloth,
  );
  knight.remove(cape);
  batch(knight);
  knight.add(cape);
  batch(saddle);
  const { position, uv } = cape.geometry.attributes;
  const rest = position.array.slice();
  return (time, bank, flight, phase, effort, pitch, flinch) => {
    saddle.visible = flight;
    if (!flight) return;
    knight.rotation.set(
      -0.24 -
        0.29 * flinch +
        0.044 * Math.cos(phase - 0.54) * effort +
        0.24 * pitch,
      -0.14 * bank,
      -0.29 * bank,
    );
    // Keep the collar fixed. Lift and deflect the hem in the wake.
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      const wave =
        Math.sin(7 * u - time * 10 + v * 0.91) * 0.096 +
        Math.cos(u * 15 - time * 13 + v * 4) * 0.041;
      position.setXYZ(
        i,
        rest[3 * i] +
          u * u * (0.29 * bank + 0.063 * Math.sin(8 * u - time * 6)),
        rest[3 * i + 1] +
          u * (0.27 + 0.21 * flinch + wave + 0.069 * Math.sin(phase - 4 * u)),
        rest[3 * i + 2] - 0.047 * u * Math.cos(v * 9 + time * 7),
      );
    }
    position.needsUpdate = true;
    cape.geometry.computeVertexNormals();
  };
}
