import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sin, cos, sat, max, min, PI, ground } from "./track.js";
const tau = 2 * PI,
  V = T.Vector3;
const chassis = `
uniform float stopLight;
void main(){
 if(mirror&&wp.y<0.)discard;
 vec3 n=normalize(wn);
 vec3 view=normalize(eye-wp);
 vec3 paint=vCol;
 float metal=0.,polish=.28;
 float shine=26.,rust=0.;
 float id=st.x;
 if(id<1.5){
   float edge=smoothstep(.88,1.14,abs(vLocal.x))+.6*(1.-smoothstep(.55,.86,vLocal.y));
   float v=noise3(vLocal*4.7)*.48+noise3(vLocal*13.)*.28+noise3(vLocal*39.)*.16+noise3(vLocal*116.)*.08;
   float drips=noise3(vLocal*vec3(66.,3.,41.));
   float q=v+.105*edge+.071*drips;
   rust=smoothstep(.655,.721,q);
   float oxidation=smoothstep(.22,.75,noise3(vLocal*vec3(17.,8.,17.)));
   vec3 res=mix(vec3(.216,.092,.046),vec3(.635,.276,.112),oxidation);
   vec3 chip=mix(paint*(.77+.2*v+.17*drips),vec3(.35,.24,.16),smoothstep(.657,.69,q));
   vec3 patina=mix(chip,res,rust);
   paint=mix(paint,patina,level(2.));
   n=normalize(n+vec3(dFdx(q),0.,dFdy(q))*.24*level(4.));
   metal=mix(.24,.04,rust);shine=mix(104.,9.,rust);polish=.65-.56*rust;
 }else if(id<2.5){
   float spot=.5*noise3(vLocal*15.)+.5*noise3(vLocal*82.);
   paint*=.63+.57*spot;shine=132.;metal=.83;polish=.99;
 }else if(id<3.5){
   float dirty=level(3.)*noise3(vLocal*28.);
   paint+=vec3(.16,.079,.035)*dirty;
   polish=.046;shine=19.;
 }else if(id<4.5){
   float band=sin(st.y*57.+wp.y*184.);
   paint+=vec3(.08,.03,.01)*band;polish=.61;shine=61.;metal=.21;
 }else if(id<5.5){polish=.88;shine=98.;metal=.64;}
 else if(id<6.5){polish=.13;shine=17.;metal=.01;}
 else{polish=.48;shine=85.;metal=.39;}
 float fres=pow(1.-max(0.,dot(n,view)),3.35);
 float ao=st.y;
 float grime=noise3(vLocal*vec3(25.,3.,13.));
 if(id<1.5||id>6.5){
   paint+=vec3(.096,.035,.009)*smoothstep(.61,.85,grime)*level(4.);
   ao*=.78+.22*smoothstep(.68,1.58,vLocal.y);
 }
 vec3 c=shade(paint,n,ao,shine,polish*.91);
 vec3 refl=reflect(-view,n);
 vec3 env=mix(vec3(.55,.32,.187),vec3(.965,.78,.61),smoothstep(-.26,-.088,refl.y));
 env=mix(env,vec3(.225,.148,.117),smoothstep(-.082,.05,refl.y));
 env=mix(env,sky(refl)*.93,smoothstep(.065,.28,refl.y));
 float clarity=mix(.16,metal,level(4.));
 c=mix(c,env,clarity*mix(.89,1.,fres)*level(4.));
 // Sunlight grazes the rounded shoulders and the worn lip of the bumper.
 float rim=pow(clamp(1.-abs(dot(n,view)),0.,1.),2.15);
 vec3 amber=vec3(1.,.69,.32);
 float gleam=smoothstep(.06,.49,n.y)*(.05+.22*metal+.16*polish);
 c+=level(6.)*amber*gleam;
 c+=level(10.)*rim*amber*polish*(.21+.56*max(0.,dot(n,sun)));
 c+=level(10.)*fres*vec3(.96,.71,.37)*(.08+.55*polish)*(.39+.61*max(0.,dot(n,sun)));
 if(id>3.5&&id<4.5){
   float rings=sin(132.*vLocal.y+16.*sin(vLocal.x*35.));
   c+=paint*vec3(1.2,.62,.33)*(.17+.036*rings+stopLight*1.52);
 }
 if(id>2.5&&id<3.5){
  float tread=smoothstep(.37,.52,length(vLocal.yz));
  c+=vec3(.145,.097,.06)*tread*(.52+grime)*level(4.);
 }
 if(id>7.5)c+=paint*.99;
 c=mix(vCol*(.83+.19*max(0.,dot(n,sun))),c,level(2.));
 gl_FragColor=vec4(atmosphere(c,wp),1.);
}`;
const silk = `
void main(){
 vec3 n=normalize(wn);
 vec2 uv=st;
 float rip=noise2(uv*22.)+.35*noise2(uv*89.);
 float mask=uv.x+.059*rip;
 if(level(2.)>.5){
  if(mask>1.014||uv.y<.013*rip||uv.y>.989+.011*rip)discard;
  if(mask>.54+4.6*abs(uv.y-.16)||mask>.71+4.*abs(uv.y-.45)||mask>.83+8.*abs(uv.y-.83))discard;
  if(length((uv-vec2(.55,.4))*vec2(1.,.87))<.067*rip||length(uv-vec2(.345,.701))<.031*rip)discard;
 }
 float fibre=.93+.06*sin(uv.x*650.)*sin(uv.y*490.);
 float hem=step(.014,min(min(uv.y,1.-uv.y),uv.x));
 vec3 red=vec3(.42,.016,.012)*(.75+.25*hem)*(.83+.31*rip+.042*sin(uv.x*49.))*fibre;
 float glow=abs(dot(n,sun));
 float d=dot(normalize(eye-wp),-sun);
 vec3 c=red*(.54+.7*max(0.,dot(n,-sun)))+vec3(1.,.268,.055)*level(7.)*(.012+.8*pow(glow,3.7)+.067*max(0.,d))*(.84+.39*rip);
 gl_FragColor=vec4(atmosphere(mix(vec3(.87,.085,.091),c,level(2.)),wp),1.);
}`;
const steel = 0xa19787,
  iron = 0x3d3735,
  tire = 0x211e20,
  black = 0x120e11,
  silver = 0xd4c6ad,
  brass = 0xd59954;
// Batch the body, each axle assembly and the cloth separately. All shading
// uses vehicle-local coordinates so the corrosion never swims over the paint.
function batch() {
  const list = [];
  function add(mesh, color, mode, ao = 1) {
    let g = mesh.index ? mesh.toNonIndexed() : mesh;
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    let c = new Float32Array(count * 3),
      s = new Float32Array(count * 2);
    const rgb = new T.Color().setHex(color, T.LinearSRGBColorSpace).toArray();
    for (let i = 0; i < count; i++) {
      c.set(rgb, i * 3);
      s[i * 2] = mode;
      s[i * 2 + 1] = ao;
    }
    g.setAttribute("tint", new T.BufferAttribute(c, 3));
    g.setAttribute("uv", new T.BufferAttribute(s, 2));
    list.push(g);
  }
  function box(c, m, x, y, z, w, h, d, r = 0, rot = [0, 0, 0], ao = 1) {
    const g = r
      ? new RoundedBoxGeometry(w, h, d, 1, r)
      : new T.BoxGeometry(w, h, d);
    g.applyQuaternion(
      new T.Quaternion().setFromEuler(new T.Euler(...rot)),
    ).translate(x, y, z);
    add(g, c, m, ao);
  }
  function rod(c, m, a, b, r, sides = 12, r2 = r) {
    const l = new V(...a),
      v = new V(...b).sub(l);
    const g = new T.CylinderGeometry(r2, r, v.length(), sides);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new V(0, 1, 0),
        v.clone().normalize(),
      ),
    ).translate(...l.addScaledVector(v, 0.5).toArray());
    add(g, c, m);
  }
  function ring(c, m, p, r, t, rot = [0, 0, 0], n = 24) {
    const g = new T.TorusGeometry(r, t, 7, n);
    g.applyQuaternion(
      new T.Quaternion().setFromEuler(new T.Euler(...rot)),
    ).translate(...p);
    add(g, c, m);
  }
  function loft(c, m, rows) {
    const pos = [],
      ind = [];
    for (const [z, w, top, bot, bevel] of rows) {
      const r = bevel;
      for (const [x, y] of [
        [-w + r, top],
        [w - r, top],
        [w - 0.18 * r, top - 0.31 * r],
        [w, top - r],
        [w - 0.017, bot + r],
        [w - r, bot],
        [-w + r, bot],
        [-w + 0.017, bot + r],
        [-w, top - r],
        [-w + 0.18 * r, top - 0.31 * r],
      ])
        pos.push(x, y, z);
    }
    for (let j = 0; j < rows.length - 1; j++)
      for (let i = 0; i < 10; i++) {
        const a = j * 10 + i,
          b = j * 10 + ((i + 1) % 10);
        ind.push(a, a + 10, b, b, a + 10, b + 10);
      }
    const end = (rows.length - 1) * 10;
    for (let j = 1; j < 9; j++)
      ind.push(0, j, j + 1, end, end + j + 1, end + j);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(ind);
    g.computeVertexNormals();
    add(g, c, m);
  }
  return {
    box,
    rod,
    ring,
    loft,
    finish() {
      return mergeGeometries(list);
    },
  };
}
function casing(c, kind, hero) {
  const k = batch(),
    { box, rod, ring, loft } = k;
  box(iron, 7, 0, 0.59, 0, 1.76, 0.31, 3.92, 0.1);
  box(black, 3, 0, 0.724, 0, 1.96, 0.13, 4.28, 0.035);
  loft(c, 1, [
    [-2.3, 0.87, 1.03, 0.74, 0.066],
    [-2.04, 1.047, 1.17, 0.68, 0.093],
    [-1.42, 1.095, 1.245, 0.72, 0.128],
    [-0.9, 1.04, 1.25, 0.69, 0.124],
    [0.3, 0.997, 1.206, 0.69, 0.089],
    [1.18, 1.079, 1.26, 0.7, 0.14],
    [1.8, 1.067, 1.282, 0.72, 0.126],
    [2.17, 0.979, 1.185, 0.72, 0.071],
  ]);
  // Oversized haunches, door shuts, hoops, side steps and shock towers
  for (const s of [-1, 1]) {
    box(c, 1, s * 0.965, 1.085, 1.38, 0.276, 0.356, 1.1, 0.15);
    box(c, 1, s * 0.972, 1.09, -1.41, 0.269, 0.313, 1.04, 0.116);
    rod(steel, 2, [s * 1.03, 0.65, -0.83], [s * 1.03, 0.65, 0.79], 0.044);
    box(black, 3, 1.01 * s, 0.987, 0.515, 0.012, 0.41, 0.015);
    box(silver, 2, 1.012 * s, 1.119, 0.36, 0.045, 0.038, 0.17, 0.014);
    rod(iron, 7, [s * 0.36, 0.5, 1.91], [s * 1.081, 0.46, 1.485], 0.067);
    for (const z of [-1.42, 1.45]) {
      rod(
        steel,
        2,
        [s * 0.6, 0.891, z + 0.28],
        [s * 1.12, 0.44, z + 0.174],
        0.04,
      );
      box(iron, 7, s * 1.025, 0.59, z, 0.33, 0.112, 0.21);
      rod(
        iron,
        7,
        [s * 0.83, 1.07, z + 0.29],
        [s * 1.06, 0.46, z + 0.32],
        0.06,
      );
      if (hero)
        for (let i = 0; i < 9; i++) {
          const t = i / 9;
          ring(
            brass,
            7,
            [s * (0.85 + 0.21 * t), 1.04 - 0.54 * t, z + 0.29],
            0.069,
            0.012,
            [1.57, s * 0.34, 0],
            10,
          );
        }
    }
    rod(iron, 7, [s * 0.9, 1.22, -0.61], [s * 1.18, 1.37, -0.58], 0.024);
    box(c, 1, s * 1.184, 1.39, -0.58, 0.22, 0.135, 0.107, 0.04);
    box(steel, 2, s * 1.18, 1.39, -0.523, 0.175, 0.101, 0.015);
  }
  const high = kind === 1 ? 2.12 : 1.84;
  if (kind === 1) {
    rod(iron, 7, [-0.79, 0.74, 2.259], [-1.008, 2.936, 1.865], 0.039);
    loft(c, 1, [
      [-1.38, 0.97, 1.42, 1.02, 0.08],
      [-0.85, 1.0, high, 1.02, 0.081],
      [1.79, 1.008, high, 1.05, 0.088],
      [2.031, 0.966, high - 0.106, 1.03, 0.067],
    ]);
    box(iron, 7, 0, 1.526, 2.062, 1.88, 0.99, 0.074);
    box(black, 5, 0, 1.776, 2.106, 1.672, 0.31, 0.04);
    for (let j = -3; j <= 3; j++)
      box(steel, 7, j * 0.236, 1.57, 2.14, 0.024, 0.88, 0.04);
    ring(tire, 3, [-0.19, 1.51, 2.26], 0.322, 0.129);
    rod(iron, 7, [-0.19, 1.51, 2.16], [-0.19, 1.51, 2.32], 0.214);
    for (let j = -3; j <= 3; j++)
      rod(
        steel,
        2,
        [j * 0.265, 2.08, 1.5],
        [j * 0.3, 2.47, 1.55],
        0.053,
        8,
        0.005,
      );
  } else {
    loft(c, 1, [
      [-1.29, 0.94, 1.216, 1.095, 0.045],
      [-0.61, 0.795, 1.758, 1.17, 0.085],
      [-0.32, 0.773, 1.826, 1.17, 0.105],
      [0.3, 0.792, high, 1.17, 0.095],
      [0.65, 0.847, 1.765, 1.15, 0.091],
      [1.62, 0.931, 1.229, 1.09, 0.062],
    ]);
    box(black, 5, 0, 1.526, -0.95, 1.511, 0.073, 0.824, 0.034, [0.668, 0, 0]);
    const slant = 0.511;
    box(
      black,
      3,
      0,
      1.523,
      1.133,
      1.473,
      0.038,
      1.069,
      0.016,
      [slant, 0, 0],
      0.58,
    );
    for (const s of [-1, 1]) {
      box(black, 5, s * 0.836, 1.498, -0.05, 0.038, 0.428, 1.406, 0.018, [
        0,
        0,
        s * 0.24,
      ]);
      box(c, 1, s * 0.846, 1.498, 0.36, 0.056, 0.526, 0.101, 0.021, [
        0,
        0,
        s * 0.24,
      ]);
      rod(steel, 2, [s * 0.744, 1.796, 0.5], [s * 0.855, 1.288, 1.71], 0.033);
      box(iron, 7, s * 0.858, 1.287, 1.709, 0.12, 0.041, 0.18);
      box(iron, 7, s * 0.635, 1.871, -0.055, 0.055, 0.039, 1.071, 0.015);
      rod(iron, 7, [s * 0.62, 1.85, -0.648], [s * 0.81, 1.231, -1.42], 0.036);
    }
    for (let j = 0; j < 7; j++) {
      let t = j / 6;
      box(
        j === 0 ? steel : 0x463427,
        7,
        0,
        1.807 - 0.48 * t,
        0.646 + 0.92 * t,
        1.165 + 0.154 * t,
        0.036,
        0.113,
        0.014,
        [-0.12, 0, 0],
        0.71,
      );
      if (hero)
        box(
          steel,
          2,
          0,
          1.826 - 0.48 * t,
          0.7 + 0.92 * t,
          1.17 + 0.154 * t,
          0.007,
          0.014,
        );
    }
    for (let j = -1; j <= 1; j++)
      rod(iron, 7, [0.43 * j, 1.82, 0.58], [0.43 * j, 1.31, 1.64], 0.019, 7);
    if (kind === 2) {
      box(iron, 7, 0, 1.449, 1.95, 2.056, 0.084, 0.332, 0.03);
      for (const x of [-0.638, 0.638])
        box(steel, 7, x, 1.333, 1.931, 0.057, 0.305, 0.163);
    }
  }
  // Trunk lip, centre seam and pressed steel bumper
  box(c, 1, 0, 0.954, 2.16, 1.975, 0.455, 0.122, 0.059);
  box(iron, 7, 0, 1.194, 2.097, 1.754, 0.022, 0.052, 0.009);
  box(steel, 2, 0, 0.69, 2.183, 2.052, 0.181, 0.229, 0.064);
  box(iron, 7, 0, 0.625, 2.185, 1.828, 0.078, 0.103);
  for (const s of [-1, 1]) {
    box(iron, 7, s * 0.625, 0.965, 2.224, 0.008, 0.39, 0.008);
    box(c, 1, s * 0.801, 0.981, 2.197, 0.358, 0.337, 0.07, 0.035);
    rod(black, 3, [s * 0.8, 1, 2.222], [s * 0.8, 1, 2.263], 0.137, 28);
    ring(steel, 2, [s * 0.8, 1, 2.263], 0.115, 0.017);
    rod(
      0x941e11,
      4,
      [s * 0.8, 1, 2.252],
      [s * 0.8, 1, 2.287],
      0.097,
      24,
      0.085,
    );
    ring(0xd62d15, 4, [s * 0.8, 1, 2.29], 0.074, 0.009);
    box(iron, 7, s * 0.705, 0.682, 2.276, 0.071, 0.18, 0.02, 0.009);
    for (const z of [-1.88, 1.94])
      box(iron, 7, s * 0.58, 0.53, z, 0.157, 0.257, 0.155);
    if (hero) {
      rod(iron, 7, [s * 0.552, 1.223, 1.94], [s * 0.553, 1.234, 2.122], 0.018);
      for (const xx of [0.944, 0.656, 0.061])
        for (const y of [0.829, 1.098])
          rod(steel, 2, [s * xx, y, 2.209], [s * xx, y, 2.248], 0.014, 6);
      for (let j = 0; j < 8; j++)
        rod(
          steel,
          2,
          [s * (0.24 + j * 0.041), 1.22, 2.03],
          [s * (0.24 + j * 0.041), 1.228, 2.03],
          0.009,
          6,
        );
      ring(0xd84a1c, 6, [s * 0.6, 0.516, 2.186], 0.06, 0.018);
    }
  }
  box(iron, 7, 0, 0.997, 2.224, 0.434, 0.13, 0.025, 0.011);
  for (let j = -2; j <= 2; j++)
    box(
      silver,
      2,
      j * 0.067,
      1.003,
      2.239,
      0.038,
      0.071,
      0.008,
      0,
      [0, 0, -0.38],
    );
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.221;
    rod(iron, 7, [x, 0.566, 1.22], [x, 0.56, 2.38], 0.092);
    rod(steel, 2, [x, 0.56, 2.172], [x, 0.56, 2.406], 0.103, 22);
    rod(black, 3, [x, 0.56, 2.406], [x, 0.56, 2.412], 0.09, 22);
    ring(0xc69768, 2, [x, 0.56, 2.415], 0.097, 0.008);
  }
  if (hero) {
    rod(iron, 7, [-0.79, 0.74, 2.259], [-1.008, 2.936, 1.865], 0.029);
    for (let i = 0; i < 14; i++) {
      const t = i / 14;
      rod(
        i % 3 === 0 ? steel : 0x614737,
        7,
        [-0.79 - 0.218 * t, 0.74 + 2.196 * t, 2.259 - 0.394 * t],
        [-0.798 - 0.218 * t, 0.8 + 2.196 * t, 2.246 - 0.394 * t],
        0.034,
      );
    }
    box(iron, 7, -0.859, 1.29, 2.145, 0.175, 0.085, 0.24, 0.029);
    rod(steel, 2, [-1.008, 2.91, 1.86], [-1.008, 2.955, 1.86], 0.05);
    box(iron, 7, 0, 1.888, -0.01, 0.46, 0.14, 0.37, 0.027);
    box(steel, 2, 0, 1.982, -0.047, 0.525, 0.144, 0.453, 0.067);
    box(black, 3, 0, 1.985, 0.182, 0.332, 0.066, 0.021);
    for (let i = -2; i <= 2; i++)
      box(steel, 2, 0.048 * i, 1.985, 0.196, 0.007, 0.062, 0.012);
  }
  if (kind === 3)
    for (const s of [-1, 1]) {
      rod(iron, 7, [s * 0.985, 1.11, 1.37], [s * 1.051, 2.19, 1.31], 0.062);
      rod(silver, 2, [s * 1.051, 2.19, 1.31], [s * 1.051, 2.28, 1.36], 0.072);
    }
  return k.finish();
}
function wheel(big) {
  const k = batch(),
    { box, rod, ring } = k;
  rod(tire, 3, [-0.191, 0, 0], [0.191, 0, 0], 0.49, 36);
  rod(iron, 7, [-0.215, 0, 0], [0.215, 0, 0], 0.311, 28);
  for (const side of [-1, 1]) {
    ring(tire, 3, [side * 0.154, 0, 0], 0.387, 0.08, [0, PI / 2, 0]);
    ring(steel, 2, [side * 0.227, 0, 0], 0.29, 0.025, [0, PI / 2, 0]);
    ring(black, 3, [side * 0.232, 0, 0], 0.208, 0.047, [0, PI / 2, 0]);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      box(
        steel,
        7,
        side * 0.252,
        0.148 * cos(a),
        0.148 * sin(a),
        0.04,
        0.224,
        0.043,
        0,
        [a, 0, 0],
      );
      if (big)
        rod(
          silver,
          2,
          [side * 0.256, 0.114 * cos(a), 0.114 * sin(a)],
          [side * 0.285, 0.114 * cos(a), 0.114 * sin(a)],
          0.023,
          6,
        );
    }
  }
  rod(iron, 7, [-0.292, 0, 0], [0.292, 0, 0], 0.099, 16);
  const n = big ? 23 : 16;
  for (let i = 0; i < n; i++)
    for (const side of [-1, 1]) {
      const a = ((i + (side === 1 ? 0.3 : 0)) * tau) / n;
      box(
        0x3c312c,
        3,
        side * 0.118,
        0.515 * cos(a),
        0.515 * sin(a),
        0.266,
        0.078,
        0.103,
        0,
        [a, side * 0.28, 0],
      );
      if (big)
        box(
          0x2b2423,
          3,
          side * 0.196,
          0.476 * cos(a),
          0.476 * sin(a),
          0.088,
          0.086,
          0.071,
          0,
          [a, side * 0.13, 0],
        );
    }
  return k.finish();
}
function pennant(body, mat) {
  const geo = new T.PlaneGeometry(1, 1, 35, 21),
    p = geo.attributes.position,
    uv = geo.attributes.uv;
  const flag = new T.Mesh(geo, mat);
  body.add(flag);
  flag.frustumCulled = false;
  return (t, speed, turn) => {
    for (let j = 0; j < p.count; j++) {
      const u = uv.getX(j),
        v = uv.getY(j);
      const a = u * 9 - t * (6 + speed * 0.186) + v * 0.76;
      const wave = sin(a) + 0.35 * sin(a * 1.8 + v * 2.4);
      const fly = sat(speed / 27);
      p.setXYZ(
        j,
        -0.898 -
          0.103 * v -
          u * (1.16 + turn * 0.17 + 0.105 * sin(t * 5)) +
          0.125 * u * wave,
        1.89 +
          v * 0.985 +
          u * (-0.293 + 0.136 * wave + 0.08 * sin(t * 4) - 0.61 * (1 - fly)),
        2.055 - 0.18 * v + u * (0.32 + fly * 0.53 + 0.21 * cos(a)),
      );
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
export function garage(scene, light) {
  const mat = light.mat(chassis, { side: T.DoubleSide });
  const fabric = light.mat(silk, { side: T.DoubleSide });
  const tyre = wheel(true),
    lite = wheel(false);
  const k = batch();
  k.rod(tire, 3, [-0.237, 0, 0], [0.237, 0, 0], 0.537, 14);
  k.rod(steel, 2, [-0.242, 0, 0], [0.242, 0, 0], 0.275, 10);
  const distant = k.finish();
  const shade = light.mat(
    `
 void main(){
 float d=length((st-.5)*2.);float a=.66*(1.-smoothstep(.38,1.,d))*level(5.);
 gl_FragColor=vec4(.079,.024,.01,a);}`,
    { transparent: true, depthWrite: false },
  );
  const result = [];
  for (const [i, c] of [
    0x179690, 0x986833, 0x985044, 0xa69b81, 0x273235, 0x64422b,
  ].entries()) {
    const root = new T.Group(),
      body = new T.Group();
    root.add(body);
    scene.add(root);
    const kind = [0, 2, 0, 3, 2, 1][i];
    body.add(new T.Mesh(casing(c, kind, !i), mat));
    const flag = i && kind !== 1 ? null : pennant(body, fabric);
    const wheels = [];
    for (const s of [-1, 1])
      for (const z of [-1.42, 1.45]) {
        const w = new T.Mesh(i ? lite : tyre, mat);
        root.add(w);
        w.position.set(s * 1.135, 0.545, z);
        wheels.push(w);
      }
    const shadow = new T.Mesh(new T.PlaneGeometry(3.5, 6.6), shade);
    shadow.rotation.x = -PI / 2;
    shadow.layers.set(2);
    root.add(shadow);
    if (kind === 1) root.scale.set(1.18, 1.18, 1.18);
    result.push({
      root,
      body,
      update(p, t, turn, far = false) {
        const { x, d, y, base, yaw, pitch } = p;
        if (!i) light.U.stopLight.value = p.brake || 0;
        root.position.set(x, y, -d);
        root.rotation.y = yaw;
        shadow.position.y = base - y + 0.074;
        shadow.rotation.x = -PI / 2 + pitch;
        const incline = ground(x + 1, d) - ground(x - 1, d);
        const bob = 0.018 * sin(2.5 * d) + 0.012 * cos(d * 1.25 + 2 * i);
        body.rotation.set(
          pitch * 0.86,
          0.018 * turn,
          incline * 0.38 - 0.056 * turn,
        );
        body.position.y = bob;
        for (const w of wheels) {
          if (i) w.geometry = far ? distant : lite;
          const wx = x + cos(yaw) * w.position.x + sin(yaw) * w.position.z;
          const wd = d + sin(yaw) * w.position.x - cos(yaw) * w.position.z;
          const floor = ground(wx, wd);
          const tilt = -pitch * w.position.z;
          w.position.y =
            0.544 +
            max(tilt - 0.16, min(tilt + 0.17, (floor - y) / root.scale.y));
          w.rotation.set(
            -d / 0.55,
            w.position.z < 0 ? -0.29 * turn : 0,
            0,
            "YXZ",
          );
        }
        if (flag) flag(t, p.speed, turn);
      },
    });
  }
  return result;
}
