import * as T from "three";
import { hub, exhaust } from "./rs-rig.js";
import { PI, random, cos, sin, wet, smooth, mix, sat } from "./track.js";

const plumeVert = `
attribute vec4 kind;
varying vec4 data;
uniform vec2 size;
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  data=kind;
  gl_PointSize=min(255.,size.y*projectionMatrix[1][1]*.5*kind.x/max(.08,-mv.z));
  gl_Position=projectionMatrix*mv;
}`;
const plume = `
varying vec4 data;
void main(){
 vec2 p=gl_PointCoord-.5;
 float free=level(2.);
 float wave=fbm((p+data.w)*5.);
 float d=length(p);
 float alpha=(1.-smoothstep(.15,.495,d+.2*(wave-.5)))*data.y;
 vec3 c;
 if(data.z<.0){
  c=vec3(.38,.16,.072);alpha*=.93;
 }else if(data.z>.5){
   float grain=noise2((p+data.w)*65.);
   alpha*=.66+.86*grain;
   c=mix(vec3(.47,.39,.333),vec3(1.04,1.,.91),wave+.16*grain);
 }else{
   c=mix(vec3(.49,.25,.135),vec3(1.13,.78,.44),wave+.23*data.y);
   alpha*=.4+.72*wave;
 }
 c=mix(vec3(.99,.737,.405),c,free);
 if(free<.5)alpha=(1.-step(.46,d))*data.y*1.9;
 gl_FragColor=vec4(c,alpha);
}`;
const flame = `
uniform float boost;
void main(){
 float v=st.y;
 float advanced=level(13.);
 float f=noise2(vec2(v*14.-tick*27.+st.x*1.5,42.*st.x+v*11.));
 float d=abs(st.x-.5)*2.;
 float core=(1.-d)*pow(1.-v,.65);
 float a=(1.-smoothstep(.18,.92,abs(d)+.59*v-.23*f))*(1.-smoothstep(.3,1.,v));
 vec3 c=mix(vec3(1.39,.24,.02),vec3(2.9,1.94,.68),core);
 c+=vec3(.5,1.,1.3)*smoothstep(.28,.65,core);
 c=mix(vec3(.23,.48,1.32)+vec3(.62,.55,1.)*core,c,smoothstep(.025,.245,v));
 vec3 basicFire=vec3(1.,.26+.23*v,.006);
 gl_FragColor=vec4(mix(basicFire,c,advanced),mix(step(d,.54-.36*v),a,advanced)*boost);
}`;
export function spray(scene, light, car) {
  const count = 6 * 2 * 54;
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const type = new T.BufferAttribute(new Float32Array(count * 4), 4);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", pos);
  geometry.setAttribute("kind", type);
  const mat = new T.ShaderMaterial({
    uniforms: light.U,
    vertexShader: plumeVert,
    fragmentShader: light.common + plume,
    transparent: true,
    depthWrite: false,
  });
  const dust = new T.Points(geometry, mat);
  dust.frustumCulled = false;
  dust.layers.set(2);
  dust.renderOrder = 4;
  scene.add(dust);
  const trailMat = light.mat(flame, {
    transparent: true,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  trailMat.forceSinglePass = true;
  const flames = [];
  for (const side of [-1, 1]) {
    const geo = new T.PlaneGeometry(0.15, 1, 1, 26);
    const m = new T.Mesh(geo, trailMat);
    m.position.set(side * exhaust.side, exhaust.y, exhaust.z);
    m.rotation.x = PI / 2;
    m.renderOrder = 5;
    m.layers.set(2);
    m.frustumCulled = false;
    car.body.add(m);
    flames.push(m);
  }
  const rnd = random(203);
  const scatter = Array.from({ length: count }, () => [
    rnd(),
    rnd(),
    rnd(),
    rnd(),
  ]);
  const traces = Array.from({ length: 6 }, () => []);
  let last = -100;
  return (cars, time, boost) => {
    let total = 0;
    const reset = time < last || time - last > 0.16;
    last = time;
    for (let k = cars.length - 1; k >= 0; k--) {
      const p = cars[k],
        history = traces[k];
      if (reset) history.length = 0;
      if (!history.length || time - history[0].t > 0.013)
        history.unshift({ ...p, t: time });
      while (history.length > 1 && time - history.at(-1).t > 1.36)
        history.pop();
      if (p.d - cars[0].d < -9 || p.d - cars[0].d > 160) continue;
      const wheelOffset = k ? 1.08 : hub.side,
        rear = k ? 1.68 : hub.rear,
        wetness = wet(p.d),
        fraction = sat(p.speed / 24),
        fog = smooth(0, 0.63, p.y - p.base);
      for (const e of [-1, 1])
        for (let i = 0; i < 54; i++) {
          const [a, b, c, v] = scatter[54 * (2 * k + (e + 1) / 2) + i];
          const pebble = i >= 44 && !wetness;
          const life = pebble ? 0.3 : wetness > 0.2 ? 0.52 : 1.18;
          const u = (a + time / life) % 1,
            age = u * life;
          let q = history.find((h) => time - h.t >= age);
          if (!q)
            q = {
              ...p,
              x: p.x + sin(p.yaw) * age * p.speed,
              d: p.d - age * p.speed,
            };
          const dx =
            e *
            (wheelOffset +
              (k ? 0.415 : 0.292) * (c - 0.5) +
              age * (wetness * 3.8 + 2.96 * b));
          const scale = pebble
            ? 0.028 + c * 0.064
            : mix(
                0.42 + u * (2.5 + 3.85 * c),
                0.09 + u * (1.47 + 1.56 * c),
                wetness,
              );
          const x = q.x + dx * cos(q.yaw) + sin(q.yaw) * rear;
          const d =
            q.d +
            dx * sin(q.yaw) -
            cos(q.yaw) * rear +
            age * (p.speed * 0.124 + 3 * b);
          const h = pebble
            ? 0.12 + sin(u * PI) * (0.3 + 0.83 * b)
            : 0.165 +
              0.4 * scale +
              age * b * 1.45 +
              0.84 * wetness * sin(u * PI) * v;
          const y = q.base + h + 0.08 * sin(u * 14 + v * 77);
          pos.setXYZ(total, x, y, -d);
          const alpha = pebble
            ? 0.81 * (1 - u)
            : (0.46 + 0.22 * wetness) * smooth(0.99, 0.07, u) * (0.5 + 0.5 * b);
          type.setXYZW(
            total,
            scale,
            alpha * fraction * (1 - fog) * (k ? 1 : 0.58),
            pebble ? -1 : wetness,
            v * 77,
          );
          total++;
        }
    }
    geometry.setDrawRange(0, total);
    pos.needsUpdate = true;
    type.needsUpdate = true;
    for (const [i, m] of flames.entries()) {
      m.visible = boost > 0.02;
      if (!m.visible) continue;
      const g = m.geometry.attributes.position;
      const len =
        boost *
        (2.62 + 0.42 * sin(time * 35 + i * 4) + 0.21 * cos(time * 55 + i));
      for (let j = 0; j < g.count; j++) {
        const u = m.geometry.attributes.uv.getY(j);
        g.setXYZ(
          j,
          ((j % 2) - 0.5) * (0.112 + 0.54 * u) +
            0.051 * u * sin(u * 12 - time * 27 + i) +
            (i - 0.5) * 0.18 * u,
          u * len,
          -0.26 * u * u + 0.05 * u * sin(time * 33 + i + u * 6),
        );
      }
      g.needsUpdate = true;
    }
  };
}
