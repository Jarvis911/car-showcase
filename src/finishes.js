import * as T from "three";

// One millimetre-scale tile per finish. Mipmaps filter fine fibres and threads
// to their average colour before they get smaller than a screen pixel.
function tile(kind) {
  const n = 256,
    data = new Uint8Array(n * n * 4);
  let seed = 223;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = x / 16,
        b = y / 16;
      const across = (Math.floor(a) + Math.floor(b)) % 4 < 2;
      const u = across ? a : b,
        v = across ? b : a;
      const curve = Math.sin(Math.PI * (u % 1));
      const fuzz = random() - 0.5;
      let value;
      if (kind === "carbon") {
        const tow = 0.62 + 0.38 * curve;
        const yarn =
          0.92 +
          0.08 * Math.sin(12 * Math.PI * u + Math.sin(Math.PI * v) * 0.42);
        value = (across ? 200 : 104) * tow * yarn + fuzz * 12;
      } else if (kind === "cloth") {
        value =
          145 +
          fuzz * 85 -
          80 * (Math.hypot((a % 1) - 0.5, (b % 1) - 0.5) < 0.22 ? 1 : 0);
      } else {
        const nap =
          Math.sin(((x + 2 * y) * Math.PI) / 8) +
          Math.cos(((x - y) * Math.PI) / 16);
        value = 132 + nap * 6 + fuzz * 178;
      }
      const index = (x + y * n) * 4;
      data[index] = data[index + 1] = data[index + 2] = value;
      data[index + 3] = 255;
    }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

function fabric(meshes, ids, kind, period, color, metal, roughness) {
  const pattern = tile(kind);
  for (const i of ids) {
    const mesh = meshes[i];
    const base = mesh.material;
    const mat = (mesh.material = base.clone());
    if (color) mat.color.set(color);
    mat.metalness = metal;
    mat.roughness = roughness;
    mat.customProgramCacheKey = () => "micro-" + kind;
    mat.onBeforeCompile = (shader) => {
      base.onBeforeCompile(shader);
      shader.uniforms.pattern = { value: pattern };
      shader.uniforms.repeats = { value: mesh.scale.x / period };
      shader.vertexShader =
        "uniform float repeats; varying vec3 weavePoint; varying vec3 weaveNormal;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
          #include <begin_vertex>
          weavePoint=position*repeats;
          weaveNormal=normal;
        `,
        );
      shader.fragmentShader =
        "uniform sampler2D pattern; varying vec3 weavePoint; varying vec3 weaveNormal;\n" +
        shader.fragmentShader.replace(
          "#include <roughnessmap_fragment>",
          `
        #include <roughnessmap_fragment>
        vec3 w=pow(abs(weaveNormal),vec3(6.));
        w/=max(dot(w,vec3(1.)),.001);
        float grain=dot(w,vec3(texture2D(pattern,weavePoint.zy).r,
          texture2D(pattern,weavePoint.xz).r,texture2D(pattern,weavePoint.xy).r))-.51;
        diffuseColor.rgb*=1.+grain*${kind === "carbon" ? "1.65" : "1.13"};
        roughnessFactor=clamp(roughnessFactor-grain*.29,.13,1.);
        `,
        );
    };
  }
}

// Most upholstery strips have factory seam UVs. The steering seam lost its UVs
// in compression, so recover thread length from arc length around the hub.
function rimUV(mesh) {
  const geo = mesh.geometry.index
    ? mesh.geometry.toNonIndexed()
    : mesh.geometry;
  const pos = geo.attributes.position;
  const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2);
  const point = new T.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    const corners = [];
    for (let j = i; j < i + 3; j++) {
      point.fromBufferAttribute(pos, j).applyMatrix4(mesh.matrix);
      corners.push({ angle: Math.atan2(point.x, point.y), z: point.z });
    }
    const low = Math.min(...corners.map((c) => c.z)),
      high = Math.max(...corners.map((c) => c.z));
    for (const [j, p] of corners.entries()) {
      const delta = p.angle - corners[0].angle;
      const a = corners[0].angle + Math.atan2(Math.sin(delta), Math.cos(delta));
      uv.setXY(i + j, (a * 88) / (Math.PI * 2), p.z > (high + low) / 2 ? 1 : 0);
    }
  }
  geo.setAttribute("uv", uv);
  mesh.geometry = geo;
}
function seams(cross) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d");
  c.fillStyle = "#19191c";
  c.fillRect(0, 0, 128, 128);
  c.lineCap = "round";
  function thread(x1, y1, x2, y2) {
    for (const [dy, width, color] of [
      [3, 18, "#07070a"],
      [0, 13, "#a3071a"],
      [-2, 8, "#ef2138"],
      [-4, 2, "#ff8d85"],
    ]) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(x1, y1 + dy);
      c.lineTo(x2, y2 + dy);
      c.stroke();
    }
  }
  if (cross) {
    for (const x of [-64, 0, 64, 128]) {
      thread(x, 17, x + 64, 111);
      thread(x, 111, x + 64, 17);
    }
  } else {
    thread(18, 44, 110, 44);
    thread(18, 84, 110, 84);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.anisotropy = 8;
  return new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    roughness: 0.77,
  });
}
export function finishes(meshes) {
  fabric(
    meshes,
    [0, 1, 4, 145, 187, 198],
    "carbon",
    0.039,
    0x393c42,
    0.55,
    0.285,
  );
  fabric(
    meshes,
    [139, 160, 193, 204, 234, 243],
    "suede",
    0.069,
    null,
    0.015,
    0.86,
  );
  fabric(meshes, [235, 244], "cloth", 0.068, 0xa80d21, 0.03, 0.81);
  rimUV(meshes[138]);
  meshes[138].material = seams(true);
  const row = seams(false);
  for (const i of [150, 184, 195, 233, 242]) meshes[i].material = row;
}
