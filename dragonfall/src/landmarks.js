import { waterfalls } from "./cascade";
import * as T from "three";
import { group, box, mesh, batch, surface, sweep, tau } from "./forge";
import { east, height } from "./route";

// The three vistas are added after generating the course so a change in
// decoration does not move any trees or shift the lightning strikes.
export function landmarks(
  parent,
  {
    flush,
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
    streamTime,
  },
) {
  let seed = 8711;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sites = [];
  function site(d) {
    const g = group(parent);
    sites.push({ g, d });
    return g;
  }
  const bridge = site(1182),
    bridgeX = east(1182);
  const deck = (x) => 8 + 12 * (x / 59) ** 2;
  for (const s of [-1, 1]) {
    const x = bridgeX + 59 * s;
    peak(bridge, x, 20, -1182, 15);
    house(bridge, x, 20, -1182, 6, 3);
    for (const z of [-1179, -1185]) {
      box(bridge, red, [x, 25, z], [1, 16, 1]);
      box(bridge, gold, [x, 33, z], [1.4, 0.65, 1.4]);
    }
  }
  for (let i = -39; i <= 39; i++) {
    const x = i * 1.5,
      h = deck(x);
    box(
      bridge,
      dark,
      [bridgeX + x, h, -1182],
      [1.5, 0.63, 6.45],
      [0, 0, Math.atan((x * 24) / (59 * 59))],
    );
    if (i % 2 === 0)
      for (const z of [-1179, -1185]) {
        const length = 3 + 8 * (x / 59) ** 2;
        box(
          bridge,
          dark,
          [bridgeX + x, h + length * 0.5, z],
          [0.117, length, 0.117],
        );
        if (i % 6 === 0) {
          box(bridge, warm, [bridgeX + x, h + 2, z], [0.68, 1.1, 0.68]);
          halo(bridge, [bridgeX + x, h + 2, z + 0.3], aura, 5, 5);
        }
      }
  }
  for (const z of [-1179, -1185])
    for (const sag of [0, 1]) {
      const path = Array.from({ length: 31 }, (_, j) => {
        const x = (j - 15) * 4;
        return [
          bridgeX + x,
          deck(x) + (sag ? 3 + 8 * (x / 59) ** 2 : 1.38),
          z,
          sag ? 0.26 : 0.127,
        ];
      });
      sweep(bridge, dark, path, 7, 80);
    }
  bridge.position.y = height(1182) + 25;
  batch(bridge);
  flush(bridge);
  // Broken limestone lintel with clustered vertical fluting and a forested crown.
  const end = 1784,
    arch = site(end),
    center = east(end) - 3;
  for (const s of [-1, 1]) {
    peak(arch, center + s * 69, 78, -end, 24);
    peak(arch, center + s * 61, 48, -end + 10, 16);
    house(arch, center + s * 67, 78, -end, 5, 4);
  }
  const rockPiece = new T.DodecahedronGeometry(1, 1);
  for (let j = -27; j <= 27; j++) {
    const f = j / 27,
      x = center + f * 65,
      y = 64 - 32 * Math.pow(Math.abs(f), 3.4) + 2 * Math.sin(0.74 * j);
    for (let k = 0; k < 4; k++) {
      const size = 8 + rand() * 5;
      mesh(
        arch,
        rockPiece,
        rock,
        [x + rand() * 2, y + rand() * 6, -end + 6 * k - 9],
        [rand() * 0.24, rand(), f * 0.32],
      ).scale.set(size * 0.59, size * (1 + f * f), size * 0.79);
    }
    for (let k = 0; k < 4; k++)
      tree(
        arch,
        x + rand() * 3,
        y + 11,
        -end + rand() * 16 - 8,
        5 + rand() * 12,
      );
  }
  batch(arch);
  flush(arch);
  const cascade = waterfalls(streamTime, glow);
  for (const [d, s, h] of [
    [723, -1, 64],
    [792, 1, 81],
    [1459, 1, 72],
  ]) {
    const falls = site(d),
      c = east(d),
      x = c + s * 41,
      y = -132 + h;
    peak(falls, x, y, -d, 13, false);
    // A buttress beneath the lip and smaller ledges break the free fall.
    const ledge = new T.DodecahedronGeometry(1, 1);
    for (let k = 0; k < 17; k++) {
      const u = k / 16;
      const edge = 32 - 15 * Math.sqrt(u);
      const b = mesh(
        falls,
        ledge,
        rock,
        [
          c + s * (edge + 6.4 + Math.sin(6.7 * k)),
          y - 4 - h * u,
          -d + Math.cos(k * 5.32) * 6.2,
        ],
        [0.04 * k, 0.18 * k, 0.09 * k],
      );
      b.scale.set(
        6.9 + Math.sin(k * 8),
        4.9 + Math.cos(k * 4.73),
        7.3 + Math.cos(3.4 * k),
      );
    }
    cascade(falls, d, s, h);
    batch(falls);
    for (const o of falls.children)
      if (o.material?.isShaderMaterial) o.layers.enable(1);
  }
  const rise = paperLights(site(1790), glow, rand);
  return (d, t) => {
    for (const site of sites)
      site.g.visible = d > site.d - 395 && d < site.d + 152;
    if (d > 1395) rise(t);
  };
}

// A luminous paper envelope with a wire lip, and a separate additive halo.
// The two instance buffers cover the entire lantern procession.
function paperLights(g, glow, rand) {
  const n = 145,
    paper = new T.ShaderMaterial({
      vertexShader: `varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;
   void main(){
     float fire=exp(-7.*pow(st.y-.35,2.));
     vec3 c=mix(vec3(.92,.047,.005),vec3(1.,.61,.11),fire);
     c*=.95+.05*cos(st.x*50.265);
     if(st.y<.055||st.y>.959) c*=.23;
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
   }`,
    });
  const geo = surface(12, 8, (u, v) => {
    const r = 0.41 + 0.12 * Math.sin(v * 2.9);
    return [r * Math.cos(tau * u), 1.43 * (v - 0.5), r * Math.sin(tau * u)];
  });
  const lanterns = new T.InstancedMesh(geo, paper, n);
  const light = new T.InstancedMesh(
    new T.PlaneGeometry(6, 6),
    new T.MeshBasicMaterial({
      map: glow,
      transparent: true,
      depthWrite: false,
      color: 0xff7731,
      blending: T.AdditiveBlending,
      opacity: 0.82,
      side: T.DoubleSide,
    }),
    n,
  );
  g.add(lanterns, light);
  const matrix = new T.Matrix4(),
    scale = new T.Vector3();
  const lanternData = Array.from({ length: n }, (_, i) => {
    const d = 1650 + rand() * 291,
      s = i % 2 ? 1 : -1;
    const y = -29 + rand() * 85;
    return [
      east(d) + s * ((y > 32 ? 3 : 16) + rand() * 39),
      height(d) + y,
      -d,
      0.54 + rand() * 1.11,
      rand() * tau,
    ];
  });
  for (const o of [lanterns, light]) {
    o.frustumCulled = false;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  return (t) => {
    for (const [i, [x, y, z, size, a]] of lanternData.entries()) {
      const phase = a + t * 0.66;
      const dx = x + 1.9 * Math.sin(phase * 0.74),
        dy = y + 2.3 * Math.sin(phase * 0.42) + 0.49 * Math.cos(phase);
      matrix.makeRotationZ(0.12 * Math.cos(phase));
      matrix.scale(scale.setScalar(size));
      matrix.setPosition(dx, dy, z);
      lanterns.setMatrixAt(i, matrix);
      const flash = size * (1 + 0.062 * Math.sin(phase * 9));
      matrix.makeScale(flash, flash, flash).setPosition(dx, dy, z);
      light.setMatrixAt(i, matrix);
    }
    lanterns.instanceMatrix.needsUpdate =
      light.instanceMatrix.needsUpdate = true;
  };
}
