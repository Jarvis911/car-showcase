import * as T from "three";
import { V, mesh, clamp, lerp } from "./forge";
import { ease, east } from "./route";
import { smoke } from "./breath";

export const rudderLength = [1.93, 2.5, 1.37];
export const waterLevel = (d) => -132 + 1.75 * Math.cos(d * 0.0048);
export const waterCenter = (d) => east(d) + 3 * Math.sin(0.04 * d);

// Only ease into the glide over navigable water. Holding dive extends
// the approach and climb or a turn toward shore always takes precedence.
export function riverRun(d, x, lift) {
  const dive = ease(0, 0.76, -lift);
  const first =
    ease(604 - 9 * dive, 663 - 12 * dive, d) *
    (1 - ease(709 + 11 * dive, 766, d));
  const second =
    ease(1338, 1397 - 10 * dive, d) * (1 - ease(1433 + 6 * dive, 1481, d));
  return (
    (first + second) *
    (1 - ease(0.01, 0.45, lift)) *
    (1 - ease(4, 10, Math.abs(x - waterCenter(d))))
  );
}

// Bend the tail after the travelling wave has been applied. Share the
// correction between links and measure the central fin in world space.
// No joint is detached from its parent, even during the transition out.
export function finControl(tail, type) {
  const fin = tail.at(-1),
    tip = V();
  const length = rudderLength[type];
  const read = () => fin.localToWorld(tip.set(0, 0.194, length));
  return (glide) => {
    read();
    if (glide > 0) {
      const target = lerp(tip.y, waterLevel(-tip.z) - 0.29, glide);
      let total = 0;
      for (let step = 0; step < 5; step++) {
        const correction = clamp((tip.y - target) * 0.21, -0.37, 0.37);
        const angle = clamp(total + correction, -0.55, 1.14);
        if (Math.abs(angle - total) < 0.001) break;
        for (let i = 0; i < tail.length; i++) {
          const weight = i === 0 ? 0.32 : i < 5 ? 0.15 : 0.02;
          tail[i].rotation.x += (angle - total) * weight;
        }
        total = angle;
        read();
      }
    }
    return tip;
  };
}

// Each point is a world-space contact, timestamp and displacement. A
// single history drives the parted surface, foam, spray and settling mist.
export function riverWake(world) {
  const samples = Array.from({ length: 24 }, () => new T.Vector4());
  const previous = new T.Vector4(),
    now = new T.Vector4();
  const track = { value: samples };
  const clock = { value: 0 },
    tint = { value: new T.Color() };
  const material = new T.ShaderMaterial({
    uniforms: { track, clock, tint, grain: { value: smoke() } },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
    uniform vec4 track[24];
    uniform float clock;
    attribute vec4 seed;
    varying vec2 st;
    varying float brightness,opacity,mist;
    void main(){
      st=uv*2.-1.;
      mist=step(.77,seed.z);
      float age=fract(seed.x+clock*(2.2+seed.y*.61))*.42;
      float since=clock-track[1].z;
      float a=age<since ? age/max(.0001,since) : 1.+(age-since)*45.;
      int i=int(floor(a));
      vec4 samplePoint=mix(track[i],track[i+1],fract(a));
      float side=sign(seed.w);
      float energy=samplePoint.w;
      float life=age/.42;
      float lift=4.*life*(1.-life);
      float rise=lift*(.17+seed.y*1.89+.53*mist);
      vec3 p=vec3(samplePoint.x,-132.+1.75*cos(samplePoint.y*.0048),samplePoint.y);
      p.x+=side*(.21+age*(12.+22.*abs(seed.w)))+sin(seed.x*80.+life*6.)*age;
      p.z+=age*(1.+6.*(1.-seed.y));
      p.y+=rise*(.44+.95*energy);
      vec4 eye=modelViewMatrix*vec4(p,1.);
      float r=mix(.012+seed.z*.039,.36+life*.78,mist);
      eye.xy+=st*r;
      eye.x+=st.y*side*r*(.61-life*1.22);
      eye.y+=st.y*r*(1.-mist)*.86;
      gl_Position=projectionMatrix*eye;
      brightness=.56+.44*abs(seed.w);
      opacity=energy*smoothstep(.0,.04,life)*(1.-smoothstep(.37,.97,life))*smoothstep(1.,5.,-eye.z);
    }`,
    fragmentShader: `
    uniform sampler2D grain;
    uniform vec3 tint;
    varying vec2 st;
    varying float brightness,opacity,mist;
    void main(){
      float shape=1.-smoothstep(.02,1.,dot(st,st));
      float froth=texture2D(grain,st*.24+.5).r;
      vec3 color=mix(vec3(.7,.88,1.),vec3(1.6,1.76,1.9),1.-mist)*brightness;
      gl_FragColor=vec4(color+tint*.09,opacity*shape*mix(.94,.089*froth,mist));
      #include <colorspace_fragment>
    }`,
  });
  material.forceSinglePass = true;
  let n = 733;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const uv = [],
    seed = [],
    indices = [];
  for (let i = 0; i < 2450; i++) {
    const data = [random(), random(), random(), (i % 2 ? 1 : -1) * random()];
    for (let j = 0; j < 4; j++) seed.push(...data);
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    const k = i * 4;
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(uv.length * 1.5), 3),
  );
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("seed", new T.Float32BufferAttribute(seed, 4));
  geo.setIndex(indices);
  const spray = mesh(world, geo, material);
  spray.frustumCulled = false;
  spray.name = "Fin spray";
  let last, activeUntil;
  function reset() {
    last = -1;
    activeUntil = -1;
    spray.visible = false;
    for (const s of samples) s.set(0, 0, -1, 0);
  }
  reset();
  function update(t, point, glide, dragon) {
    const depth = waterLevel(-point.z) - point.y;
    const shore = Math.abs(point.x - waterCenter(-point.z));
    const impact =
      glide * ease(-0.12, 0.23, depth) * (1 - ease(5.2, 8.8, shore));
    if (impact > 0) activeUntil = t + 0.55;
    spray.visible = t < activeUntil;
    if (!spray.visible) {
      last = -1;
      return 0;
    }
    tint.value.set(dragon.glow);
    clock.value = t;
    now.set(point.x, point.z, t, impact);
    if (last < 0) {
      previous.copy(now);
      last = t;
      samples.forEach((s, i) =>
        s.set(point.x, point.z, t - Math.max(0, i - 1) / 45, 0),
      );
    }
    const interval = 1 / 45;
    while (t - last >= interval) {
      last += interval;
      const saved = samples.pop();
      saved.lerpVectors(
        previous,
        now,
        clamp((last - previous.z) / Math.max(0.00001, t - previous.z), 0, 1),
      );
      samples.splice(1, 0, saved);
    }
    samples[0].copy(now);
    previous.copy(now);
    return impact;
  }
  return { track, update, reset };
}
