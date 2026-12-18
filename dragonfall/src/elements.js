import * as T from "three";
import { smoke } from "./breath";
import { V, mesh } from "./forge";
import { waterLevel, waterCenter } from "./skim";

// Keep a short history of actual jet intersections. The dragon travels
// 40-60 metres per second, so the effect needs to stay behind in world space.
export function riverBreath(parent, clock) {
  const marks = Array.from({ length: 17 }, () => new T.Vector4());
  const uniforms = {
    strike: { value: marks },
    element: { value: 0 },
    jetActive: { value: 0 },
  };
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { ...uniforms, field: { value: smoke() }, clock },
    vertexShader: `
    uniform vec4 strike[17];
    uniform float clock,element;
    attribute vec3 seed;
    varying float alpha,age;
    varying vec2 st;
    void main(){
      vec4 hit=strike[int(seed.x)];
      age=clamp(clock-hit.z,0.,1.);
      float side=seed.y;
      float spread=1.+age*5.;
      vec3 p=vec3(hit.x,-132.+1.75*cos(.0048*hit.y),hit.y);
      float heat=1.-step(.5,element);
      p.x+=spread*side;
      p.y+=.16+(heat*.95+.41)*age*(1.4+2.6*seed.z);
      p.z+=age*(2.+seed.z*4.)+seed.z*2.-1.;
      float size=(.62+.66*seed.z)*(1.+age*1.78)*(.76+.39*heat);
      vec4 eye=modelViewMatrix*vec4(p,1.);
      eye.xy+=(uv-.5)*size*2.;
      alpha=hit.w*(1.-smoothstep(.06,.81,age))*smoothstep(1.,8.,-eye.z);
      st=uv;
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader: `
    uniform sampler2D field;
    uniform float element,clock;
    varying vec2 st;
    varying float alpha,age;
    void main(){
      vec2 uv=st+vec2(age*.21,-clock*.37);
      float n=texture2D(field,uv*.63).r;
      float ridges=texture2D(field,uv*2.41+.61*n).r;
      float mist=(1.-smoothstep(.08,.49,length(st-.5)))*smoothstep(.27,.79,n*.68+ridges*.32);
      vec3 heat=element<.5?vec3(1.6,.38,.09):element<1.5?vec3(.18,.68,1.1):vec3(1.52,.97,.44);
      gl_FragColor=vec4(mix(heat,vec3(.72,.81,.86),smoothstep(0.,.28,age)),alpha*mist*(element<.5?.15:.25));
      #include <colorspace_fragment>
    }`,
  });
  mat.forceSinglePass = true;
  const coords = [],
    uv = [],
    seeds = [],
    indices = [];
  for (let i = 0; i < marks.length * 16; i++) {
    const k = i * 4;
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    for (let j = 0; j < 4; j++) {
      coords.push(0, 0, 0);
      seeds.push(
        i % marks.length,
        Math.cos(12.37 * i),
        0.5 + 0.5 * Math.sin(i * 5.11),
      );
    }
  }
  const geo = new T.BufferGeometry();
  for (const [name, data, n] of [
    ["position", coords, 3],
    ["uv", uv, 2],
    ["seed", seeds, 3],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, n));
  geo.setIndex(indices);
  const cloud = mesh(parent, geo, mat);
  cloud.name = "River vapor";
  cloud.frustumCulled = false;
  const origin = V(),
    axis = V(),
    point = V();
  let last;
  function reset() {
    for (const m of marks) m.set(0, 0, -2, 0);
    last = -1;
    cloud.visible = false;
    uniforms.jetActive.value = 0;
  }
  reset();
  function update(t, drake, angle, power) {
    cloud.visible = t - marks[0].z < 1;
    uniforms.jetActive.value = +cloud.visible;
    if (angle < 0.12 || power < 0.23) return;
    // Match the local nozzle offset, pitch and upward buoyancy in breathFX.
    drake.head.localToWorld(origin.set(0, -0.464, -0.79));
    axis.set(0, 0.21, -1).applyAxisAngle(X, -angle);
    drake.head.localToWorld(axis.add(nozzle)).sub(origin);
    if (axis.y > -0.08) return;
    const reach = (waterLevel(-origin.z) - origin.y) / axis.y;
    if (reach <= 0 || reach >= 42 * power) return;
    point.copy(origin).addScaledVector(axis, reach);
    if (Math.abs(point.x - waterCenter(-point.z)) > 8) return;
    if (t - last >= 0.055) {
      marks.unshift(marks.pop());
      last = t;
    }
    marks[0].set(point.x, point.z, t, power);
    uniforms.element.value = drake.type;
    uniforms.jetActive.value = 1;
    cloud.visible = true;
  }
  return { uniforms, update, reset };
}
const X = V(1, 0, 0),
  nozzle = V(0, -0.464, -0.79);

// The same impacts scatter firelight, leave frost or send electrical
// branches through the ripples. Force decays with simulation time.
export const surfaceReaction = `
  if(jetActive>.5){
    float intensity=0.,age=0.;
    for(int i=0;i<17;i++){
      vec4 point=strike[i];
      float dt=tide-point.z;
      vec2 delta=flow.zy-point.xy;
      float energy=exp(-dot(delta,delta)*.086)*point.w*(1.-smoothstep(.21,.96,dt));
      if(energy>intensity){age=dt;intensity=energy;}
    }
    if(element<.5){
      water+=vec3(1.95,.42,.062)*intensity*max(.0,.53+.29*b+.22*swirl)*exp(-2.62*age);
    }else if(element<1.5){
      if(intensity>.035){
        // Ice fractures along the edges of neighbouring crystals. Keep
        // these locked to world coordinates while water moves underneath.
        vec2 p=flow.zy*1.43+vec2(.02*swirl,.018*a);
        vec2 id=floor(p),f=fract(p);
        float first=9.,second=9.;
        for(int k=-1;k<=1;k++)for(int m=-1;m<=1;m++){
          vec2 offset=vec2(float(k),float(m));
          vec2 cell=id+offset;
          vec2 h=fract(sin(vec2(dot(cell,vec2(37.1,61.7)),dot(cell,vec2(99.4,17.3))))*14523.);
          vec2 r=offset+.23+.54*h-f;
          float ds=dot(r,r);
          second=min(second,max(ds,first));
          first=min(first,ds);
        }
        float cut=1.-smoothstep(.01,.062,second-first);
        float ice=smoothstep(.12,.43,intensity+.074*swirl+.06*a+.14*(first-.36));
        vec3 frozen=vec3(.148,.51,.72)*(.56+.34*wave+.19*swirl+.67*first);
        frozen+=vec3(.38,.68,.88)*cut*(.35+.67*crest);
        water=mix(water,frozen,ice*.87);
      }
    }else{
      float path=abs(swirl+.32*a+.19*b);
      float branch=exp(-31.*path)+.23*exp(-4.*path);
      water+=vec3(1.,.52,.13)*intensity*(.18+4.1*branch);
      water+=vec3(.86,.87,1.)*intensity*exp(-47.*path);
    }
  }
`;
