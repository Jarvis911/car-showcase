import * as T from "three";
import { V, clamp, mesh, lerp } from "./forge";
import { east, height, storm, moisture, banks, ease } from "./route";
import { nearStrike } from "./lightning";
import { thunder } from "./audio";

// Soft billows with an illuminated upper lip and a cooler, heavier base.
function vapor(rand) {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 192;
  const ctx = c.getContext("2d"),
    p = ctx.createImageData(384, 192);
  const grid = Float32Array.from({ length: 65536 }, rand);
  const tap = (x, y) => grid[(x & 255) + ((y & 255) << 8)];
  function noise(x, y) {
    const a = Math.floor(x),
      b = Math.floor(y),
      u = ease(0, 1, x - a),
      v = ease(0, 1, y - b);
    return lerp(
      lerp(tap(a, b), tap(a + 1, b), u),
      lerp(tap(a, b + 1), tap(a + 1, b + 1), u),
      v,
    );
  }
  for (let i = 0; i < 384 * 192; i++) {
    const u = (i % 384) / 384,
      v = Math.floor(i / 384) / 192;
    let n = 0;
    for (let k = 0; k < 6; k++)
      n += noise(u * 9 * 2 ** k, v * 5 * 2 ** k) * 0.52 ** (k + 1);
    const q = 1 - (2 * u - 1) ** 2 - (2 * v - 1) ** 2;
    const a = ease(0.06, 1, q) * ease(0.22, 0.77, n + 0.14 * q);
    const light = clamp(182 + n * 64 - v * 40, 128, 241);
    p.data.set([light - 7, light + 3, light + 14, 255 * a], i * 4);
  }
  ctx.putImageData(p, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
function fork(parent, strike, glow, rand) {
  const pts = [];
  function branch(a, b, depth) {
    const steps = depth ? 26 : 12,
      offset = depth ? 7 : 3;
    let last = a;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const p = a.clone().lerp(b, t);
      p.x +=
        Math.sin(Math.PI * t) *
        (offset * Math.sin(t * 11) + offset * (rand() - 0.5));
      p.z += offset * (rand() - 0.5);
      pts.push(last, p);
      if (depth && i % 4 === 1)
        branch(
          p,
          p.clone().add(V((rand() - 0.5) * 76, -13 - rand() * 37, rand() * 24)),
          0,
        );
      last = p;
    }
  }
  const end = V(
    east(strike.at) +
      (east(strike.at + 10) - east(strike.at - 10)) * 4 +
      strike.side * 26,
    height(strike.at) - 26,
    -strike.d,
  );
  branch(end.clone().add(V(7 * strike.side, 133, 4)), end, 1);
  const bolt = new T.LineSegments(
    new T.BufferGeometry().setFromPoints(pts),
    new T.LineBasicMaterial({
      color: 0xe2faff,
      fog: false,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  parent.add(bolt);
  // A narrow plasma core with tapering branches.
  const core = [];
  for (let i = 0; i < pts.length; i += 2) {
    const a = pts[i],
      b = pts[i + 1],
      w = Math.abs(b.y - a.y) > 4 ? 0.34 : 0.097;
    for (const [p, q] of [
      [a, -1],
      [a, 1],
      [b, -1],
      [a, 1],
      [b, 1],
      [b, -1],
    ])
      core.push(p.x + w * q, p.y, p.z);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(core, 3));
  mesh(
    bolt,
    geo,
    new T.MeshBasicMaterial({
      color: 0xd5eaff,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: T.AdditiveBlending,
    }),
  );
  const bloom = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      transparent: true,
      blending: T.AdditiveBlending,
      color: 0x779bff,
      fog: false,
      depthWrite: false,
    }),
  );
  bloom.position.copy(end).y += 47;
  bloom.scale.set(68, 153, 1);
  bolt.add(bloom);
  return bolt;
}
const skyShader = `
   uniform sampler2D skyMap;
   uniform float cloud,bolt;
   vec3 horizon(vec3 direction){
    vec3 r=normalize(direction);
    vec2 uv=vec2(.542+atan(r.x,-r.z)*.376,.506+asin(clamp(r.y,-1.,1.))*.799);
    // Mirror the distant panorama behind the player for orbit shots.
    uv.x=1.-abs(mod(uv.x,2.)-1.);
    uv.x=mix(uv.x,.5,smoothstep(.83,1.,r.z));
    vec3 sky=texture2D(skyMap,clamp(uv,.001,.999)).rgb;
    float fog=1.-smoothstep(-.1,.22,uv.y);
    sky=mix(sky,vec3(.27,.36,.47),fog);
    float l=dot(sky,vec3(.2,.69,.11));
    sky=mix(sky,vec3(.027,.05,.098)+vec3(.147,.215,.32)*l,cloud*.97);
    return sky+bolt*vec3(.19,.28,.48);
   }`;
// Bake one filtered environment per course. The same ray mapping places
// the brightest part of the clouds in the car's clearcoat and in the sky.
export function valleyReflections(renderer, texture) {
  const capture = new T.Scene();
  const shader = new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: {
      skyMap: { value: texture },
      cloud: { value: 0 },
      bolt: { value: 0 },
    },
    vertexShader: `varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      skyShader +
      `
      varying vec3 ray;
      void main(){
        vec3 r=normalize(ray);
        vec3 sky=horizon(r);
        vec3 sunDir=normalize(vec3(.219,.163,-.976));
        float core=pow(max(0.,dot(r,sunDir)),1320.);
        float field=smoothstep(-.48,.18,r.y);
        vec3 ground=vec3(.094,.112,.14);
        vec3 radiance=mix(ground,sky*(1.28+.87*field),field);
        gl_FragColor=vec4(radiance+vec3(7.3,4.6,1.98)*core,1.);
      }`,
  });
  const sphere = new T.SphereGeometry(30, 32, 20);
  capture.add(new T.Mesh(sphere, shader));
  const gen = new T.PMREMGenerator(renderer);
  const env = gen.fromScene(capture, 0.01, 0.1, 70, { size: 128 });
  gen.dispose();
  sphere.dispose();
  shader.dispose();
  return env.texture;
}
// Blend distant silhouettes into the very same patch of sky behind them.
// This also hides the far end of each terrain section as it comes into view.
function distanceHaze(parent, uniforms) {
  const materials = new Set();
  parent.traverse((o) => {
    if (o.isMesh && o.material.fog && !o.material.transparent)
      materials.add(o.material);
  });
  for (const m of materials) {
    const prepare = m.onBeforeCompile,
      cacheKey = m.customProgramCacheKey();
    m.customProgramCacheKey = () => cacheKey + "-horizon";
    m.onBeforeCompile = (shader, renderer) => {
      prepare.call(m, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader =
        "varying vec3 sight;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
       #include <project_vertex>
       sight=mvPosition.xyz*mat3(viewMatrix);
     `,
        );
      shader.fragmentShader =
        "varying vec3 sight;\n" +
        skyShader +
        "\n" +
        shader.fragmentShader.replace(
          "#include <fog_fragment>",
          `
       #include <fog_fragment>
       float distanceToEye=length(sight);
       if(distanceToEye>112.){
         vec3 distant=linearToOutputTexel(vec4(horizon(sight),1.)).rgb;
         float farFade=smoothstep(112.,399.,distanceToEye);
         gl_FragColor.rgb=mix(gl_FragColor.rgb,distant,farFade);
       }
     `,
        );
    };
  }
}
export function weather(parent, sky, map, rand) {
  // A distant, world-locked backdrop. Its horizon follows the camera pitch
  // and bank as the rider looks down into the valley.
  const uniforms = {
    skyMap: { value: sky },
    cloud: { value: 0 },
    bolt: { value: 0 },
  };
  const charge = { value: 0 };
  const discharge = { value: 0 };
  const forks = { value: [V(), V()] };
  distanceHaze(parent, { ...uniforms, discharge, forks });
  const dome = mesh(
    parent,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
   void main(){
    vec3 ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
    dir=ray*mat3(viewMatrix);
    gl_Position=vec4(position.xy,1.,1.);
   }`,
      fragmentShader:
        skyShader +
        `
   varying vec3 dir;
   void main(){
    gl_FragColor=vec4(horizon(dir),1.);
    #include <colorspace_fragment>
   }`,
    }),
  );
  dome.layers.enable(1);
  dome.frustumCulled = false;
  dome.renderOrder = 1;
  const vaporMap = vapor(rand),
    clouds = [];
  for (const [z, h, r] of banks) {
    for (let i = 0; i < 29; i++) {
      const d = z + (rand() - 0.5) * r * 5;
      const x = east(d) + (rand() - 0.5) * 167;
      const o = new T.Sprite(
        new T.SpriteMaterial({
          map: vaporMap,
          depthWrite: false,
          transparent: true,
          fog: false,
        }),
      );
      o.position.set(x, h + (rand() - 0.5) * r * 1.6, -d);
      o.scale.set(62 + rand() * 113, 13 + rand() * r * 1.36, 1);
      o.material.rotation = (rand() - 0.5) * 0.27;
      parent.add(o);
      clouds.push({ o, x, d, offset: rand() * 50 });
    }
  }
  const strikes = [
    { at: 1030, d: 1152, side: 1 },
    { at: 1220, d: 1360, side: -1 },
  ];
  for (const s of strikes) {
    s.object = fork(parent, s, map, rand);
    s.object.name = "Lightning";
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const crossings = [
    nearStrike(parent, map, 850, -1, reduced),
    nearStrike(parent, map, 1432, 1, reduced),
  ];
  const drops = Array.from({ length: 820 }, () => [rand(), rand(), rand()]);
  const rainGeo = new T.BufferGeometry(),
    lines = new T.BufferAttribute(new Float32Array(drops.length * 6), 3);
  rainGeo.setAttribute("position", lines);
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({
      color: 0xc1defa,
      transparent: true,
      depthWrite: false,
    }),
  );
  rain.frustumCulled = false;
  parent.add(rain);
  const sunFog = new T.Color(0x95a8b6),
    stormFog = new T.Color(0x485c78),
    white = new T.Color(0xdcebff);
  const afterglow = new T.Color(0xffac65),
    sunset = new T.Color(0xffd9b2),
    cool = new T.Color(0xa6cfff);
  function frame(d, t, camera, scene, lights, x, y, dragon) {
    const squall = storm(d),
      wet = moisture(d, y),
      cam = camera.position;
    let flash = 0;
    for (const s of strikes) {
      const age = (d - s.at) / 45;
      const amount =
        age < 0 || age > 1.05
          ? 0
          : Math.exp(-age * 6) + 0.65 * Math.exp(-(((age - 0.22) * 16) ** 2));
      s.object.visible = amount > 0.05;
      if (s.object.visible)
        for (const o of [s.object, ...s.object.children])
          o.material.opacity =
            amount * (reduced ? 0.36 : o.isSprite ? 0.67 : 1.6);
      if (!s.heard && age > 0.36) {
        s.heard = true;
        thunder();
      }
      flash = Math.max(flash, amount);
    }
    if (reduced) flash *= 0.1;
    let close = 0,
      source,
      clearing = 0;
    charge.value = 0;
    for (const crossing of crossings) {
      const strength = crossing.frame(d, t, x, y, dragon);
      if (strength > 0) {
        close = strength;
        source = crossing.source;
        forks.value = crossing.forks;
      }
      const offset = d - crossing.at;
      if (!reduced)
        charge.value = Math.max(
          charge.value,
          ease(4, 16, offset) * (1 - ease(20, 80, offset)),
        );
      clearing = Math.max(
        clearing,
        ease(-52, -9, offset) * (1 - ease(22, 66, offset)),
      );
    }
    discharge.value = close;
    flash = Math.max(flash, close);
    uniforms.cloud.value = squall;
    uniforms.bolt.value = flash;
    for (const { o, x: base, d: z, offset } of clouds) {
      const ahead = z + cam.z;
      o.visible = ahead > 2 && ahead < 337;
      if (!o.visible) continue;
      const dx = base - x,
        dy = o.position.y - y;
      const wake =
        Math.exp(-0.00089 * dx * dx - 0.0038 * dy * dy) * ease(-21, 5, d - z);
      o.position.x =
        base + Math.sin(0.32 * t + offset) * 7 + Math.sign(dx) * wake * 12;
      o.material.opacity =
        (0.412 + wet * 0.044) *
        (1 - clearing * 0.57) *
        (1 - 0.64 * wake) *
        ease(2, 27, ahead) *
        (1 - ease(220, 337, ahead));
      o.material.color.setRGB(
        1 - 0.65 * squall + flash * 0.59,
        1 - 0.55 * squall + flash * 0.78,
        1 - 0.39 * squall + flash,
      );
    }
    scene.fog.color
      .copy(sunFog)
      .lerp(stormFog, squall)
      .lerp(white, wet * 0.47 + flash * 0.34);
    scene.fog.density =
      0.00395 + 0.00153 * squall + 0.0081 * wet * (1 - 0.62 * clearing);
    if (lights) {
      const dusk = ease(1510, 1720, d);
      // A warm, low source at the visible sun and skylight scattered by
      // the cloud deck. The ravine interrupts the direct light in bands.
      const ridge = 1 - ease(16, 81, -y);
      const shade =
        0.38 +
        0.62 *
          ease(-0.74, 0.56, Math.sin(0.056 * d) + 0.47 * Math.sin(0.141 * d));
      const transmission = ridge + (1 - ridge) * shade;
      lights.sun.position.set(2.19, 1.63 + 1.7 * squall, -9.76);
      lights.sky.color.set(0xdbe8ff).lerp(cool, squall);
      lights.side.position.set(-5, 4, 4);
      lights.side.color.set(0x9bd5ff);
      if (flash > 0.002) {
        const strike = strikes.find((s) => s.object.visible);
        if (strike) source = strike.object.children.at(-1).position;
        if (source) {
          lights.side.position.set(
            source.x - x,
            source.y - y + (close ? 2 : 28),
            source.z + d,
          );
          lights.side.color.set(0xc7dcff);
        }
      }
      if (close && lights.radiance) {
        // Reuse the ignition light for local spill on the wing and cliff.
        const lamp = lights.radiance;
        lamp.position.copy(source);
        lamp.color.set(0x71bfff);
        lamp.distance = 42;
        lamp.intensity = 1280 * close;
      }
      lights.sun.color.copy(sunset).lerp(cool, squall).lerp(afterglow, dusk);
      lights.sun.intensity =
        (3.52 + 2.05 * dusk - 2.28 * squall - 0.62 * wet) * transmission +
        flash * 1.18;
      lights.side.intensity = 1.02 - 0.41 * squall + flash * 6.8;
      lights.rim.intensity = (0.5 + 0.53 * ridge + 0.49 * dusk) * (1 - squall);
      lights.sky.intensity =
        1.22 - 0.23 * squall + 0.21 * (1 - ridge) + flash * 0.91;
      scene.environmentIntensity =
        (0.85 - 0.59 * squall) * (0.71 + 0.29 * transmission);
    }
    rain.visible = squall > 0.18;
    if (rain.visible) {
      rain.material.opacity = 0.21 * ease(0.18, 0.93, squall);
      drops.forEach(([a, b, c], i) => {
        const X = x + (((a + t * 0.12 - x / 65 + 4) % 1) - 0.5) * 65,
          Y = y + (0.5 - ((b + t * 0.57 + y / 46 + 4) % 1)) * 46,
          Z = cam.z - 3 - ((c + cam.z / 67 + 40) % 1) * 67;
        lines.setXYZ(i * 2, X, Y, Z);
        lines.setXYZ(i * 2 + 1, X + 0.13, Y - 0.74, Z + 0.81);
      });
      lines.needsUpdate = true;
    }
    return squall;
  }
  return {
    charge,
    // Lead the sound by a fraction of a second. The nearer wrist recoils
    // first, followed by a much smaller rebound as the wing takes load.
    reaction(d) {
      if (reduced) return 0;
      for (const crossing of crossings) {
        const dx = d - crossing.at;
        if (dx < -4 || dx >= 38) continue;
        const flinch = ease(-4, 5, dx) * (1 - ease(5, 23, dx));
        const recover = ease(13, 22, dx) * (1 - ease(22, 38, dx));
        return crossing.side * (flinch - 0.32 * recover);
      }
      return 0;
    },
    frame,
    reset() {
      for (const s of strikes) s.heard = false;
      for (const crossing of crossings) crossing.reset();
    },
  };
}
