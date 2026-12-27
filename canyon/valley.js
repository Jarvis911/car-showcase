import * as T from "three";
import { finishGate } from "./finish.js";
import {
  ground,
  center,
  width,
  wet,
  edge,
  random,
  finish,
  sin,
  cos,
  smooth,
  mix,
  abs,
  max,
  min,
  PI,
} from "./track.js";

const sand = `
uniform sampler2D salt,dirt;
uniform float boost;uniform vec2 thrust;
uniform vec3 hero;
uniform vec2 heroAxis;
uniform float stopLight;
vec2 underCar(vec2 p) {
  vec2 delta=p-hero.xz;
  return vec2(dot(delta,vec2(heroAxis.x,-heroAxis.y)),dot(delta,heroAxis.yx));
}
void main(){
 if(mirror&&wp.y<.018)discard;
 vec2 p=wp.xz;
 float w=fbm(p*.133);
 float sedimentMask=smoothstep(.34,.76,w);
 float track=abs(vCol.x);
 vec3 groundTex=texture2D(salt,p*.161+.004*sin(p*1.7)).xyz;
 vec3 stones=texture2D(dirt,(p*mat2(.77,.638,-.638,.77))*.31).xyz;
 vec3 scan=mix(groundTex,stones,.12+.47*sedimentMask+.26*smoothstep(8.,21.,track));
 vec3 n=normalize(wn+vec3(scan.x-.5,0.,scan.y-.5)*level(2.)*2.8);
 float shadeRock=.965+.23*fbm(p*.055);
 float streaks=noise2(p*vec2(.35,.055));
 vec3 base=mix(vec3(.80,.51,.305),vec3(.647,.387,.224),sedimentMask*.76+.33*streaks);
 float stripe=sin((p.y-w*2.)*3.3+p.x*1.4+fbm(p*.43)*3.);
 base*=shadeRock*(.67+.59*scan.b+.045*stripe);
 float rut=0.;
 for(int i=0;i<5;i++){
   float q=float(i);
   float delta=abs(abs(vCol.x-(q-2.)*4.6-2.4*sin(.042*p.y+.9*q)-.84*sin(p.y*.081+q*3.))-.99);
   rut+=1.-smoothstep(.11,.22+min(.13,fwidth(delta)),delta);
 }
 base*=1.-min(.34,.228*rut)*(.85+noise2(vec2(p.x*9.,p.y*2.))*.3)*smoothstep(6.,21.,-wp.z+20.);
 float pool=vCol.y;
 base=mix(base,base*.61,pool*(.4+.6*w));
 vec2 warp=vec2(noise2(p*1.43+tick*.3),noise2(-p*1.12+tick*.48));
 float fold=sin(1.2*p.y+warp.x*4.+tick)+cos(2.1*p.x+warp.y*3.-.83*tick)+.55*sin(p.y*3.1+tick);
 float caustic=pow(1.-clamp(abs(fold),0.,1.),5.);
 base+=level(9.)*vec3(.54,.48,.295)*caustic*pool;
 float end=abs(wp.z+${finish});
 if(end<1.4&&abs(vCol.x)<16.7){
   float tile=mod(floor(vCol.x*1.6)+floor(wp.z*1.6),2.);
   float ink=(1.-smoothstep(.93,1.35,end))*(.46+noise2(p*12.)*.49);
   base=mix(base,mix(vec3(.13,.092,.071),vec3(1.,.96,.82),tile),ink);
 }
 vec3 c=shade(base,n,vCol.z,14.,.21+.38*pool);
 c+=vec3(1.,.39,.075)*level(13.)*boost*.68*(1.-smoothstep(.16,1.47,length((p-thrust)*vec2(1.,.77))))*(1.-smoothstep(0.,3.,hero.y-wp.y));
 c=mix(vec3(.97,.51,.14),c,level(2.));
 if(level(5.)>.5){
  vec2 axle=abs(underCar(p));
  float height=hero.y-wp.y;
  float under=length(max(axle-vec2(.53,1.58),vec2(0.))*vec2(1.28,.85));
  float contact=length((axle-vec2(.77,1.225))*vec2(1.,.78));
  c*=1.-.68*(1.-smoothstep(.15,.92,under))*(1.-smoothstep(.12,1.6,height));
  c*=1.-.78*(1.-smoothstep(.083,.31,contact))*(1.-smoothstep(.09,.38,height));
  vec2 rear=underCar(p)-vec2(0.,2.14);
  c+=vec3(1.,.024,.003)*stopLight*.22*exp(-dot(rear,rear)*1.25)*(1.-smoothstep(.1,1.45,height));
 }
 gl_FragColor=vec4(atmosphere(c,wp),1.);
}`;
const stone = `
uniform sampler2D rock;
void main(){
 if(mirror&&wp.y<.005)discard;
 vec3 n=normalize(wn);
 vec3 wt=pow(abs(n),vec3(3.));
 wt/=max(.001,wt.x+wt.y+wt.z);
 vec3 u=wp*vec3(.066,.104,.066);
 vec3 a=texture2D(rock,u.zy).xyz;
 vec3 b=texture2D(rock,u.xz).xyz;
 vec3 c=texture2D(rock,u.xy).xyz;
 vec3 map=wt.x*a+wt.y*b+wt.z*c;
 float detail=texture2D(rock,u.xy*3.11+u.zy*2.82).z;
 float w=noise3(wp*.217);
 float grooves=noise3(wp*vec3(.81,.112,.81))*.48+.52*noise3(wp*vec3(.35,.09,.35));
 float cut=1.-smoothstep(.14,.38,grooves);
 float y=wp.y+noise3(wp*.038)*4.+.4*w+.15*map.b;
 float seam=smoothstep(.13,.96,noise2(vec2(y*1.45,.4)));
 float cracks=1.-smoothstep(.015,.084,abs(fract(y*.27)-.54));
 float sediment=smoothstep(.29,.83,noise2(vec2(y*.18,3.)));
 vec3 base=mix(vec3(.51,.192,.102),vec3(.858,.445,.258),sediment*.63+.26*w);
 base*=vCol*(.27+.79*map.b+.15*detail+.26*seam-.28*cracks-.31*cut+.28*grooves-.12);
 base=mix(base,vec3(.73,.46,.284)*(.65+.63*map.b),smoothstep(.61,.995,n.y)*.54);
 vec3 bump=vec3(wt.z*(c.x-.5)+wt.y*(b.x-.5),wt.x*(a.y-.5)+wt.z*(c.y-.5),wt.x*(a.x-.5)+wt.y*(b.y-.5));
 float veins=noise3(wp*.44)*.7+noise3(wp*1.15)*.3;
 float strat=.4*noise2(vec2(wp.y*2.+w,.5))+.6*noise2(vec2(wp.y*6.5+sediment*.25,2.5));
 base*=.54+.48*veins+.36*strat+.2*step(.38,veins);
 vec3 normal=normalize(n+bump*level(3.)*4.15);
 vec3 color=shade(base,normal,.7+.42*map.b,28.,.088);
 color=mix(vec3(.68,.279,.097)*(.8+.3*max(0.,dot(n,sun))),color,level(2.));
 gl_FragColor=vec4(atmosphere(color,wp),1.);
}`;
const river = `
uniform sampler2D lake;
uniform mat4 projection;
uniform vec3 hero;
uniform vec2 heroAxis;
uniform float stopLight;
vec2 underCar(vec2 p) {
  vec2 delta=p-hero.xz;
  return vec2(dot(delta,vec2(heroAxis.x,-heroAxis.y)),dot(delta,heroAxis.yx));
}
void main(){
 vec3 view=normalize(eye-wp);
 vec2 a=wp.xz;
 vec2 p=a*vec2(1.8,4.)+tick*vec2(.7,1.);
 vec2 local=underCar(a);
 float line=local.y;
 float wake=smoothstep(-2.,.5,line)*(1.-smoothstep(1.,12.,line))*(1.-smoothstep(.14,.68,abs(abs(local.x)-.77-.19*line)));
 float w=noise2(p)+.4*noise2(p*4.23);
 vec2 shift=vec2(w-.7,noise2(p*.91)-.5);
 vec3 n=normalize(vec3(shift.x*(.105+.56*wake),1.,shift.y*(.18+.51*wake)));
 vec4 mirrorClip=projection*vec4(wp,1.);
 vec2 uv=.5+.5*mirrorClip.xy/mirrorClip.w;
 vec3 reflection=texture2D(lake,clamp(uv+shift*(.012+.038*wake),.001,.999)).rgb;
 float f=.22+.77*pow(1.-max(0.,dot(n,view)),3.);
 vec3 water=mix(vec3(.18,.37,.48),reflection,.65+.35*f);
 float glint=pow(max(dot(reflect(-sun,n),view),.0),320.);
 water+=vec3(1.,.84,.49)*glint*3.*visibility(wp,n);
 water+=vec3(.53,.48,.37)*wake*w;
 vec2 tail=vec2(local.x*1.25,(line-2.38)*.6);
 water+=vec3(.78,.012,.005)*(.08+.46*stopLight)*w*exp(-dot(tail,tail)*1.6);
 float physical=level(8.);
 gl_FragColor=vec4(mix(vec3(.185,.49,.8),water,physical),mix(1.,.52+.47*f,physical));
}`;
function surface(data) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(data.pos, 3));
  g.setAttribute("tint", new T.Float32BufferAttribute(data.tint, 3));
  g.setIndex(data.i);
  g.computeVertexNormals();
  return g;
}
function slab(a, b) {
  const data = { pos: [], tint: [], i: [] };
  const m = 54,
    n = 94;
  for (let z = 0; z <= n; z++) {
    const s = mix(a, b, z / n);
    for (let j = 0; j <= m; j++) {
      const q = (j * 2) / m - 1,
        dx = 26 * q + q ** 7 * 67,
        x = center(s) + dx;
      data.pos.push(x, ground(x, s), -s);
      data.tint.push(
        dx,
        wet(s),
        1 - 0.24 * smooth(width(s) * 0.64, width(s), abs(dx)),
      );
      const k = z * (m + 1) + j;
      if (j < m && z < n)
        data.i.push(k, k + 1, k + m + 1, k + m + 1, k + 1, k + m + 2);
    }
  }
  return surface(data);
}
function mesas(a, b, r) {
  const out = { pos: [], tint: [], i: [] };
  function spire(x, z, y, rx, rz, height, shade, n = 13) {
    const start = out.pos.length / 3,
      phase = r() * 6.28,
      lean = (r() - 0.5) * 0.48,
      tilt = r() * 0.08;
    const p = Array.from({ length: n }, (_, j) => {
      let theta = ((j + r() * 0.53) * 2 * PI) / n;
      const fx = cos(theta),
        fz = sin(theta);
      return [
        Math.sign(fx) * abs(fx) ** 0.68,
        Math.sign(fz) * abs(fz) ** 0.68,
        r() * 0.292,
        r() - 0.5,
      ];
    });
    const rings = [
      [0, 1.24, 0.81],
      [0.18, 1, 1],
      [0.32, 0.97, 1],
      [0.4, 0.89, 0.69],
      [0.416, 0.95, 0.97],
      [0.48, 0.93, 1.02],
      [0.7, 0.88, 0.95],
      [0.73, 0.814, 0.72],
      [0.75, 0.84, 1.05],
      [0.93, 0.77, 1],
      [0.985, 0.67, 1.06],
      [1, 0.003, 1.1],
    ];
    for (let l = 0; l < rings.length; l++)
      for (let j = 0; j < n; j++) {
        const [h, w, dark] = rings[l],
          [fx, fz, notch, jitter] = p[j];
        const f =
          w *
          (0.86 +
            notch +
            (r() - 0.5) * 0.145 +
            0.046 * sin(phase + 3 * j + h * 54));
        const lift = sin(phase + h * 7) * 0.045 + fx * tilt + jitter * 0.084;
        // A leaning tower can reach across a bend well past its footprint.
        // Preserve a clear corridor for the cars and the trailing camera.
        const s = z - rz * fz * f,
          sign = Math.sign(x - center(z)) || 1;
        const rawX = x + rx * (fx * f + lean * h),
          axis = center(s);
        const pad = 4.8 + min(6.5, rz * rz * 0.0028);
        const distance = max(edge(s) + pad, (rawX - axis) * sign);
        out.pos.push(axis + sign * distance, y + height * (h + lift), -s);
        const c = shade * dark * (0.87 + 0.17 * r() + notch * 0.33);
        out.tint.push(c, c * (0.94 + 0.15 * notch), c * 0.93);
        const i = start + n * l + j,
          k = start + n * l + ((j + 1) % n);
        if (l + 1 < rings.length) out.i.push(i, i + n, k, k, i + n, k + n);
      }
  }
  for (const sign of [-1, 1]) {
    for (let s = a; s < b;) {
      const dx = width(s) + 6 + 10 * r(),
        x = center(s) + sign * dx;
      const scale = 0.6 + 0.45 * sin(s * 0.032 + sign * 0.66) + 0.47 * r();
      const ht = 9 + scale * 22,
        base = ground(x, s) - 12;
      spire(x + sign * 13, s, base, 18 + r() * 11, 19 + r() * 14, ht + 6, 1);
      for (let j = 0; j < 7; j++) {
        const z = s - 13 + r() * 27;
        const xx = center(z) + sign * (width(z) + 3 + r() * 9);
        spire(
          xx,
          z,
          ground(xx, z) - 6,
          2 + r() * 8,
          2.2 + r() * 6.7,
          ht * (0.24 + 0.84 * r()),
          0.81 + r() * 0.27,
          10,
        );
      }
      for (let k = 0; k < 6; k++) {
        const z = s + 15 * r() - 7,
          dx = width(z) * (0.74 + r() * 0.33);
        const xx = center(z) + sign * dx;
        spire(
          xx,
          z,
          ground(xx, z) - 2,
          1.1 + r() * 3.1,
          1.5 + 4 * r(),
          (2.75 + 7.5 * r()) * max(0.92, scale),
          0.92,
          7,
        );
      }
      s += 17 + 18 * r();
    }
    for (let j = 0; j < 3; j++) {
      const s = mix(a, b, r()),
        x = center(s) + sign * (69 + r() * 110);
      const ht = 30 + 61 * r();
      spire(x, s, -8, 34 + r() * 26, 28 + r() * 23, ht, 0.84, 15);
      for (let k = 0; k < 4; k++)
        spire(
          x + (r() - 0.5) * 56,
          s + (r() - 0.5) * 67,
          -5,
          10 + 16 * r(),
          10 + 9 * r(),
          ht * (0.51 + r() * 0.56),
          0.95,
          10,
        );
    }
  }
  return surface(out);
}
function rocks(scene, a, b, mat, r, barriers) {
  const obj = new T.Object3D();
  for (let type = 0; type < 3; type++) {
    let geo = new T.DodecahedronGeometry(1, type === 0 ? 1 : 0);
    const attr = geo.getAttribute("position");
    for (let i = 0; i < attr.count; i++) {
      const x = attr.getX(i),
        y = attr.getY(i),
        z = attr.getZ(i);
      const scale = 1 + 0.16 * sin(x * 6 + y * 3 + z * 3.6 + type);
      attr.setXYZ(i, x * scale, (y + 0.13 * x) * scale, z * scale);
    }
    geo.computeVertexNormals();
    const mesh = new T.InstancedMesh(geo, mat, [43, 121, 270][type]);
    for (let i = 0; i < mesh.count; i++) {
      const s = mix(a, b, r()),
        sign = r() > 0.5 ? 1 : -1;
      const rad = [0.63 + 1.38 * r(), 0.135 + 0.38 * r(), 0.023 + 0.09 * r()][
        type
      ];
      let dx = (type === 0 ? 11.9 : type === 1 ? 9 : 1) + r() * width(s) * 0.78;
      if (type === 0 && i < 4 && s > 42 && s < finish - 55 && !wet(s))
        dx = 10.4 + r() * 3.6;
      if (type === 0) dx = max(12.6 + rad, dx);
      if (abs(s - finish) < 47 && type < 2) dx = max(18.5 + rad, dx);
      const x = center(s) + sign * dx;
      if (type === 0 && dx < edge(s) + rad + 1.4)
        barriers.push({ x, d: s, r: rad });
      obj.position.set(x, ground(x, s) - 0.13 * rad, -s);
      obj.rotation.set(r() * 0.39, r() * 6, r() * 0.4);
      obj.scale.set(rad, rad * (0.55 + 0.57 * r()), rad * (0.92 + 0.4 * r()));
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, new T.Color().setScalar(0.71 + r() * 0.37));
    }
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }
}
export async function landscape(scene, light) {
  const gate = finishGate(scene, light);
  const loader = new T.TextureLoader();
  const files = {
    rock: "/canyon/rock.webp",
    dirt: "/canyon/dirt.webp",
    salt: "/canyon/salt.webp",
  };
  const [salt, dirt, rock] = await Promise.all(
    ["salt", "dirt", "rock"].map(async (key) => {
      const map = await loader.loadAsync(files[key]);
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = 4;
      return { value: map };
    }),
  );
  const floor = light.mat(sand, {}, { salt, dirt }),
    wall = light.mat(stone, {}, { rock });
  const r = random(83),
    barriers = [];
  const groups = [];
  for (let a = -120; a < finish + 620; a += 120) {
    const chunk = new T.Group();
    chunk.add(
      new T.Mesh(slab(a, a + 120), floor),
      new T.Mesh(mesas(a, a + 120, r), wall),
    );
    rocks(chunk, a, a + 120, wall, r, barriers);
    scene.add(chunk);
    groups.push({ chunk, a });
  }
  const pool = new T.Mesh(
    new T.PlaneGeometry(166, 263),
    light.mat(river, { transparent: true, depthWrite: false }),
  );
  pool.rotation.x = -PI / 2;
  pool.position.set(center(1080), 0, -1080);
  pool.layers.set(2);
  pool.renderOrder = 2;
  scene.add(pool);
  return {
    barriers,
    cliffs: groups.map(({ chunk }) => chunk.children[1].geometry),
    rock,
    step(d) {
      for (const { chunk, a } of groups) {
        chunk.visible = a < d + 520 && a > d - 196;
        if (!chunk.visible) continue;
        const [floor, , large, small, gravel] = chunk.children;
        floor.visible = a > d - 145;
        large.visible = a < d + 277 && a > d - 154;
        small.visible = a < d + 146 && a > d - 148;
        gravel.visible = a < d + 65 && a > d - 138;
      }
      gate.visible = d > finish - 492;
      pool.visible = d > 695 && d < 1230;
    },
  };
}
