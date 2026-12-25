import { finishGLSL } from "./finish.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Local dimensions in millimetres, crank parallel to Z. Cylinders point up by default.
export const tau = Math.PI * 2,
  X = [0, 0, -Math.PI / 2],
  Z = [Math.PI / 2, 0, 0],
  front = [0, 0, -1],
  up = [0, 1, 0];
const vec = (a) => new T.Vector3(...a);
const align = (axis) =>
  new T.Quaternion().setFromUnitVectors(vec(up), vec(axis).normalize());
export function finishes() {
  const finish = (color, metalness, roughness, grain = 0) => {
    const mat = new T.MeshStandardMaterial({ color, metalness, roughness });
    const kind =
      color === 0x171719 || color === 0x28292b || color === 0xb10917
        ? 5
        : color === 0xb7a18b || color === 0x755445
          ? 2
          : grain >= 0.22
            ? 4
            : metalness >= 0.75
              ? 1
              : 0;
    mat.userData.kind = kind;
    mat.customProgramCacheKey = () => "engine-surface";
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.finishType = { value: kind };
      shader.uniforms.grain = { value: grain };
      shader.vertexShader =
        "attribute vec2 braid; varying vec2 braidUV; attribute float cavity; varying float visibility; varying vec3 localPoint;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
   braidUV=braid;
      visibility=cavity; localPoint=position;`,
        );
      shader.fragmentShader =
        finishGLSL +
        "uniform float finishType; uniform float grain; varying float visibility; varying vec3 localPoint;\n" +
        shader.fragmentShader
          .replace(
            "#include <roughnessmap_fragment>",
            `#include <roughnessmap_fragment>
        float microHeight=machineFinish(localPoint,finishType,visibility,diffuseColor.rgb,roughnessFactor);
      `,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
  normal=toolingNormal(normal,-vViewPosition,microHeight);`,
          )
          .replace(
            "#include <opaque_fragment>",
            `outgoingLight *= visibility;
      #include <opaque_fragment>`,
          );
    };
    return mat;
  };
  return {
    ceramic: finish(0xeee9db, 0.03, 0.23),
    cast: finish(0xa19f99, 0.66, 0.49, 0.24),
    zinc: finish(0xc7c6bf, 0.76, 0.36, 0.15),
    alloy: finish(0x66676a, 0.76, 0.37, 0.13),
    steel: finish(0x93969a, 0.87, 0.25, 0.06),
    chrome: finish(0xd8d8d5, 0.92, 0.19),
    iron: finish(0x36373a, 0.65, 0.36, 0.12),
    black: finish(0x191a1d, 0.29, 0.35, 0.08),
    polymer: finish(0x28292b, 0.16, 0.48, 0.18),
    rubber: finish(0x171719, 0.02, 0.61, 0.1),
    void: finish(0x08080a, 0.05, 0.79),
    brass: finish(0xb69963, 0.82, 0.31),
    bronze: finish(0xa27a53, 0.84, 0.32, 0.1),
    copper: finish(0xb35a2a, 0.78, 0.28),
    exhaust: finish(0xb7a18b, 0.86, 0.31, 0.09),
    weld: finish(0x755445, 0.73, 0.36),
    blue: finish(0x4a5067, 0.8, 0.32),
    red: finish(0xb10917, 0.36, 0.36, 0.1),
    gold: finish(0xffb307, 0.24, 0.35),
    wire: finish(0xa2201b, 0.1, 0.44),
    teal: finish(0x236565, 0.12, 0.48),
  };
}

export function kit(parent, m) {
  const bins = new Map();
  function add(mat, g, p, rot) {
    if (rot)
      g.applyQuaternion(
        rot.isQuaternion
          ? rot
          : new T.Quaternion().setFromEuler(new T.Euler(...rot)),
      );
    g.translate(...p);
    if (!g.index)
      g.setIndex(
        Array.from({ length: g.attributes.position.count }, (_, i) => i),
      );
    // Preserve arc length and integer turns around the loom before batching
    // the tubes with the rest of the part. 0,0 denotes an unwrapped surface.
    const braid = new Float32Array(g.attributes.position.count * 2);
    if (mat === m.rubber && g.type === "TubeGeometry") {
      const { radius, path } = g.parameters;
      if (radius >= 3 && radius <= 12) {
        const length = path.getLength(),
          turns = 2 * Math.round(radius * 2.55);
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
          braid[2 * i] = 1 + length * uv.getX(i);
          braid[2 * i + 1] = turns * uv.getY(i);
        }
      }
    }
    g.setAttribute("braid", new T.BufferAttribute(braid, 2));
    g.deleteAttribute("uv");
    if (!bins.has(mat)) bins.set(mat, []);
    bins.get(mat).push(g);
  }
  const box = (mat, p, d, r = 0, rot) =>
    add(
      mat,
      r ? new RoundedBoxGeometry(...d, 1, r) : new T.BoxGeometry(...d),
      p,
      rot,
    );
  function cyl(mat, p, r, h, rot, n = 24, rTop = r) {
    add(mat, new T.CylinderGeometry(rTop, r, h, n), p, rot);
  }
  function ring(mat, p, r, t, axis = up, n = 32) {
    const q = new T.Quaternion().setFromUnitVectors(
      vec([0, 0, 1]),
      vec(axis).normalize(),
    );
    add(mat, new T.TorusGeometry(r, t, 6, n), p, q);
  }
  function pipe(mat, r, points, n = 16, sides = 10) {
    const curve = new T.CatmullRomCurve3(points.map(vec));
    add(mat, new T.TubeGeometry(curve, n, r, sides), [0, 0, 0]);
    return curve;
  }
  function band(mat, curve, t, r, length, n = 20) {
    cyl(
      mat,
      curve.getPointAt(t).toArray(),
      r,
      length,
      align(curve.getTangentAt(t).toArray()),
      n,
    );
  }
  function strut(mat, a, b, r, n = 12) {
    const v = vec(b).sub(vec(a));
    cyl(
      mat,
      vec(a).addScaledVector(v, 0.5).toArray(),
      r,
      v.length(),
      align(v.toArray()),
      n,
    );
  }
  function bolt(p, axis = up, r = 5, mat = m.zinc) {
    const at = (d) => p.map((x, i) => x + axis[i] * r * d),
      rot = align(axis);
    if (m.service) {
      // Seats stay on the casting. Socket heads are instanced after lighting.
      (parent.userData.seats ??= []).push({
        p,
        axis,
        r,
        color: mat.color.getHex(),
      });
      cyl(m.iron, at(0.012), r * 1.3, r * 0.06, rot, 16);
      cyl(m.void, at(0.048), r * 0.57, r * 0.03, rot, 14);
      return;
    }
    cyl(m.alloy, at(0.12), 1.35 * r, 0.28 * r, rot, 12);
    cyl(mat, at(0.65), r, 0.85 * r, rot, 6);
    cyl(m.iron, at(1.08), 0.49 * r, 0.04 * r, rot, 6);
  }
  // Bevelled profiles for the timing case, counterweights and casting webs.
  function plate(mat, points, p, depth, bevel = 1, rot) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    const g = new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
    });
    g.translate(0, 0, -depth / 2);
    add(mat, g, p, rot);
  }
  function finish() {
    for (const [mat, geos] of bins) {
      const geo = mergeGeometries(geos);
      geo.setAttribute(
        "cavity",
        new T.Uint8BufferAttribute(
          new Uint8Array(geo.attributes.position.count).fill(255),
          1,
          true,
        ),
      );
      parent.add(new T.Mesh(geo, mat));
      geos.forEach((g) => g.dispose());
    }
    bins.clear();
  }
  return { add, box, cyl, ring, pipe, band, bolt, strut, plate, finish };
}

// Vertex order matches the offline ray trace in scripts/bake-engine.py.
export function applyShading(parts, url) {
  const data = atob(url.split(",")[1]);
  let offset = 0;
  for (const part of parts)
    part.traverse((o) => {
      if (!o.isMesh) return;
      const values = o.geometry.attributes.cavity.array;
      for (let j = 0; j < values.length; j++)
        values[j] = data.charCodeAt(offset++);
    });
  if (offset !== data.length)
    console.warn("Mesh changed. Rebuild shading with scripts/bake-engine.py.");
}
