import { mountainGate } from "./gate";
import { cranes } from "./cranes";
import { riverWake } from "./skim";
import { landmarks } from "./landmarks";
import { limestone } from "./cliff";
import * as T from "three";
import {
  asset,
  tau,
  group,
  mesh,
  mat,
  lit,
  oval,
  box,
  surface,
  batch,
} from "./forge";
import { cliff, roadX, slope, east, forest, height } from "./route";
import { forestBuilder } from "./forest";
import { weather } from "./weather";
export async function valley(parent, glow) {
  let seed = 23;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const loader = new T.TextureLoader();
  const [sky, stone, asphalt, crag, rough, turf, soil] = await Promise.all(
    [
      "tianmen.webp",
      "grain.jpg",
      "asphalt.jpg",
      "rock_face_04.jpg",
      "rock_face_04_nor.jpg",
      "mossy_rock.jpg",
      "mossy_rock_nor.jpg",
    ].map((n) => loader.loadAsync(asset(n))),
  );
  for (const t of [sky, asphalt]) {
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
  }
  for (const t of [stone, asphalt]) t.wrapS = t.wrapT = T.RepeatWrapping;
  stone.repeat.set(1, 23);
  for (const t of [crag, rough, turf, soil]) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    if (t === crag || t === turf) t.colorSpace = T.SRGBColorSpace;
    if (t === rough || t === crag) t.repeat.set(7, 11);
  }
  asphalt.repeat.set(1, 23);
  const rock = new T.MeshLambertMaterial({
    color: 0xc1cad7,
    map: limestone(rand),
    normalMap: rough,
    normalScale: new T.Vector2(0.69, 0.69),
    side: T.DoubleSide,
  });
  const wash = riverWake(parent);
  const woods = forestBuilder(rand, turf, soil, wash.track, parent);
  const shrub = new T.MeshLambertMaterial({
    color: 0x25413b,
    flatShading: true,
  });
  rock.onBeforeCompile = (shader) => {
    shader.uniforms.fissure = { value: crag };
    shader.vertexShader =
      "varying float level;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n level=position.y;",
      );
    shader.fragmentShader =
      "varying float level; uniform sampler2D fissure;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
       #include <map_fragment>
       vec3 scan=texture2D(fissure,vNormalMapUv).rgb;
       vec3 strata=texture2D(fissure,vMapUv*vec2(.82,3.1)).rgb;
       float layer=smoothstep(.04,.21,scan.g+.44*strata.g);
       float shade=.49+.66*smoothstep(-121.,-25.,level);
       diffuseColor.rgb*=mix(vec3(.34,.37,.45),vec3(1.65,1.46,1.22),layer)*shade;
       float lichen=smoothstep(.55,.88,dot(normalize(vNormal),viewMatrix[1].xyz)+.39*layer);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.043,.092,.057)*(.42+.78*layer),lichen*.62);
      `,
        )
        .replace(
          "#include <fog_fragment>",
          "#include <fog_fragment>\n gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(.07,.13,.18,1.)).rgb,.72*smoothstep(123.,189.,-level));",
        );
  };
  const moss = new T.MeshLambertMaterial({
    color: 0x30473d,
    flatShading: true,
  });
  const roof = mat(0x222936, 0.4, 0.5, { side: T.DoubleSide }),
    red = mat(0x942520),
    gold = mat(0xf3aa50, 0.58, 0.33),
    warm = lit(0xffbe64);
  const lantern = mat(0xec3014, 0.2, 0.5, {
    emissive: 0xff1900,
    emissiveIntensity: 0.68,
  });
  const dark = mat(0x232432);
  const mist = new T.SpriteMaterial({
    color: 0xc4dedf,
    map: glow,
    transparent: true,
    opacity: 0.67,
    depthWrite: false,
  });
  const aura = new T.SpriteMaterial({
    color: 0xff7733,
    map: glow,
    transparent: true,
    opacity: 0.52,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  function halo(g, p, m, w, h) {
    const a = new T.Sprite(m);
    g.add(a);
    a.position.set(...p);
    a.scale.set(w, h, 1);
  }
  const tree = (g, x, y, z, h) => woods.tree(x, y, z, h);
  function peak(g, x, y, z, r, top = true) {
    let corr = Array.from({ length: 28 }, () => rand() * 0.42 + 0.69);
    corr.push(corr[0]);
    const geo = surface(28, 25, (u, v, i, j) => {
      const a = u * tau,
        R =
          r *
          corr[i] *
          (1.38 -
            v * 0.49 +
            Math.sin(v * 47 + (i % 28)) * 0.054 +
            rand() * 0.061) *
          (j === 25 ? 0.76 : 1);
      return [
        Math.cos(a) * R + Math.sin(5 * v + x) * r * 0.061,
        -v * 160 + Math.sin((i % 28) * 12 + j * 0.5) * r * 0.065,
        Math.sin(a) * R + Math.sin(8 * v + z) * r * 0.046,
      ];
    });
    // Weld the discontinuity in radius across the UV seam.
    const pos = geo.attributes.position;
    for (let j = 0; j <= 25; j++) pos.copyAt(28 * 26 + j, pos, j);
    geo.computeVertexNormals();
    mesh(g, geo, rock, [x, y - 160, z], [Math.PI, 0, 0]);
    mesh(g, new T.DodecahedronGeometry(1, 1), rock, [
      x,
      y - r * 0.41,
      z,
    ]).scale.set(r * 0.94, r * 0.49, r * 0.94);
    if (top)
      for (let j = 0; j < 19; j++) {
        const a = j * 2.399,
          q = r * (0.15 + rand() * 0.62);
        mesh(
          g,
          new T.IcosahedronGeometry(r * (0.14 + rand() * 0.17)),
          j % 2 ? shrub : moss,
          [
            x + Math.sin(a) * q,
            y - r * 0.016 - rand() * 2,
            z + Math.cos(a) * q,
          ],
          [0.25, j, 0.25],
        ).scale.y = 0.68;
      }
    if (top)
      for (let j = 0; j < 46; j++) {
        const a = j * 2.41;
        tree(
          g,
          x + Math.cos(a) * r * (0.22 + rand() * 0.44),
          y,
          z + Math.sin(a) * r * (0.22 + rand() * 0.44),
          3 + rand() * 11,
        );
      }
  }
  function house(g, x, y, z, w, levels) {
    for (let j = 0; j < levels; j++) {
      const r = w * (1 - j * 0.105),
        h = y + j * w * 0.69;
      box(g, red, [x, h + w * 0.31, z], [r * 1.43, w * 0.66, r * 1.43]);
      box(g, roof, [x, h, z], [r * 1.8, w * 0.1, r * 1.8]);
      for (const s of [-1, 1])
        for (let n = -2; n <= 2; n++) {
          box(
            g,
            warm,
            [x + n * r * 0.245, h + w * 0.34, z + s * 0.72 * r],
            [r * 0.134, w * 0.28, 0.09],
          );
          box(
            g,
            warm,
            [x + s * 0.72 * r, h + w * 0.34, z + n * r * 0.245],
            [0.09, w * 0.28, r * 0.134],
          );
        }
      const geo = surface(12, 5, (u, v) => {
        const a = (u * 2 - 1) * 1.27,
          rr = r * (1 - 0.89 * v);
        return [
          a * rr,
          w * (0.565 + 0.59 * v * v + 0.145 * a ** 4 * (1 - v)),
          rr * 1.27,
        ];
      });
      for (let k = 0; k < 4; k++)
        mesh(g, geo, roof, [x, h, z], [0, (k * Math.PI) / 2, 0]);
    }
    mesh(g, new T.ConeGeometry(w * 0.08, w * 0.96, 6), gold, [
      x,
      y + w * (levels * 0.69 + 0.78),
      z,
    ]);
  }

  const clusters = [];
  for (let i = -1; i < 27; i++) {
    const g = group(parent),
      d = i * 85;
    clusters.push({ g, d });
    for (const s of [-1, 1]) {
      const y = (d < 250 ? 8 : height(d)) + rand() * 78 - 21;
      const r = 11 + rand() * 13,
        X = east(d);
      const x = X + s * (r * 1.4 + 42 + rand() * 22);
      peak(g, x, y, -d, r);
      if (i % 6 === (s === 1 ? 1 : 4))
        house(g, x, y + 1, -d, 5.9, 3 + Math.floor(rand() * 3));
      peak(g, X + s * (134 + rand() * 65), y + rand() * 74, -d - 40, r * 1.72);
      const nearD = d + 34 + rand() * 25;
      peak(
        g,
        east(nearD) + s * (48 + r * 0.92 - forest(nearD) * 12),
        y - rand() * 55,
        -nearD,
        r * 0.62,
      );
      for (let j = 0; j < 3; j++) {
        const h = height(d) - 48 - 25 * j;
        halo(g, [X + s * (35 + rand() * 55), h, -d], mist, 236, 53 + 17 * j);
      }
    }
    woods.gorge(g, d);
    batch(g);
    woods.flush(g);
  }
  // Ridge road and gateways
  const road = group(parent);
  const strip = (x, w, h, m) =>
    mesh(
      road,
      surface(1, 192, (u, v) => {
        const d = -24 + v * (cliff + 24);
        return [roadX(d) + x + (u - 0.5) * w, slope(d) + h, -d];
      }),
      m,
    );
  const roadmat = mat(0xdddddd, 0.05, 0.65, {
    map: asphalt,
    normalMap: stone,
    normalScale: new T.Vector2(0.55, 0.55),
  });
  // Project the rail sections and the car onto the sloping pavement along
  // the measured sun direction, without rendering an entire shadow map.
  roadmat.onBeforeCompile = (shader) => {
    shader.uniforms.driver = woods.rider;
    shader.vertexShader =
      "varying vec3 roadPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n roadPoint=position;",
      );
    shader.fragmentShader =
      `
      varying vec3 roadPoint;
      uniform vec3 driver;
      float pathX(float d){return 3.4*(1.-cos((d-228.)*.05511566));}
      float rail(vec2 p,float h){
        float d=p.y+4.78*h;
        float dx=abs(abs(p.x+1.07*h-pathX(d))-5.32);
        return (1.-smoothstep(.082,.21,dx))*(1.-smoothstep(227.8,228.,d));
      }
    ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec2 p=vec2(roadPoint.x,-roadPoint.z);
      float d=ceil(p.y/3.)*3.;
      float offset=d-p.y;
      float dx=abs(abs(p.x+.224*offset-pathX(d))-5.32);
      float post=1.-smoothstep(.135,.25,dx);
      float rails=max(max(rail(p,.31),rail(p,.83)),post);
      vec2 delta=roadPoint.xz-driver.xz;
      float body=1.-smoothstep(1.95,2.7,abs(delta.y-1.7));
      float width=abs(delta.x+.221*delta.y);
      float chassis=body*(1.-smoothstep(.73,1.04,width));
      float shoulder=smoothstep(3.91,5.45,abs(p.x-pathX(p.y)));
      outgoingLight*=1.-.29*shoulder;
      outgoingLight*=1.-.51*rails;
      outgoingLight*=1.-.67*chassis;
      outgoingLight=outgoingLight/(1.+.37*outgoingLight);
      #include <opaque_fragment>
    `,
      );
  };
  strip(0, 11, 0, roadmat);
  for (const s of [-1, 1]) {
    strip(0.101 * s, 0.091, 0.013, gold);
    strip(4.78 * s, 0.1, 0.014, mat(0xece6c9));
  }
  const lamp = (g, x, y, z) => {
    box(g, roof, [x, y + 0.57, z], [0.049, 1.08, 0.049]);
    oval(g, lantern, [x, y, z], [0.327, 0.452, 0.327]);
    for (const s of [-1, 1])
      box(g, gold, [x, y + s * 0.398, z], [0.31, 0.11, 0.31]);
    box(g, warm, [x, y - 0.583, z], [0.05, 0.27, 0.046]);
    halo(g, [x, y, z], aura, 3, 3);
  };
  for (let d = -24; d <= cliff; d += 3) {
    const x = roadX(d),
      y = slope(d),
      a = roadX(d + 3) - x;
    if (d < cliff) {
      box(
        road,
        dark,
        [x + a * 0.5, y - 0.69, -d - 1.5],
        [11.5, 0.92, 3.05],
        [0, 0, 0],
      );
      if (d % 15 === 0)
        for (const s of [-1, 1])
          box(road, roof, [x + s * 4.72, y - 62, -d], [1.31, 123, 1.85]);
    }
    for (const s of [-1, 1]) {
      const X = x + 5.32 * s;
      box(road, dark, [X, y + 0.49, -d], [0.325, 1.17, 0.325]);
      box(road, gold, [X, y + 1.095, -d], [0.34, 0.122, 0.34]);
      if (d < cliff)
        for (const dy of [0.31, 0.83])
          box(
            road,
            red,
            [X + a * 0.5, y + dy - 0.064, -d - 1.5],
            [0.18, 0.133, Math.hypot(a, 3) + 0.08],
            [-0.042, -Math.atan2(a, 3), 0],
          );
      if (d % 18 === 0) {
        box(road, red, [X, y + 2.56, -d], [0.183, 4.36, 0.18]);
        box(road, dark, [X - 0.38 * s, y + 4.44, -d], [1.43, 0.13, 0.18]);
        lamp(road, X - 0.78 * s, y + 3.49, -d);
      }
    }
    if (d % 12 === 0 && d < 208) {
      peak(road, x - 16.8, y + rand() * 13, -d, 7.9);
      tree(road, x - 6.53, y - 0.57, -d, 5 + rand() * 8);
    }
  }
  for (const d of [24, 112, 215]) {
    const x = roadX(d),
      y = slope(d);
    for (const s of [-1, 1]) {
      const X = x + 4.88 * s;
      mesh(road, new T.CylinderGeometry(0.28, 0.36, 7.9, 12), red, [
        X,
        y + 3.95,
        -d,
      ]);
      for (const h of [0.5, 5.8, 7.2])
        mesh(road, new T.CylinderGeometry(0.38, 0.38, 0.33, 12), gold, [
          X,
          y + h,
          -d,
        ]);
      lamp(road, x + s * 3.62, y + 4.91, -d);
    }
    box(road, red, [x, y + 6.62, -d], [13, 1.05, 0.48]);
    for (const dy of [6.12, 7.1])
      box(road, gold, [x, y + dy, -d], [13.2, 0.099, 0.55]);
    for (const k of [-1, 1]) {
      mesh(
        road,
        surface(28, 7, (u, v) => {
          const a = 2 * u - 1;
          return [
            a * (7.64 - 1.4 * v),
            0.84 * v * v + 0.99 * a ** 6 * (1 - v),
            k * 1.76 * (1 - v),
          ];
        }),
        roof,
        [x, y + 7.12, -d],
      );
    }
    box(road, roof, [x, y + 6.73, -d + 0.33], [2.73, 1.27, 0.17]);
    for (let j = -1; j <= 1; j++)
      box(
        road,
        gold,
        [x + j * 0.65, y + 6.72, -d + 0.45],
        [0.39, 0.39, 0.07],
        [0, 0, Math.PI / 4],
      );
  }
  batch(road);

  woods.flush(road);
  const updateSites = landmarks(parent, {
    flush: woods.flush,
    rock,
    red,
    dark,
    gold,
    warm,
    halo,
    aura,
    house,
    peak,
    tree,
    glow,
    streamTime: woods.streamTime,
  });
  parent.traverse((o) => {
    if (o.material === rock) o.layers.enable(1);
  });
  const flock = cranes(parent, woods.streamTime);
  const air = weather(parent, sky, glow, rand);
  const gate = mountainGate(
    parent,
    rock,
    glow,
    matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  return {
    gate,
    sky,
    wash,
    jet: woods.jet,
    reflect: woods.reflect,
    reset: air.reset,
    charge: air.charge,
    reaction: air.reaction,
    frame(d, t, camera, scene, lights, x, y, dragon) {
      updateSites(d, t);
      flock(d, x);
      road.visible = d < 264;
      for (const c of clusters) c.g.visible = c.d > d - 188 && c.d < d + 480;
      woods.streamTime.value = t;
      woods.rider.value.set(x, y, -d);
      if (y < -97) woods.pose(dragon);
      return air.frame(d, t, camera, scene, lights, x, y, dragon);
    },
  };
}
