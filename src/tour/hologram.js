import * as T from "three";
import { mod, size, tau } from "./kit";
import { turn } from "./shaders";

// A projection in the open part of the harbor. Body rings describe the
// rising rostrum, ventral pouch, arched back and narrow caudal peduncle.
// Flukes, fins and the head all bend from the same longitudinal coordinate.
function surface() {
  const xyz = [],
    uv = [],
    section = [],
    index = [];
  function grid(w, h, kind, at) {
    const start = xyz.length / 3;
    for (let i = 0; i <= w; i++)
      for (let j = 0; j <= h; j++) {
        const u = i / w,
          v = j / h;
        xyz.push(...at(u, v));
        uv.push(u, v);
        section.push(kind);
        if (!i || !j) continue;
        const n = start + i * (h + 1) + j;
        index.push(n - h - 2, n - 1, n, n, n - h - 1, n - h - 2);
      }
  }
  const spine = [
    [-10, 0.2, 0.2, 0.19],
    [-8.2, 0.13, 0.55, 0.39],
    [-6.7, 0.12, 0.72, 0.61],
    [-4.3, 0.19, 1.03, 0.88],
    [-1.4, 0.13, 1.65, 1.32],
    [1, 0.07, 1.92, 1.7],
    [3.7, -0.01, 1.93, 1.82],
    [5.1, -0.12, 1.75, 1.8],
    [7, -0.09, 1.35, 1.46],
    [8.7, 0.033, 0.97, 0.99],
    [9.61, 0.19, 0.58, 0.57],
    [9.95, 0.33, 0.05, 0.024],
  ];
  function profile(t) {
    const d = Math.min(spine.length - 1.0001, t * (spine.length - 1)),
      i = Math.floor(d),
      f = d - i;
    return spine[i].map((b, k) => {
      const a = spine[Math.max(0, i - 1)][k],
        c = spine[i + 1][k],
        d = spine[Math.min(i + 2, spine.length - 1)][k];
      return (
        b +
        0.5 *
          f *
          (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
      );
    });
  }
  grid(96, 48, 0, (u, v) => {
    const [x, y, h, w] = profile(u);
    return [x, y + h * Math.sin(v * tau), w * Math.cos(v * tau)];
  });
  for (const s of [-1, 1]) {
    grid(22, 10, 1, (u, v) => {
      const p = v * 2 - 1;
      const half =
        (0.46 + 0.82 * Math.sin(Math.PI * u) ** 0.74) * (1 - 0.81 * u);
      return [
        -9.69 - 1.23 * u + half * p,
        0.41 + 0.96 * u * u - 0.86 * u - 0.22 * p * p,
        s * u * 4.32,
      ];
    });
    grid(26, 9, 2, (u, v) => {
      const a = v * 2 - 1;
      const bulge = 0.63 * Math.sin(u * Math.PI) ** 0.72 + 0.26 * (1 - u);
      return [
        2.94 - u * 4.77 + bulge * a,
        -0.56 - 1.86 * Math.sin(u * 2.16) - 0.24 * a * u,
        s * (1.25 + u * 3.69),
      ];
    });
    grid(10, 7, 3, (u, v) => [
      -2.88 - 1.51 * u - v * 0.91,
      1.29 + v * 0.967 * (1 - u),
      s * 0.14 * (1 - v),
    ]);
    grid(14, 14, 4, (u, v) => {
      const r = v * 0.128;
      return [
        5.08 + Math.cos(tau * u) * r,
        -0.029 + Math.sin(tau * u) * r,
        s * 1.81,
      ];
    });
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("kind", new T.Float32BufferAttribute(section, 1));
  return geo;
}
const vertexShader =
  turn +
  `
 uniform float clock;
 attribute float kind;
 varying vec3 p,local;
 varying vec2 st;
 flat varying float segment;
 void main(){
    st=uv;segment=kind;local=position;
    float phase=clock*2.094395;
    vec3 a=position;
    float wave=(1.-smoothstep(-11.,5.,a.x));
    a.y+=wave*wave*3.43*cos(phase+a.x*.207)+.21*sin(phase);
    a.z+=.69*wave*sin(phase*.6+.2*a.x);
    if(kind==2.)a.y+=uv.x*1.51*sin(phase*.6);
    p=(modelMatrix*vec4(a,1.)).xyz;
    p.x+=curve(modelMatrix[3].z);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }
`;
const fragmentShader = `
 varying vec3 p,local;
 varying vec2 st;
 flat varying float segment;
 uniform float clock;
 void main(){
   vec3 n=normalize(cross(dFdx(p),dFdy(p)));
   vec3 v=normalize(cameraPosition-p);
   float rim=pow(clamp(1.-abs(dot(n,v)),0.,1.),1.7);
   vec2 fishGrid=st*vec2(57.,36.);
   if(segment>0.)fishGrid*=.29;
   vec2 widths=fwidth(fishGrid);
   vec2 mask=smoothstep(vec2(.009),.041+.55*widths,abs(fract(fishGrid)-.5));
   float line=1.-mask.x*mask.y;
   float scan=sin(82.*p.y-clock*9.);
   float wipe=pow(max(.0,cos(local.x*.37+clock*2.51)),12.);
   float ventral=1.-smoothstep(-1.7,.7,local.y);
   vec3 light=mix(vec3(.006,.29,1.37),vec3(.054,1.21,1.74),ventral);
   float pleat=smoothstep(.39,.87,cos(st.y*276.))*ventral*smoothstep(.23,.74,st.x);
   vec3 hue=light*(.4+.46*line+.23*pleat+.36*wipe+.071*scan);
   hue+=mix(vec3(1.06,.07,1.91),vec3(.24,2.,2.3),ventral)*rim*2.5;
   if(segment==0.){
     float mouth=abs(local.y-(.018*(local.x-5.)*(local.x-5.)-.24));
     float head=smoothstep(5.23,6.14,local.x);
     hue*=1.-.82*head*(1.-smoothstep(.03,.106,mouth));
     float gill=pow(max(0.,cos(21.*local.z+local.x*1.2)),4.);
     hue+=vec3(.34,.41,.52)*gill*ventral*smoothstep(.81,4.,local.x);
   }
   if(segment==4.)hue=vec3(1.87,3.28,3.61);
   float a=(.61+.32*rim+.057*line)*(1.-smoothstep(86.,151.,abs(p.z)));
   gl_FragColor=vec4(hue,a);
 }
`;

export function hologram(root, uniforms) {
  const mesh = new T.Mesh(
    surface(),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: true,
    }),
  );
  mesh.renderOrder = 280;
  mesh.frustumCulled = false;
  root.add(mesh);
  function update(time, station) {
    const z = mod(station - 362 + size / 2, size) - size / 2,
      t = (tau * (time - 6.81)) / 15;
    mesh.visible = Math.abs(z) < 152;
    mesh.position.set(15 * Math.sin(t), 13.09 + 1.68 * Math.cos(2 * t), z);
    mesh.rotation.set(
      -0.29,
      -0.39 - 0.12 * Math.cos(t),
      0.09 + 0.09 * Math.cos(t * 3),
      "YXZ",
    );
    mesh.scale.setScalar(1.21);
  }
  return {
    update,
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
