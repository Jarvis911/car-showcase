import * as T from "three";
import { tau, clamp, lerp, mat } from "./forge";

// Periodic noise keeps the cylindrical seam closed. Reuse the maps for all three species.
function noise(seed) {
  let state = seed;
  const random = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const grid = Float32Array.from({ length: 65536 }, random);
  return (u, v, n, m = n) => {
    const x = (u + 8) * n,
      y = (v + 8) * m,
      a = Math.floor(x),
      b = Math.floor(y);
    const tap = (i, j) => grid[((i % n) * 239 + (j % m) * 697) & 65535];
    const f = x - a,
      g = y - b;
    const l = f * f * (3 - 2 * f),
      r = g * g * (3 - 2 * g);
    return lerp(
      lerp(tap(a, b), tap(a + 1, b), l),
      lerp(tap(a, b + 1), tap(a + 1, b + 1), l),
      r,
    );
  };
}
function canvas(size) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c.getContext("2d");
}
function field(n, fn) {
  const ctx = canvas(n),
    pixels = ctx.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const f = fn((i % n) / n, Math.floor(i / n) / n);
    pixels.data[4 * i] =
      pixels.data[4 * i + 1] =
      pixels.data[4 * i + 2] =
        f * 255;
    pixels.data[4 * i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return ctx;
}
function map(ctx, u = 1, v = 1) {
  const m = new T.CanvasTexture(ctx.canvas);
  m.wrapS = m.wrapT = T.RepeatWrapping;
  m.anisotropy = 4;
  m.repeat.set(u, v);
  return m;
}
// Tangent-space relief is baked once, so the microscopic details survive close inspection.
function normals(texture, strength) {
  const img = texture.image,
    w = img.width,
    c = canvas(w),
    out = c.createImageData(w, w);
  const h = img.getContext("2d").getImageData(0, 0, w, w).data;
  for (let i = 0; i < w * w; i++) {
    const j = i * 4,
      dx =
        h[i % w === w - 1 ? j - 4 * (w - 1) : j + 4] -
        h[i % w === 0 ? j + 4 * (w - 1) : j - 4];
    const dy = h[(j + 4 * w) % h.length] - h[(j + h.length - 4 * w) % h.length];
    const z = 1 / strength,
      d = 127 / Math.hypot(dx, dy, z);
    out.data[j] = 128 - dx * d;
    out.data[j + 1] = 128 + dy * d;
    out.data[j + 2] = 128 + z * d;
    out.data[j + 3] = 255;
  }
  c.putImageData(out, 0, 0);
  return map(c, texture.repeat.x, texture.repeat.y);
}
function makeMaps() {
  const N = noise(846);
  const { cos, sin, abs, pow, floor } = Math;
  const rough = (x, y) =>
    0.42 * N(x, y, 13) +
    0.28 * N(x, y, 37) +
    0.18 * N(x, y, 81) +
    0.12 * N(x, y, 213);
  // Distorted, staggered Voronoi cells. Two distances give a narrow
  // furrow around each rounded scale, with a higher trailing edge.
  const sites = Float32Array.from({ length: 16 * 16 * 3 }, (_, i) =>
    N((i % 32) / 32, floor(i / 32) / 32, 32),
  );
  const skin = field(768, (x, y) => {
    const n = rough(x, y);
    const X = x * 16 + 0.49 * (N(x, y, 7) - 0.5) + 0.08 * n,
      Y = y * 16 + 0.37 * (N(x, y, 10) - 0.5) + 0.09 * N(x, y, 59);
    let near = 4,
      next = 5,
      shade = 0,
      crest = 0;
    for (let j = floor(Y) - 1; j <= floor(Y) + 1; j++) {
      for (let i = floor(X) - 1; i <= floor(X) + 1; i++) {
        const id = ((i & 15) + ((j & 15) << 4)) * 3;
        const dx =
          X - i - 0.5 - 0.46 * (sites[id] - 0.5) - 0.19 * ((j & 1) * 2 - 1);
        const dy = Y - j - 0.5 - 0.51 * (sites[id + 1] - 0.5);
        const d = dx * dx + dy * dy;
        if (d < near) {
          next = near;
          near = d;
          shade = sites[id + 2];
          crest = dx;
        } else next = Math.min(d, next);
      }
    }
    const gap = Math.sqrt(next) - Math.sqrt(near);
    const lip = 1 - Math.exp(-gap * 11);
    const grain = 0.15 * N(x, y, 251) + 0.09 * N(x, y, 129);
    return (
      0.038 +
      lip *
        (0.235 +
          0.27 * shade +
          0.18 * crest +
          0.16 * (1 - near) +
          0.46 * (n - 0.5)) +
      grain
    );
  });
  const scute = field(512, (u, v) => {
    const n = rough(u, v),
      x = u + (n - 0.5) * 0.047,
      y = v + 0.05 * sin(x * 5) + 0.023 * n;
    const edge = Math.pow(Math.abs(Math.sin(v * tau)), 8);
    const grooves =
      0.42 * N(x, y, 5, 115) + 0.38 * N(x, y, 18, 66) + 0.2 * N(x, y, 7, 202);
    const ring = cos(x * 65 + sin(v * tau) * 5 + n * 1.23);
    return (
      (0.154 + 0.68 * x + 0.19 * edge + 0.044 * ring) *
        (0.19 + 0.74 * grooves + 0.75 * n) +
      0.118 * pow(grooves, 3)
    );
  });
  const horn = field(512, (u, v) => {
    const n = rough(u, v);
    const a = u + 0.009 * sin(tau * 5 * v + u * 3) + 0.018 * n;
    const rings = pow(0.5 + 0.5 * sin(117 * a + 4 * sin(a * 4)), 6);
    const grain = N(u, v + 0.004 * n, 5, 196);
    return (
      (0.088 + Math.pow(u, 0.74) * 0.95) *
      (0.38 +
        0.47 * n +
        0.53 * grain +
        0.135 * N(u, v, 61, 16) -
        0.29 * rings * (1 - u))
    );
  });
  const web = field(1024, (u, v) => {
    const a = rough(u, v),
      fold = Math.min(v, 1 - v),
      w = v + sin(7 * u) * 0.007 + a * 0.009;
    const silk = 0.4 * N(u, w, 5, 116) + 0.16 * N(u, w, 22, 250) + 0.36 * a;
    const tissue =
      0.11 + 1.28 * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.9)), 0.64);
    const edge = 1 - Math.exp(-fold * 17);
    return (
      (0.086 + edge * 0.91) *
        tissue *
        (0.092 +
          silk * 0.65 +
          0.43 * N(u, v, 7) +
          0.125 * a +
          0.13 * N(u, v, 31, 19)) +
      0.059 * Math.pow(sin(v * 27), 10) * u +
      0.026 * N(u, v, 200, 97)
    );
  });
  // Arteries split into finer, tapering capillaries between the wing fingers.
  let s = 718;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  function branch(x, y, angle, len, width, depth) {
    const pts = [[x, y]];
    for (let i = 0; i < 11; i++) {
      angle += 0.38 * (random() - 0.5);
      x += (cos(angle) * len) / 11;
      y += (sin(angle) * len) / 11;
      pts.push([x, y]);
    }
    for (const [w, c] of [
      [width * 3.8, "rgba(39,12,9,.18)"],
      [width, "rgba(16,6,7,.82)"],
      [width * 0.26, "rgba(200,142,94,.31)"],
    ]) {
      web.beginPath();
      web.moveTo(...pts[0]);
      for (const p of pts) web.lineTo(...p);
      web.strokeStyle = c;
      web.lineWidth = w;
      web.stroke();
    }
    if (depth) {
      branch(x, y, angle * 0.78 + 0.1, len * 0.81, width * 0.7, depth - 1);
      branch(
        ...pts[7],
        angle + (random() > 0.5 ? 0.64 : -0.61),
        len * 0.61,
        width * 0.53,
        depth - 1,
      );
    }
  }
  for (let i = 0; i < 26; i++)
    branch(
      random() * 835,
      i % 2 ? 1024 : 0,
      (i % 2 ? -1 : 1) * (0.6 + random() * 0.76),
      90 + random() * 97,
      2.1 + random() * 6.3,
      5,
    );
  const maps = {
    skin: map(skin, 3, 3),
    shell: map(scute),
    keratin: map(horn),
    sail: map(web),
  };
  for (const [name, intensity] of Object.entries({
    skin: 0.011,
    shell: 0.014,
    keratin: 0.008,
    sail: 0.008,
  })) {
    const t = maps[name];
    t.relief = normals(t, intensity);
  }
  return maps;
}
let textures;
export function materials(type, scale, armor, band, bone, web, glow) {
  const { skin, shell, keratin, sail: sailMap } = (textures ??= makeMaps());
  function organic(tint, map, bumpScale, metal, roughness, extra = {}) {
    return mat(tint, metal, roughness, {
      map,
      normalMap: map.relief,
      normalScale: new T.Vector2(bumpScale * 6, bumpScale * 6),
      ...extra,
    });
  }
  const hide = organic(scale, skin, 0.242, 0.065, 0.55);
  const metal = organic(armor, shell, 0.134, 0.046, 0.515);
  const bronze = organic(band, shell, 0.142, 0.18, 0.443);
  const horn = organic(bone, keratin, 0.12, 0.071, 0.435);
  const ridge = organic(scale, shell, 0.115, 0.046, 0.48);
  const ivory = organic(0xe7cc9c, keratin, 0.058, 0.045, 0.34);
  // The base of each tooth is darker and more porous than the exposed tip.
  ivory.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      float root=vMapUv.x+.023*sin(31.416*vMapUv.y+vMapUv.x*3.);
      float enamel=smoothstep(.17,.71,root);
      diffuseColor.rgb*=mix(vec3(.33,.15,.075),vec3(1.18,1.25,1.37),enamel);
      diffuseColor.rgb*=.95+.05*sin(vMapUv.y*75.398+sin(13.*root));
    `,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `
      #include <roughnessmap_fragment>
      roughnessFactor+=.17-.245*enamel;
    `,
      );
  };
  // The keratin lightens toward the worn tips. The fleck pattern lives
  // in bind space, so it travels with the scales instead of swimming over them.
  const damp = { value: 0 };
  for (const material of [hide, metal, ridge, bronze, horn]) {
    const point = material === horn;
    material.customProgramCacheKey = () => (point ? "horn-tip" : "living-hide");
    material.onBeforeCompile = (shader) => {
      shader.uniforms.plates = { value: skin };
      shader.uniforms.damp = damp;
      shader.vertexShader =
        "varying vec3 restP, restN, pigment;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
       #include <begin_vertex>
       restP=position;
       restN=normal;
       vec3 pos=position*vec3(11.3,17.1,8.6);
       float variation=sin(pos.x+cos(pos.z+pos.y))*.061+.071*sin(pos.y*.47+pos.z*.51);
       float crest=smoothstep(.38,1.,uv.x);
       pigment=${point ? "mix(vec3(.32,.22,.17),vec3(1.26,1.23,1.19),smoothstep(.04,.92,uv.x))" : "vec3(.87+variation,.83+variation*.9,.81+variation*.72)+crest*vec3(.28,.24,.17)"};
      `,
        );
      shader.fragmentShader =
        "varying vec3 restP, restN, pigment; uniform sampler2D plates; uniform float damp;\n" +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `
        #include <color_fragment>
        // Project mottling across entire plates, including the seams of the UVs.
        vec3 weight=pow(abs(restN),vec3(4.));
        weight/=max(.0001,dot(weight,vec3(1.)));
        vec3 p=restP*.93;
        float cell=dot(weight,vec3(texture2D(plates,p.zy).r,texture2D(plates,p.xz).r,texture2D(plates,p.xy).r));
        float fleck=texture2D(plates,p.zy*.145+p.xx*.103).r;
        float pore=texture2D(plates,p.zy*3.23+p.xx*3.77).r;
        float relief=cell*.74+pore*.26;
        vec3 wear=mix(vec3(.41,.33,.34),vec3(1.43,1.31,1.11),smoothstep(.06,.91,relief));
        diffuseColor.rgb*=pigment*mix(vec3(1.),wear,${point ? "0.21" : "0.84"})*(.76+.39*fleck);
        diffuseColor.rgb+=vec3(.052,.036,.017)*smoothstep(.71,.92,pore)*smoothstep(.36,.82,cell);
        // Thin, worn keratin along each scale and darker tissue at its root.
        float keratin=smoothstep(.41,.97,vMapUv.x);
        float crust=smoothstep(.36,.81,relief+.14*(fleck-.5));
        vec3 mineral=vec3(.192,.102,.056)*(.36+.64*crust);
        diffuseColor.rgb=mix(diffuseColor.rgb,mineral,.14*keratin*crust);
        float chips=smoothstep(.67,.84,pore)*smoothstep(.37,.68,keratin);
        diffuseColor.rgb*=(.77+.29*crust+.16*keratin)*(1.-.25*damp);
        diffuseColor.rgb+=vec3(.16,.094,.044)*chips;
        float fissure=abs(sin(32.*p.x+15.*p.y-9.*p.z+2.7*fleck+.52*pore));
        diffuseColor.rgb*=1.-.34*(1.-smoothstep(.013,.089,fissure))*smoothstep(.5,.72,cell);
      `,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.14-.16*texture2D(map,vMapUv).g+.21*(.58-relief)-damp*(.16+.10*pore),.245,.82);
      `,
          );
    };
  }
  const sail = {
    ignition: { value: 1 },
    damp,
    time: { value: 0 },
    load: { value: new T.Vector2() },
  };
  const membrane = organic(web, sailMap, 0.148, 0.018, 0.66, {
    side: T.DoubleSide,
  });
  membrane.forceSinglePass = true;
  membrane.customProgramCacheKey = () => "vascular-sail-" + type;
  membrane.onBeforeCompile = (shader) => {
    shader.uniforms.airTime = sail.time;
    shader.uniforms.wingLoad = sail.load;
    shader.uniforms.wetness = sail.damp;
    shader.uniforms.unfold = sail.ignition;
    shader.vertexShader =
      "uniform float airTime; uniform vec2 wingLoad; varying float thin,wingSide; varying vec3 rest;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      rest=position;wingSide=sign(determinant(mat3(modelMatrix)));
      float pressure=determinant(mat3(modelMatrix))<0.?wingLoad.x:wingLoad.y;
      float panel=sin(uv.y*3.14159265);
      float span=smoothstep(1.,4.,position.x+abs(position.z)*.37);
      float trailing=uv.x*uv.x;
      thin=.21+.79*pow(max(panel,0.),.62);
      float wrinkle=sin(uv.y*32.+sin(uv.x*17.+position.z)*.65-airTime*1.2);
      float ripple=sin(uv.x*18.-airTime*10.+position.x)*.043+sin(uv.x*39.+uv.y*8.-airTime*17.+position.z)*.019;
      float flutter=1.-.57*smoothstep(.09,.92,abs(pressure));
      float flexion=sin(uv.x*3.14159)*panel*span;
      transformed.y+=flexion*(pressure*.173+.051*sin(13.*uv.x-5.1*airTime));
      transformed.y+=panel*span*trailing*((ripple+.068*wrinkle)*flutter+pressure*.46);
      transformed.z+=.068*panel*span*trailing*cos(uv.x*13.-airTime*9.+position.z);
    `,
      );
    shader.fragmentShader =
      "uniform float wetness,unfold; varying float thin,wingSide; varying vec3 rest;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      // Light passes through the thin part between fingers, leaving veins dark.
      vec3 tissue=texture2D(map,vMapUv).rgb;
      float thickness=pow(max(.0,tissue.g),1.28)*thin;
      vec3 trans=vec3(.0);
      #if NUM_DIR_LIGHTS > 0
        for(int k=0;k<NUM_DIR_LIGHTS;k++){
          vec3 dir=directionalLights[k].direction;
          float facing=dot(normal,dir);
          float backLight=clamp(.32-.68*facing,.0,1.);
          float forward=pow(max(dot(normalize(vViewPosition),-dir),0.),3.);
          backLight+=forward*.65;
          trans+=directionalLights[k].color*backLight*.21;
        }
      #endif
      vec3 dye=${["vec3(1.,.093,.022)", "vec3(.18,.53,.85)", "vec3(.75,.35,.075)"][type]};
      float marrow=texture2D(map,vec2(.21,.17)+vMapUv*vec2(.62,.67)).r;
      // Pigment follows the fan of the web. The veins retain their dark relief.
      vec2 q=vMapUv;
      // Pigment follows the entire wing in bind space. Each panel also
      // retains the local capillaries running out of its own finger bones.
      vec2 pos=rest.xz*vec2(.148,.193)+rest.y*.071;
      float mottle=texture2D(map,pos*.87+.13*marrow).r;
      float vessels=texture2D(map,pos+q*.17).g;
      float dyeDepth=mix(.68,1.15,smoothstep(.17,.74,mottle+.23*marrow));
      float tension=sin(q.y*3.14159);
      float distal=smoothstep(.73,.997,q.x+.038*(vessels-.5));
      float shadow=1.-.72*distal-.16*(1.-tension);
      float back=clamp(dot(trans,vec3(.38,.46,.16)),0.,1.);
      vec3 transmitted=mix(dye,dye*vec3(1.,1.26,1.21),back*marrow);
      vec3 dermis=outgoingLight*mix(.33,.81,thin);
      float pore=texture2D(map,pos*4.7).r;
      float capillary=smoothstep(.03,.52,vessels)*.38+.62;
      vec3 scatter=transmitted*thickness*(.03+.85*trans)*capillary;
      outgoingLight=(dermis+scatter)*dyeDepth*(.81+.24*pore)*shadow;
      outgoingLight+=dye*distal*.085*(.23+marrow)*thin;
      // Pale healed margins on asymmetric, interrupted slashes.
      float side=wingSide;
      vec2 patchP=rest.xz-vec2(6.28+.59*side,1.08-.62*side);
      float scar=0.;
      for(int j=0;j<3;j++){
        float k=float(j)-1.;
        float seam=patchP.y+.48*patchP.x+.29*k+.061*sin(6.*patchP.x+2.*k)+.053*(pore-.5);
        float extent=1.-smoothstep(.25,.99,abs(patchP.x+.26*k));
        scar+=extent*exp(-37.*abs(seam))*(.32+.75*pore);
      }
      outgoingLight=mix(outgoingLight,vec3(.66,.365,.184)+dye*.22,min(.68,scar*.87));
      outgoingLight*=.89+.19*smoothstep(.09,.84,vessels);
      outgoingLight+=dye*.13*back*pow(max(.0,1.-tension),4.);
      // The ignition wave follows the membrane UV from knuckle to tip.
      if(unfold<1.){
        float front=unfold*1.89-.28;
        float dist=abs(q.x+.18*marrow+.087*sin(q.y*17.)-front);
        outgoingLight+=dye*(exp(-3.9*dist)*1.46+exp(-22.*dist)*2.1);
        outgoingLight+=vec3(1.,.85,.63)*exp(-31.*dist);
      }
      float edgeRim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      float film=smoothstep(.31,.89,marrow+.11*sin(38.*q.x+7.*q.y));
      outgoingLight*=1.-wetness*.12;
      outgoingLight+=edgeRim*(.05+.34*wetness*film)*vec3(.55,.72,.97);
      #include <opaque_fragment>
    `,
      );
  };
  const hot = mat(0x481111, 0.06, 0.34, {
    map: skin,
    emissive: glow,
    emissiveMap: skin,
    emissiveIntensity: 1,
  });
  const gum = mat(0x390d14, 0.01, 0.35, {
    bumpMap: skin,
    bumpScale: 0.047,
    emissive: glow,
    emissiveIntensity: 0.06,
  });
  return { hide, metal, bronze, horn, ridge, ivory, membrane, hot, gum, sail };
}
