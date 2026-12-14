import * as T from "three";
import { trafficLoop } from "./run";
import { haze } from "./scenery";

// Traffic shares a single shader. The shape, glass, trim, rims and lights are
// all indexed in one mesh per car. Length runs from the nose (-Z) to the boot.
const models = [
  //                     belt    height  roof-end  deck  width
  { name: "sedan", belt: 0.88, h: 1.433, roof: 0.57, end: 1.66, w: 0.924 },
  { name: "estate", belt: 0.95, h: 1.581, roof: 1.46, end: 2.08, w: 0.937 },
  { name: "crossover", belt: 1.036, h: 1.721, roof: 1.22, end: 2.1, w: 0.96 },
  { name: "van", belt: 1.01, h: 2.055, roof: 1.84, end: 2.18, w: 0.966 },
  { name: "coupe", belt: 0.826, h: 1.307, roof: 0.34, end: 1.91, w: 0.936 },
];
const paint = 0,
  glass = 1,
  black = 2,
  alloy = 3,
  red = 4,
  stop = 5,
  white = 6,
  plate = 7,
  wheel = 8;
function vehicle(id) {
  const { belt, h, roof, end, w } = models[id];
  const van = id === 3,
    suv = id === 2,
    fast = id === 4,
    hatch = van || suv || id === 1;
  const pos = [],
    uv = [],
    idx = [],
    surface = [];
  function rows(points, kind) {
    const n = pos.length / 3,
      m = points[0].length;
    for (let j = 0; j < points.length; j++) {
      for (let k = 0; k < m; k++) {
        pos.push(...points[j][k]);
        surface.push(kind);
        uv.push(k / (m - 1), j / (points.length - 1));
        const a = n + j * m + k;
        if (j && k) idx.push(a - m - 1, a - m, a, a - m - 1, a, a - 1);
      }
    }
  }
  function quad(a, b, c, d, kind) {
    rows(
      [
        [a, b],
        [d, c],
      ],
      kind,
    );
  }
  function panel(x, y, z, width, height, kind, depth = 0) {
    const l = x - width / 2,
      r = x + width / 2,
      b = y - height / 2,
      t = y + height / 2;
    quad([l, b, z], [r, b, z], [r, t, z], [l, t, z], kind);
    if (depth) {
      const a = z - depth;
      quad([l, t, z], [r, t, z], [r, t, a], [l, t, a], kind);
      for (const dx of [l, r])
        quad([dx, b, z], [dx, t, z], [dx, t, a], [dx, b, a], kind);
    }
  }
  const tyre = suv || van ? 0.353 : 0.327;
  const axle = 1.374;
  const hull = [
    [-2.26, 0.69, 0.64],
    [-2.22, 0.81, 0.71],
    [-2.09, 0.93, 0.79],
    [-1.86, 0.98, 0.87],
    [-1.74, 1, 0.9],
    [-1.55, 1, 0.94],
    [-axle, 1, 0.966],
    [-1.19, 1, 0.99],
    [-1.01, 0.99, 1],
    [-0.57, 0.985, 1],
    [0.3, 0.978, 1],
    [1, 0.997, 1.01],
    [1.19, 1, 1.02],
    [axle, 1, 1.034],
    [1.56, 1, 1.042],
    [1.75, 0.994, 1.04],
    [1.94, 0.98, 1.036],
    [2.11, 0.942, 1.03],
    [2.2, 0.852, 1.023],
    [2.24, 0.72, 1.01],
  ];
  const profile = hull.map(([z, k, top]) => {
    const y = belt * top,
      radius = w * k;
    const dz = Math.abs(z) - axle;
    const cut = Math.abs(dz) < tyre + 0.038;
    const bottom = cut
      ? tyre + Math.sqrt((tyre + 0.038) ** 2 - dz * dz)
      : 0.157;
    const point = (x, t) => [x * radius, bottom + (y - bottom) * t, z];
    const half = [
      point(0.93, 0),
      point(0.991, 0.16),
      point(0.981, 0.44),
      point(1, 0.72),
      point(0.984, 0.83),
      point(0.935, 0.948),
      point(0.82, 0.993),
    ];
    return [
      ...half,
      [0, y + 0.022, z],
      ...half
        .slice()
        .reverse()
        .map(([x, y, z]) => [-x, y, z]),
    ];
  });
  rows(profile, paint);
  for (const row of [profile[0], profile.at(-1)]) {
    rows([row.slice(0, 7), row.slice(-7).reverse()], paint);
    const [x, y, z] = row[6];
    quad([x, y, z], row[7], row[7], [-x, y, z], paint);
  }
  // Swept windscreen and tailgate, with separate roof rails and pillars.
  const f = van ? -1.62 : -1.41;
  const start = van ? -0.943 : -0.484;
  const cabin = [
    [f, belt * 0.955, 0.889],
    [start - 0.1, h - 0.126, van ? 0.915 : 0.762],
    [start, h - 0.059, van ? 0.915 : 0.74],
    [(start + roof) * 0.5, h - 0.04, van ? 0.911 : 0.741],
    [roof, h - 0.065, van ? 0.91 : 0.742],
    [roof + 0.089, h - 0.101, van ? 0.911 : 0.75],
    [end, belt * 1.021, 0.892],
  ];
  const pillars = cabin.map(([z, y, width]) => {
    const x = w * width;
    return [
      [-x, y, z],
      [-x * 0.877, y + 0.03, z],
      [0, y + 0.063, z],
      [x * 0.877, y + 0.03, z],
      [x, y, z],
    ];
  });
  rows(pillars.slice(0, 3), glass);
  rows(pillars.slice(2, 5), paint);
  rows(pillars.slice(4), glass);
  for (const s of [-1, 1]) {
    const roofEdge = pillars.map((row) => row[s === 1 ? 4 : 0]);
    const lower = cabin.map(([z]) => [
      s * w * 0.89,
      belt * (1.012 + 0.023 * z),
      z,
    ]);
    rows([lower, roofEdge], glass);
    const rail = roofEdge.map(([x, y, z]) => [x + s * 0.012, y + 0.006, z]);
    rows([rail, rail.map(([x, y, z]) => [x * 0.91, y + 0.04, z])], paint);
    rows([rail, rail.map(([x, y, z]) => [x + s * 0.011, y - 0.036, z])], paint);
    rows(
      [lower, lower.map(([x, y, z]) => [x + s * 0.014, y - 0.024, z])],
      van ? black : alloy,
    );
    for (const [i, k, kind] of [
      [2, 0.044, black],
      [3, 0.065, black],
      [4, hatch ? 0.073 : 0.132, paint],
      [5, hatch ? 0.093 : 0.106, paint],
    ]) {
      const [x, y, z] = rail[i],
        [bx, by, bz] = lower[i];
      const lean = i >= 4 ? (hatch ? 0.124 : 0.227) : -0.08;
      quad(
        [x, y, z - k],
        [x, y, z + k],
        [bx + s * 0.008, by, bz + lean + k],
        [bx + s * 0.008, by, bz + lean - k],
        kind,
      );
    }
    const [ex, ey, ez] = rail.at(-1);
    // The D-pillar and black border wrap around the rear windscreen.
    const [ax, ay, az] = rail[5];
    const backPillar = (width, kind, lift) =>
      quad(
        [ax, ay, az + lift],
        [ex, ey, ez + lift],
        [ex - s * width, ey + 0.026, ez + lift],
        [ax - s * width, ay + 0.033, az + lift],
        kind,
      );
    backPillar(hatch ? 0.117 : 0.091, black, 0.009);
    backPillar(hatch ? 0.078 : 0.057, paint, 0.019);
    quad(rail[5], [ex, ey, ez], [ex, ey, ez - 0.274], lower[4], paint);
    if (!fast) {
      for (const z of [-0.084, 0.968]) {
        quad(
          [s * w, belt - 0.074, z],
          [s * w, belt - 0.074, z + 0.179],
          [s * w, belt - 0.104, z + 0.179],
          [s * w, belt - 0.104, z],
          alloy,
        );
      }
    }
    panel(s * (w + 0.031), belt + 0.102, -0.78, 0.244, 0.092, paint, 0.107);
    panel(s * (w + 0.031), belt + 0.109, -0.772, 0.184, 0.068, glass);
    // A curved tail light ribbon follows the wraparound rear corner.
    const y = belt * (van ? 0.59 : 0.814);
    function lamp(a, b, kind, off) {
      rows(
        [
          [0.24, 2.251],
          [0.631, 2.25],
          [0.79, 2.21],
          [0.873, 2.149],
          [0.92, 2.065],
        ].map(([x, z], i) => [
          [s * x, y + a + 0.008 * i, z + off],
          [s * x, y + b + 0.014 * i, z + off],
        ]),
        kind,
      );
    }
    if (van) {
      panel(s * 0.775, y + 0.12, 2.231, 0.153, 0.44, red, 0.134);
      panel(s * 0.77, y + 0.177, 2.239, 0.139, 0.146, stop);
      panel(s * 0.77, y - 0.048, 2.24, 0.136, 0.044, alloy);
    } else {
      lamp(-0.061, 0.063, red, 0.003);
      lamp(id === 2 ? -0.03 : 0.006, 0.047, stop, 0.008);
      panel(s * 0.761, y - 0.014, 2.232, 0.103, 0.027, alloy);
    }
    panel(s * 0.69, 0.294, 2.258, 0.19, 0.046, alloy);
    panel(s * 0.69, 0.296, 2.261, 0.139, 0.031, black);
    panel(s * 0.681, 0.435, 2.244, 0.193, 0.025, red);
    panel(s * 0.639, belt * 0.53, -2.263, -0.35, 0.084, white, -0.07);
    panel(s * 0.676, belt * 0.355, -2.262, -0.19, 0.036, white);
    for (const az of [-axle, axle]) {
      const tire = [],
        rim = [];
      for (let j = 0; j <= 22; j++) {
        const a = (j * Math.PI) / 11;
        const pt = (r, x) => [
          s * x,
          tyre + r * Math.sin(a),
          az + r * Math.cos(a),
        ];
        tire.push([
          pt(tyre * 0.9, w - 0.22),
          pt(tyre, w - 0.185),
          pt(tyre, w - 0.018),
          pt(tyre * 0.93, w + 0.001),
          pt(tyre * 0.69, w + 0.005),
        ]);
        rim.push([pt(tyre * 0.7, w + 0.005), pt(0, w + 0.005)]);
      }
      rows(tire, black);
      rows(rim, wheel);
    }
  }
  if (van) {
    panel(0, belt * 1.088, end + 0.011, 1.59, 0.08, black);
    panel(0, belt * 1.112, end + 0.022, 0.4, 0.024, alloy);
    panel(0, 1.447, 2.071, 0.033, 0.737, black);
    for (const s of [-1, 1])
      panel(s * 0.86, 1.521, 2.072, 0.067, 0.932, paint, 0.124);
  }
  if (hatch) {
    panel(0, h - 0.055, roof + 0.201, w * 1.54, 0.068, paint, 0.22);
    panel(0, h - 0.074, roof + 0.21, 0.39, 0.026, stop);
  } else {
    panel(0, belt * 1.057, 2.206, 1.34, 0.044, paint, 0.157);
  }
  if (id === 2 || id === 1) {
    panel(0, belt * 0.835, 2.26, 1.43, 0.057, red);
    panel(0, belt * 0.85, 2.266, 1.423, 0.023, stop);
  }
  panel(0, 0.266, 2.247, 1.57, 0.127, black, 0.13);
  panel(0, 0.366, -2.275, -1.01, 0.178, black);
  panel(0, 0.584, 2.257, 0.449, 0.132, black);
  panel(0, 0.584, 2.265, 0.39, 0.1, plate);
  panel(0, belt * 0.914, 2.253, 0.089, 0.037, alloy);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("finish", new T.Uint8BufferAttribute(surface, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

const bodyVertex = `
 attribute float finish;flat varying float kind;
 varying vec3 p,n; varying vec2 st;
 void main(){
   p=(modelMatrix*vec4(position,1.)).xyz;
   n=mat3(modelMatrix)*normal;
   kind=finish;
   st=uv;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const bodyFragment =
  haze +
  `
 flat varying float kind;
 varying vec3 p,n;
 varying vec2 st;
 uniform vec3 coat;uniform float spin;
 void main(){
   vec3 normal=normalize(n)*(gl_FrontFacing?1.:-1.);
   vec3 v=normalize(cameraPosition-p);
   vec3 r=reflect(-v,normal);
   float edge=pow(1.-clamp(abs(dot(normal,v)),0.,1.),3.);
   float key=abs(dot(normal,vec3(-.67,.73,.115)));
   float spec=pow(clamp(dot(r,vec3(.644,.51,-.571)),0.,1.),32.);
   float horizon=pow(max(0.,1.-abs(r.y-.11)),16.);
   float reflection=smoothstep(.72,.88,sin(21.*r.x+14.*r.z-.084*p.z));
   float shoulder=smoothstep(.14,.84,p.y);
   vec3 c=coat*(.54+.406*key)*(.57+.43*shoulder);
   c+=vec3(1.,.66,.31)*(spec+.24*edge)+vec3(.14,.16,.32)*smoothstep(.21,.93,r.y);
   c+=horizon*mix(vec3(.09,.044,.07),vec3(.37,.211,.08),reflection);
   if(kind==1.) {
     c=vec3(.044,.063,.143)+vec3(.081,.115,.22)*smoothstep(.15,.9,r.y);
     c+=vec3(.21,.17,.22)*edge+vec3(.32,.19,.18)*spec+vec3(.27,.128,.094)*horizon*(.19+.74*reflection);
     c+=.045*st.y+.043*reflection;
   }else if(kind==2.)c=vec3(.046,.042,.073)*(.56+.75*key);
   else if(kind==3.)c=vec3(.53,.55,.64)*(.51+.65*key)+.35*edge;
   else if(kind==4.)c=vec3(.57,.014,.067);
   else if(kind==5.)c=vec3(1.84,.094,.18);
   else if(kind==6.)c=vec3(1.74,1.67,1.56);
   else if(kind==7.)c=vec3(.99,.95,.86)*(1.-.65*step(.39,fract(st.x*8.))*step(abs(st.y-.5),.26));
   else if(kind==8.){
     float spoke=step(.69,cos(st.y*50.27+spin));
     c=vec3(.098,.112,.156)+vec3(.52)*max(spoke,max(step(st.x,.095),step(.75,st.x)));
   }
   gl_FragColor=vec4(linearLight(mist(c,p)),1.);
 }`;

// One low quad handles the contact patch, cast shadow and both elongated
// lamp reflections. It follows the car, so light always lands under its source.
function contact(oncoming) {
  return new T.ShaderMaterial({
    uniforms: { front: { value: oncoming } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 q; varying float z;
      void main(){
        q=position.xz;vec4 wp=modelMatrix*vec4(position,1.);
        z=wp.z;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader: `
      varying vec2 q; varying float z;uniform bool front;
      void main(){
        vec2 d=abs(q/vec2(1.1,2.44));
        float dark=.81*(1.-smoothstep(.58,1.05,max(d.x,d.y)))+.15*exp(-dot(d,d));
        float x=(abs(q.x)-.595)*2.23;
        float y=(front?-q.y:q.y)-2.38;
        float spill=exp(-x*x-y*y*.69)*.65;
        vec3 color=front?vec3(.74,.72,.79):vec3(.29,.005,.019);
        float a=clamp(dark+spill*.67,0.,.98)*(1.-smoothstep(49.,150.,-z));
        gl_FragColor=vec4(color*spill,a);
      }`,
  });
}
export function makeTraffic(scene, count) {
  const fleet = [
    [0, 0xfff9ef],
    [3, 0x246779],
    [1, 0xf0eff6],
    [2, 0x1e294d],
    [4, 0x294c9b],
    [3, 0xded9e6],
    [0, 0x1e54aa],
    [2, 0x882e3b],
    [4, 0xff9537],
    [0, 0x1f2441],
    [1, 0x4c7488],
    [2, 0xe9e4d8],
    [0, 0xb1bdd7],
    [4, 0x981336],
    [0, 0xeeebe5],
  ];
  const geometry = models.map((_, i) => vehicle(i));
  const spin = { value: 0 };
  const fleetMaterials = fleet.map(
    ([, color]) =>
      new T.ShaderMaterial({
        uniforms: {
          coat: { value: new T.Color(color).convertLinearToSRGB() },
          spin,
        },
        side: T.DoubleSide,
        vertexShader: bodyVertex,
        fragmentShader: bodyFragment,
      }),
  );
  const base = new T.PlaneGeometry(4.4, 10).rotateX(-Math.PI / 2);
  const shadows = [contact(false), contact(true)];
  function make(i, opposite) {
    const idx = i % fleet.length;
    const body = new T.Mesh(geometry[fleet[idx][0]], fleetMaterials[idx]);
    const shadow = new T.Mesh(base, shadows[opposite ? 1 : 0]);
    shadow.renderOrder = -2;
    shadow.position.y = 0.005;
    body.add(shadow);
    scene.add(body);
    return body;
  }
  const cars = Array.from({ length: count }, (_, i) => make(i, false));
  const incoming = Array.from({ length: 16 }, (_, i) => make(i * 7 + 3, true));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [key, val] of [
    [0, "#fff"],
    [0.16, "#ffffff64"],
    [0.46, "#ffffff15"],
    [1, "#fff0"],
  ])
    glow.addColorStop(key, val);
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(canvas);
  function position(car, cx, gap, opposite, curve, reverse) {
    car.visible = reverse ? gap < 0 && gap > -154 : gap > -5.7 && gap < 255;
    if (!car.visible) return;
    car.position.set(cx + curve(gap), 0, -gap);
    car.rotation.y =
      (opposite ? Math.PI : 0) -
      Math.atan(0.5 * (curve(gap + 1) - curve(gap - 1)));
    car.children[0].visible = Math.abs(gap) < 129;
  }
  function update(state, curve, reverse = false) {
    spin.value = state.time * 41;
    for (const [i, car] of cars.entries()) {
      const { gap, x, priorX } = state.cars[i];
      const wrapped = reverse && gap > trafficLoop - 155;
      position(
        car,
        wrapped ? priorX : x,
        wrapped ? gap - trafficLoop : gap,
        false,
        curve,
        reverse,
      );
    }
    for (const [i, car] of incoming.entries()) {
      const z = state.distance + state.time * (i % 2 ? 19 : 27);
      const gap =
        ((i * 19.4 + Math.sin(i * 12.32) * 9 + 330 - (z % 310)) % 310) - 11;
      position(
        car,
        i % 2 ? -12.36 : -16.02,
        reverse && gap > 150 ? gap - 310 : gap,
        true,
        curve,
        reverse,
      );
    }
  }
  return { update, map };
}
