import * as T from "three";
import { V, mesh, tau } from "./forge";
import { east, height } from "./route";

// Translucent-looking clusters with a shaded underside and backlit tips.
// Separate seed from the cliffs so vegetation edits never move the route.
function spray(random) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  for (let i = 0; i < 57; i++) {
    const a = i * 2.4,
      r = Math.sqrt(random()) * 175;
    const x = 256 + Math.sin(a) * r,
      y = 256 + Math.cos(a) * r * 0.77;
    ctx.strokeStyle = "#664937";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(256, 413);
    ctx.quadraticCurveTo(x, 337, x, y);
    ctx.stroke();
    for (let k = 0; k < 96; k++) {
      const u = k * 2.4,
        d = Math.sqrt(random()) * 63;
      ctx.save();
      ctx.translate(x + d * Math.cos(u), y + d * Math.sin(u));
      ctx.rotate(u + 0.8 * random());
      const size = 2.9 + random() * 8.4;
      // Leave holes between the outer sprays so silhouettes break up
      // into individual twigs even when the leaves occupy only a few pixels.
      ctx.globalAlpha = i % 3 === 0 ? 0.18 : 1;
      const lum =
        0.34 + 0.33 * random() + 0.47 * (1 - y / 512) - 0.15 * Math.sin(u);
      ctx.fillStyle =
        "rgb(" +
        [283, 246, 218].map((c) => Math.round(c * lum)).join(",") +
        ")";
      ctx.beginPath();
      for (let j = 0; j < 10; j++) {
        const l = size * (j % 2 ? 0.33 : 0.76 + 0.38 * random());
        ctx.lineTo(Math.cos((j * tau) / 10) * l, Math.sin((j * tau) / 10) * l);
      }
      ctx.fill();
      ctx.restore();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function maples(ground, clock, rider) {
  let seed = 87513;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Independent seeds let us refine the leaf texture without reseeding groves.
  const foliage = new T.MeshBasicMaterial({
    map: spray(rand),
    alphaTest: 0.38,
    side: T.DoubleSide,
    vertexColors: true,
  });
  seed = 1962720130;
  const bark = new T.MeshBasicMaterial({ vertexColors: true });
  foliage.onBeforeCompile = (shader) => {
    shader.uniforms.time = clock;
    shader.uniforms.rider = rider;
    shader.vertexShader =
      "uniform float time; uniform vec3 rider;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      vec3 offset=position-rider;
      float wash=exp(-.005*dot(offset.xy,offset.xy))*smoothstep(-6.,5.,offset.z)*(1.-smoothstep(8.,36.,offset.z));
      float breeze=.17*sin(time*2.2+position.z*.27)+.054*cos(time*4.+position.x*.88);
      transformed.x+=uv.y*(breeze+wash*sign(offset.x));
      transformed.y+=uv.y*(.32*breeze-.6*wash);
    `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      diffuseColor.rgb*=mix(vec3(1.27,1.11,.96),vec3(.46,.58,.89),cloud)+bolt*vec3(.56,.91,1.32);
    `,
    );
  };
  function plant(g, z) {
    const stems = [],
      stemsColor = [],
      trunks = [],
      pos = [],
      color = [],
      uv = [],
      faces = [];
    function branch(a, b, w, end) {
      const base = stems.length / 3;
      const axis = b.clone().sub(a).normalize(),
        right = V(0, 0, 1).cross(axis).normalize(),
        up = axis.cross(right);
      for (let i = 0; i < 6; i++) {
        const angle = (tau * i) / 6;
        const dir = right
          .clone()
          .multiplyScalar(Math.cos(angle))
          .addScaledVector(up, Math.sin(angle));
        const brightness = 0.57 + 0.32 * dir.y - 0.24 * dir.z;
        for (const [origin, width] of [
          [a, w],
          [b, end],
        ]) {
          stems.push(...origin.clone().addScaledVector(dir, width).toArray());
          stemsColor.push(
            0.101 * brightness,
            0.062 * brightness,
            0.045 * brightness,
          );
        }
        const j = base + 2 * i,
          k = base + 2 * ((i + 1) % 6);
        trunks.push(j, k, k + 1, j, k + 1, j + 1);
      }
    }
    function bunch(p, size, shade, angle) {
      const cos = Math.cos(angle),
        sin = Math.sin(angle),
        tilt = rand() - 0.35;
      const base = pos.length / 3;
      for (const v of [-1, 1])
        for (const u of [-1, 1]) {
          pos.push(
            p.x + size * (cos * u + sin * v * tilt),
            p.y + size * (v * 0.62 + 0.15 * u * sin),
            p.z + size * (sin * u - cos * v * tilt),
          );
          uv.push(0.5 + 0.5 * u, 0.5 + 0.5 * v);
          const c = shade.clone().multiplyScalar(v === 1 ? 1.57 : 0.25);
          color.push(c.r, c.g, c.b);
        }
      faces.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
    // Irregular groves, with shorter saplings at the water's edge.
    for (const side of [-1, 1])
      for (let group = 0; group < 4; group++) {
        const d = z + 5 + rand() * 74;
        const base = new T.Color(
          [0xbf4016, 0xd6791d, 0xce5513, 0xd39427, 0x9a3119, 0x788240][
            Math.floor(rand() * 6)
          ],
        );
        for (let n = 0; n < 5; n++) {
          const depth = d + rand() * 13 - 6;
          const offset = n === 0 ? 26 + rand() * 4 : 14 + rand() * 11;
          const x = east(depth) + side * offset,
            y = ground(x, depth);
          const h = Math.min(
            n === 0 ? 12 + rand() * 7 : 2.5 + rand() * 8,
            offset < 23 ? height(depth) - y - 8 : 17,
          );
          if (h < 1.2 || y < -133.2) continue;
          const root = V(x, y - 0.6, -depth);
          const fork = V(
            x - side * h * 0.07,
            y + 0.36 * h,
            -depth + rand() * 0.7,
          );
          const crook = root.clone().lerp(fork, 0.57);
          crook.x += Math.sin(depth * 3.71) * h * 0.047;
          branch(root, crook, h * 0.026, h * 0.018);
          branch(crook, fork, h * 0.018, h * 0.014);
          for (let i = 0; i < 5; i++) {
            const angle = i * 2.4 + depth;
            const end = root
              .clone()
              .add(
                V(
                  Math.cos(angle) * h * 0.124,
                  0.5,
                  Math.sin(angle) * h * 0.124,
                ),
              );
            end.y = ground(end.x, -end.z) - 0.04;
            branch(root.clone().lerp(crook, 0.44), end, 0.018 * h, 0.002 * h);
          }
          const shade = base.clone().multiplyScalar(0.47 + 0.54 * rand());
          for (let k = 0; k < 9; k++) {
            const a = k * 2.4 + depth,
              span = h * (0.34 - 0.035 * k) * (0.65 + rand() * 0.6);
            const tip = fork
              .clone()
              .add(
                V(
                  span * Math.sin(a),
                  h * (0.16 + 0.058 * k + 0.091 * rand()),
                  span * Math.cos(a),
                ),
              );
            const joint = fork.clone().lerp(tip, 0.53);
            joint.y -= 0.07 * h;
            branch(fork, joint, 0.012 * h, 0.007 * h);
            branch(joint, tip, 0.007 * h, 0.002 * h);
            for (let m = 0; m < 5; m++) {
              const p = tip
                .clone()
                .add(
                  V(
                    rand() - 0.5,
                    rand() * 0.52 - 0.26,
                    rand() - 0.5,
                  ).multiplyScalar(0.275 * h),
                );
              bunch(
                p,
                h * (0.13 + 0.12 * rand()),
                shade.clone().multiplyScalar(0.22 + 0.099 * k + 0.27 * rand()),
                a + m * 2.4,
              );
            }
          }
        }
      }
    for (const [xyz, rgb, index, mat] of [
      [stems, stemsColor, trunks, bark],
      [pos, color, faces, foliage],
    ]) {
      if (!xyz.length) continue;
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
      geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
      if (mat === foliage)
        geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geo.setIndex(index);
      mesh(g, geo, mat);
    }
  }
  return { plant, foliage, bark };
}

// Folded maple leaves in the air above each grove. The shaft of the
// wing wake pushes them apart as they tumble past the chase camera.
export function leafDrift(clock, rider) {
  const mat = new T.ShaderMaterial({
    uniforms: { clock, rider },
    side: T.DoubleSide,
    vertexShader: `
      uniform float clock;
      uniform vec3 rider;
      attribute vec3 seed;
      attribute vec2 blade;
      varying vec3 pigment;
      void main(){
        float cycle=fract(seed.x+clock*(.102+.053*seed.z));
        float a=seed.z*28.+clock*(2.+seed.y*3.);
        vec3 p=position;
        p.y+=18.*(1.-cycle)+1.45*sin(a*.73);
        p.x+=4.4*sin(a*.48)+.55*cos(a*1.24);
        p.z+=2.4*cos(.75*a);
        vec3 offset=p-rider;
        float wake=exp(-.009*dot(offset.xy,offset.xy))*smoothstep(-5.,15.,offset.z)*(1.-smoothstep(21.,45.,offset.z));
        p+=vec3(6.*smoothstep(0.,3.,abs(offset.x))*sign(offset.x),3.7*sin(a),-2.9)*wake;
        float angle=a+wake*5.;
        float c=cos(angle),s=sin(angle);
        float scale=(.088+.113*seed.y)*smoothstep(0.,.16,cycle)*(1.-smoothstep(.86,1.,cycle));
        scale*=smoothstep(2.7,6.,distance(p,cameraPosition))*(1.-smoothstep(48.,93.,distance(p,cameraPosition)));
        vec3 axis=vec3(c,0.,s),up=vec3(s*sin(a*.71),cos(a*.71),-c*sin(a*.71));
        p+=scale*(axis*blade.x+up*blade.y+cross(axis,up)*abs(blade.x)*.51);
        pigment=mix(vec3(.52,.052,.012),vec3(.98,.49,.062),seed.z)*(.46+.56*abs(s))*(1.+blade.x*.47);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 pigment;
      void main(){
        gl_FragColor=vec4(pigment,1.);
        #include <colorspace_fragment>
      }`,
  });
  return (g, z, ground) => {
    let n = 541 + z;
    const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
    const pos = [],
      seed = [],
      blade = [],
      indices = [];
    const half = [
      [0.18, 0.27],
      [0.32, 0.42],
      [0.31, 0.09],
      [0.74, 0.53],
      [0.64, 0.17],
      [0.51, -0.03],
      [0.79, -0.11],
      [0.39, -0.35],
      [0.43, -0.48],
      [0.034, -0.45],
    ];
    const rim = [
      [0, 1],
      ...half,
      [0, -0.97],
      ...half
        .slice()
        .reverse()
        .map(([x, y]) => [-x, y]),
    ];
    for (let i = 0; i < 218; i++) {
      const d = z + 85 * r(),
        x = east(d) + (i % 2 ? 1 : -1) * (3 + 17 * r()),
        y = Math.max(-132, ground(x, d));
      const base = pos.length / 3,
        params = [r(), r(), r()];
      for (let j = 0; j <= rim.length; j++) {
        pos.push(x, y, -d);
        seed.push(...params);
        if (j === rim.length) blade.push(0, -0.32);
        else {
          blade.push(...rim[j]);
          indices.push(
            base + j,
            base + ((j + 1) % rim.length),
            base + rim.length,
          );
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("seed", new T.Float32BufferAttribute(seed, 3));
    geo.setAttribute("blade", new T.Float32BufferAttribute(blade, 2));
    geo.setIndex(indices);
    mesh(g, geo, mat);
  };
}
