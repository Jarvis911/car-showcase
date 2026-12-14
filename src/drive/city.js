import * as T from "three";

// All scenery is in metres. The camera stays near the origin and the expressway
// scrolls beneath the car. Shared curvature keeps the surface, traffic and props aligned.
const curve = `
 uniform vec2 bend;
 float sweep(float z) {
   float d=max(-z,0.);
   return d*d*(bend.x+bend.y*min(d,240.)*.004);
 }
`;
const fog = `
 vec3 mist(vec3 color,float z){
   float d=max(0.,-z);
   return mix(color,vec3(1.,.678,.63),min(.96,1.-exp(-.0031*d-.000016*d*d)));
 }
`;
function mesh(scene, geometry, params) {
  const m = new T.Mesh(geometry, new T.ShaderMaterial(params));
  m.frustumCulled = false;
  scene.add(m);
  return m;
}
function texture(w, h, paint) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  paint(cv.getContext("2d"), w, h);
  const tex = new T.CanvasTexture(cv);
  tex.anisotropy = 4;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}
function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function sky(scene, uniforms) {
  // A distant layer of towers and sun behind the moving glass facades.
  const rand = random(81);
  const map = texture(2048, 1024, (g, w, h) => {
    let gradient = g.createLinearGradient(0, 0, 0, h);
    for (const [y, c] of [
      [0, "#364994"],
      [0.34, "#8b70ca"],
      [0.64, "#f48caa"],
      [0.85, "#ffb078"],
      [1, "#fff2af"],
    ])
      gradient.addColorStop(y, c);
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 540; i++) {
      g.fillStyle = i % 3 ? "#ffe1d008" : "#8c5d9c09";
      g.beginPath();
      g.ellipse(rand() * w, rand() * h, rand() * 240, rand() * 18, -0.04, 0, 7);
      g.fill();
    }
    gradient = g.createRadialGradient(1076, 848, 32, 1076, 848, 437);
    gradient.addColorStop(0, "#fffdd4");
    gradient.addColorStop(0.2, "#ffdf94b0");
    gradient.addColorStop(1, "#ffc67b00");
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffdf";
    g.beginPath();
    g.arc(1076, 848, 47, 0, 7);
    g.fill();
    for (let layer = 0; layer < 2; layer++)
      for (let x = 0; x < w;) {
        const y =
            730 +
            rand() * 215 +
            layer * 62 +
            100 * Math.exp(-(((x - 1076) / 153) ** 2)),
          width = 24 + rand() * 69;
        g.fillStyle = layer ? "#935e957a" : "#b87d9a69";
        g.fillRect(x, y, width, h);
        g.fillStyle = "#ffdeb65e";
        g.fillRect(x, y, width, 3);
        g.fillRect(x + width * 0.7, y, width * 0.14, h);
        for (let j = y + 6; j < h; j += 8)
          for (let k = x + 4; k < x + width - 5; k += 6)
            if (rand() < 0.27) g.fillRect(k, j, 3, 3);
        x += width + rand() * 11;
      }
  });
  const m = mesh(scene, new T.PlaneGeometry(2, 2), {
    depthWrite: false,
    depthTest: false,
    uniforms: { ...uniforms, skyMap: { value: map } },
    vertexShader: `
 varying vec2 p;void main(){p=position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `
 varying vec2 p;uniform sampler2D skyMap;uniform float pitch;
 void main(){vec2 uv=vec2(.5+.45*p.x,clamp((p.y-pitch+.025)*1.36,.003,.999));gl_FragColor=texture2D(skyMap,uv);}`,
  });
  m.renderOrder = -100;
}
function road(scene, uniforms) {
  const rand = random(13);
  const asphalt = texture(512, 512, (g, w, h) => {
    const data = g.createImageData(w, h);
    for (let i = 0; i < data.data.length; i += 4) {
      const c = (rand() + rand() + rand()) * 85;
      data.data.set([c, c, c, 255], i);
    }
    g.putImageData(data, 0, 0);
  });
  const plane = new T.PlaneGeometry(65, 395);
  plane.rotateX(-Math.PI / 2);
  plane.translate(0, -0.01, -187);
  mesh(scene, plane, {
    uniforms: { ...uniforms, asphalt: { value: asphalt } },
    vertexShader: `
 varying vec3 p;
 void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:
      curve +
      fog +
      `
 varying vec3 p;uniform sampler2D asphalt;uniform float travel;
 float line(float x,float w){float a=min(fwidth(x)*.55,.12)+.001;return 1.-smoothstep(w-a,w+a,abs(x));}
 void main(){
   float x=p.x-sweep(p.z),z=travel-p.z;
   vec2 uv=vec2(x,z);
   float grain=texture2D(asphalt,uv*.23).r-.5;
   float cloud=texture2D(asphalt,uv*vec2(.014,.002)).g;
   float lane=mod(x+1.85,3.7)-1.85;
   float dash=1.-smoothstep(1.6,1.72,abs(mod(z,10.)-5.));
   vec3 color=mix(vec3(.127,.145,.24),vec3(.27,.28,.435),smoothstep(1.,60.,-p.z));
   color+=.08*grain+.068*(cloud-.5)-.037*exp(-pow(abs(abs(lane)-.84)*2.,2.));
   float a=abs(x);
   color+=vec3(.26,.135,.105)*exp(-a*.35)*smoothstep(4.,80.,-p.z);
   color+=vec3(.13,.09,.145)*smoothstep(6.,10.,a);
   color+=mix(vec3(.51,.18,.27),vec3(.19,.33,.68),step(0.,x))*exp(-abs(a-9.58)*1.7)*(.18+cloud*.61);
   color*=.86+.14*smoothstep(-.88,-.53,sin(z*.261799+.15*x));
   color+=vec3(.19,.115,.055)*smoothstep(7.,10.,a)*pow(.5+.5*cos(z*.261799),4.);
   color+=vec3(.12,.096,.10)*smoothstep(2.,6.,a)*pow(abs(sin(z*1.17+cloud*.3)),12.)*(1.-smoothstep(0.,2.5,abs(a-8.)));
   float stripes=line(abs(lane)-1.85,.076)*dash*step(a,8.);
   color=mix(color,vec3(.95,.94,1.),stripes*.95);
   color=mix(color,x<0.?vec3(1.,.64,.08):vec3(.94,.92,1.),line(a-9.27,.104));
   color+=vec3(.83,.61,.28)*line(a-9.57,.05)*step(.96,fract(z*.5));
   gl_FragColor=vec4(mist(color,p.z),1.);
 }`,
  });
}
// Batch static quads with a material index to keep draw calls independent of skyline density.
function batch() {
  const pos = [],
    uv = [],
    colors = [],
    style = [];
  function quad(points, tint, kind = 0, w = 1, h = 1) {
    const c = new T.Color(tint).convertLinearToSRGB();
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(...points[i]);
      uv.push(i === 1 || i === 2 ? w : 0, i >= 2 ? h : 0);
      colors.push(c.r, c.g, c.b);
      style.push(kind);
    }
  }
  function box(x, y, z, w, h, d, tint, kind = 0) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2,
      f = z + d / 2,
      k = z - d / 2;
    quad(
      [
        [l, b, f],
        [r, b, f],
        [r, t, f],
        [l, t, f],
      ],
      tint,
      kind,
      w,
      h,
    );
    const a = x > 0 ? l : r;
    quad(
      [
        [a, b, f],
        [a, b, k],
        [a, t, k],
        [a, t, f],
      ],
      tint,
      kind,
      d,
      h,
    );
    quad(
      [
        [l, t, f],
        [r, t, f],
        [r, t, k],
        [l, t, k],
      ],
      tint,
    );
    if (t < 16)
      quad(
        [
          [l, b, f],
          [r, b, f],
          [r, b, k],
          [l, b, k],
        ],
        tint,
      );
  }
  function finish() {
    const geo = new T.BufferGeometry();
    for (const [key, data, size] of [
      ["position", pos, 3],
      ["uv", uv, 2],
      ["tint", colors, 3],
      ["kind", style, 1],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(data, size));
    return geo;
  }
  return { quad, box, finish };
}
function palm(rand) {
  return texture(512, 1024, (g) => {
    g.lineCap = "round";
    for (let y = 255; y < 1032; y += 4) {
      const x = 256 + 22 * Math.sin((y - 255) * 0.004);
      g.fillStyle = rand() < 0.43 ? "#492f43" : "#352939";
      g.fillRect(x - 9, y, 16 + y * 0.009, 5);
      g.fillStyle = "#d07747";
      g.fillRect(x - 9, y, 3, 5);
    }
    // Curved fronds with individually tapered leaflets.
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4,
        dx = Math.cos(a) * (125 + rand() * 122);
      const dy = 50 + Math.sin(a) * 124,
        arch = 100 + rand() * 185;
      const point = (t) => [
        256 + dx * t,
        255 + dy * t - arch * t * (1 - t) * 2,
      ];
      g.strokeStyle =
        i % 3 === 0 ? "#21343a" : i % 3 === 1 ? "#354936" : "#1c2833";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(256, 255);
      for (let j = 1; j <= 37; j++) {
        const [x, y] = point(j / 37);
        g.lineTo(x, y);
      }
      g.stroke();
      g.fillStyle = g.strokeStyle;
      for (let j = 2; j <= 44; j++) {
        const t = j / 45,
          [x, y] = point(t);
        for (let side of [-1, 1]) {
          const len = (20 + rand() * 48) * Math.sin(t * Math.PI) ** 0.64;
          const fall = side === 1 ? len : -len * 0.39;
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(
            x + dx * 0.1,
            y + fall * 0.25,
            x + dx * 0.15 * (1 - t),
            y + fall,
          );
          g.lineTo(...point(t + 0.035));
          g.fill();
        }
      }
    }
  });
}
function boards() {
  return texture(1024, 256, (g) => {
    g.fillStyle = "#0b2740";
    g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = "#9bede2";
    g.lineWidth = 5;
    g.strokeRect(9, 9, 1006, 238);
    g.fillStyle = "#fc3b4c";
    g.fillRect(38, 38, 95, 68);
    g.fillStyle = "white";
    g.font = "bold 52px Arial";
    g.fillText("01", 55, 91);
    g.font = "bold 66px Arial";
    g.fillText("Brickell", 169, 98);
    g.fillText("Biscayne Bay", 508, 98);
    g.font = "bold 92px Arial";
    for (let x = 80; x < 1000; x += 203) g.fillText("↓", x, 203);
  });
}
const cityVertex =
  curve +
  `
 attribute vec3 tint; attribute float kind;
 varying vec3 p,base;varying vec2 st; flat varying float type;
 void main(){
   type=kind;st=uv;base=tint;p=(modelMatrix*vec4(position,1.)).xyz;
   p.x+=sweep(p.z);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const cityFragment =
  fog +
  `
 varying vec3 p,base;varying vec2 st;flat varying float type;
 uniform sampler2D palm,signMap;
 float hash(vec2 p){return fract(sin(dot(p,vec2(13.21,41.78)))*3962.75);}
 void main(){
   vec3 c=base;
   if(type>.5 && type<4.5){
     vec2 cell=st/vec2(1.6,3.25);
     vec2 f=fract(cell);
     vec2 grid=abs(f-.5);
     float lit=hash(floor(cell)+floor(base.xy*255.+.5));
     float reflect=sin(st.x*.81+base.r*22.)*.04+cos(st.x*.33)*.065;
     c+=reflect+.0016*st.y;
     c+=vec3(.15,.12,.24)*pow(max(.0,sin(.146*st.x+.39*base.r)),4.);
     c+=vec3(.22,.046,.02)*exp(-abs(st.y-7.5)*.5);
     c+=vec3(.26,.135,.12)*smoothstep(.35,1.,fract(st.x*.061+base.b));
     c+=vec3(.35,.12,.09)*exp(-.35*abs(st.y-9.));
     float pane=1.-smoothstep(.4,.48,max(grid.x,grid.y*1.24));
     vec3 lamp=lit>.94?vec3(.65,.82,1.):vec3(1.,.77,.45);
     c*=.58+.42*pane;
     c=mix(c,lamp,step(.72,lit)*pane*(.27+.6*lit));
     if(type<1.5)c+=vec3(.64,.73,1.)*step(.93,f.y)*.54;
     else if(type<2.5)c+=vec3(.48,.33,.62)*step(.93,fract(st.x*.31));
     else if(type<3.5){
       float diag=abs(abs(fract((st.y+1.)/27.)-.5)-abs(fract(st.x/14.)-.5));
       c+=vec3(.64,.76,1.)*(1.-smoothstep(.006,.019,diag));
     }else {
       c=mix(base*.40,base,pane*(.33+.65*lit));
     }
   }else if(type==5.){
     vec4 tex=texture2D(palm,st);
     if(tex.a<.4)discard;
     c=tex.rgb+.22*vec3(1.,.43,.11)*exp(-st.y*8.);
   }else if(type==6.) c=texture2D(signMap,st).rgb;
   else if(type==7.) c*=.61+.39*step(.017,fract(st.x*.25));
   else if(type==8.){
     float d=length(st-.5)*2.;
     gl_FragColor=vec4(c,exp(-d*4.)*.74*(1.-smoothstep(75.,200.,-p.z)));return;
   }
   gl_FragColor=vec4(mist(c,p.z),1.);
 }`;
export function city(scene) {
  const rand = random(9921);
  const uniforms = {
    bend: { value: new T.Vector2() },
    travel: { value: 0 },
    pitch: { value: 0.1 },
    palm: { value: palm(rand) },
    signMap: { value: boards() },
  };
  sky(scene, uniforms);
  road(scene, uniforms);
  const chunks = [];
  for (let i = 0; i < 8; i++) {
    const { quad, box, finish } = batch(),
      glows = batch();
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const z = 12 + j * 24;
        for (let row = 0; row < 2; row++) {
          const w = 12 + rand() * 15,
            h = (row ? 44 : 7) + rand() * (row ? 82 : 39);
          const x = (17 + row * 21 + w * 0.5 + rand() * 4) * side;
          const palette = [
            0x373556, 0x262941, 0x3c4a71, 0x59547e, 0x31385b, 0x555676,
          ];
          box(
            x,
            h / 2 + 5,
            z,
            w,
            h,
            21,
            palette[Math.floor(rand() * palette.length)],
            1 + Math.floor(rand() * 3),
          );
          box(
            x,
            h + 5,
            z,
            w + 0.05,
            0.3,
            21.1,
            rand() > 0.5 ? 0xffcaac : 0x90deff,
          );
          box(x - side * w * 0.32, h + 6, z - 3, w * 0.25, 2, 8, 0x4f456a);
          if (rand() < 0.54)
            box(
              x - side * w * 0.5,
              h * 0.5 + 5,
              z + 10.5,
              0.19,
              h,
              0.21,
              rand() > 0.5 ? 0x9aefff : 0xff88a3,
            );
        }
        const lobby = (i * 3 + j + (side > 0 ? 1 : 0)) % 5;
        const tone = [0xffc995, 0xc897c0, 0x6989b3, 0x989ab5, 0xfdb282][lobby];
        const tint = [0xefa254, 0xe5356e, 0x75d2ff, 0xa499ff, 0xfceeb3][lobby];
        box(side * 26, 2.6, z, 18, 5.2, 23.6, tone, 4);
        for (let k = -10; k <= 10; k += 4)
          box(side * 16.91, 2.55, z + k, 0.55, 5.16, 0.4, 0x272a44);
        box(side * 16.81, 3.91, z, 0.4, 0.91, 22.9, 0x171932);
        box(side * 26, 5.3, z, 19, 0.29, 23.8, 0x252038);
        box(side * 16.43, 5, z, 0.17, 0.13, 23.8, tint);
        if (lobby === 2 || lobby === 4) {
          for (let k = 0; k < 4; k++)
            box(side * 20, 5.6 + k * 2.9, z, 7, 0.44, 22, 0x55556b);
          for (let k = -9; k < 11; k += 3)
            box(side * 16.45, 10, z + k, 0.17, 9, 0.112, tint);
        } else {
          for (let k = -10; k < 12; k += 6)
            box(side * 16.39, 3.96, z + k, 0.12, 0.24, 3.78, tint);
        }
        const x = side * 10.56;
        box(x, 4, z, 0.11, 8, 0.11, 0x3d3545);
        box(x - side * 0.93, 8, z, 2.02, 0.1, 0.24, 0x3d3545);
        box(x - side * 1.63, 7.92, z, 1, 0.08, 0.27, 0xfffada);
        const bx = x - side * 1.63;
        glows.quad(
          [
            [bx - 3, 5, z],
            [bx + 3, 5, z],
            [bx + 3, 11, z],
            [bx - 3, 11, z],
          ],
          0xffbd74,
          8,
        );
        for (let k = 0; k < 2; k++) {
          const cx = side * (13.4 + rand() * 2),
            cz = z - 7 + k * 12,
            h = 9 + rand() * 6;
          quad(
            [
              [cx - h * 0.25, 0, cz],
              [cx + h * 0.25, 0, cz],
              [cx + h * 0.25, h, cz],
              [cx - h * 0.25, h, cz],
            ],
            0xffffff,
            5,
          );
        }
      }
      for (let j = 0; j < 24; j++) {
        let z = j * 4 + 2;
        box(side * 10.16, 0.39, z, 0.38, 0.8, 4, 0xb4a5b2, 7);
        box(side * 10.16, 0.82, z, 0.44, 0.07, 4, 0xffeee8);
        box(
          side * 9.956,
          0.57,
          z,
          0.07,
          0.09,
          1.2,
          side > 0 ? 0xc7faff : 0xff6f4f,
        );
        box(side * 14, -0.03, z, 8, 0.13, 4, 0x44455a);
      }
    }
    if (i === 2 || i === 6) {
      box(0, 8.9, 28, 40, 3.5, 4, 0x16263f, 2);
      for (let y of [7.1, 10.7]) box(0, y, 28, 40, 0.45, 5, 0x383046);
      for (let x = -17; x < 18; x += 2.7)
        box(x, 9, 30.1, 0.13, 3.5, 0.09, 0x151e34);
      box(0, 6.9, 30.57, 36, 0.1, 0.1, 0xffc070);
      box(0, 10.51, 30.57, 36, 0.11, 0.11, 0x9ccfff);
      for (const side of [-1, 1])
        box(side * 11.1, 3.51, 28, 1.2, 7, 3, 0x524560);
    }
    if (i % 3 === 1) {
      box(0, 6.35, 40, 22, 0.32, 1.25, 0x353345);
      for (let s of [-1, 1]) box(s * 10.42, 3.3, 40, 0.38, 6.6, 0.52, 0x48475a);
      quad(
        [
          [-8, 6.4, 40.7],
          [8, 6.4, 40.7],
          [8, 10.4, 40.7],
          [-8, 10.4, 40.7],
        ],
        0xffffff,
        6,
      );
      box(0, 6.14, 40.65, 20, 0.06, 0.12, 0x82ecff);
    }
    const params = {
      vertexShader: cityVertex,
      fragmentShader: cityFragment,
      uniforms,
      side: T.DoubleSide,
    };
    const solid = mesh(scene, finish(), params);
    const glow = mesh(scene, glows.finish(), {
      ...params,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    chunks.push([solid, glow]);
  }
  return (distance, pitch) => {
    const b = uniforms.bend.value;
    b.set(
      0.00165 * Math.sin(distance / 159) + 0.00065 * Math.sin(distance / 83),
      0.00052 * Math.cos(distance / 159),
    );
    uniforms.travel.value = distance % 12000;
    uniforms.pitch.value = pitch;
    chunks.forEach((items, i) => {
      const z = ((distance - i * 96 + 768) % 768) - 96;
      for (const item of items) {
        item.position.z = z > 12 ? z - 768 : z;
        item.visible = item.position.z >= -380;
      }
    });
    return b;
  };
}
