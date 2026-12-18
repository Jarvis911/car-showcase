import * as T from "three";
import { mesh, surface, V } from "./forge";
import { slope, ease, cliff } from "./route";
import { smoke } from "./breath";

// Leave rubber and tire haze where the rear axle actually slid. Resample
// by road distance so the tracks stay continuous on slower machines.
export function driftFX(world) {
  const rubber = new T.MeshBasicMaterial({
    color: 0x0c0d11,
    transparent: true,
    opacity: 0.67,
    side: T.DoubleSide,
    depthWrite: false,
  });
  rubber.forceSinglePass = true;
  const stripes = [-1, 1].map((side) => {
    const geo = surface(140, 1, () => [0, 0, 0]);
    const o = mesh(world, geo, rubber);
    o.frustumCulled = false;
    const origin = V(),
      p = V();
    return { o, side, origin, p };
  });
  const smokeMat = new T.ShaderMaterial({
    uniforms: { mist: { value: smoke() }, travel: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float travel;varying float fade,seed;varying vec2 st;
    void main(){
      vec4 info=instanceMatrix[3];float u=clamp((travel-info.w)/21.,0.,1.);
      seed=float(gl_InstanceID)*.349;
      vec3 p=info.xyz;
      p.x+=u*(1.+.83*sin(seed));
      p.y+=.16+u*(.54+.5*cos(seed));
      vec4 point=modelViewMatrix*vec4(p,1.);
      point.xy+=position.xy*(1.12+u*3.8);
      st=uv;fade=(1.-smoothstep(.06,.98,u))*smoothstep(.0,.09,u)*smoothstep(.81,4.,-point.z);
      gl_Position=projectionMatrix*point;
    }`,
    fragmentShader: `uniform sampler2D mist;uniform float travel;varying float fade,seed;varying vec2 st;
    void main(){
      float n=texture2D(mist,st*.53+vec2(seed,travel*.004)).r;
      float m=texture2D(mist,st*1.63+.25*n+seed).r;
      float a=smoothstep(.28,.86,n*.7+m*.3)*(1.-smoothstep(.07,.5,length(st-.5)));
      gl_FragColor=vec4(.72,.76,.82,a*fade*.18);
      #include <colorspace_fragment>
    }`,
  });
  const cloud = new T.InstancedMesh(new T.PlaneGeometry(), smokeMat, 96);
  cloud.frustumCulled = false;
  world.add(cloud);
  let last, idx;
  function reset() {
    last = 0;
    idx = 0;
    cloud.visible = false;
    cloud.instanceMatrix.array.fill(0);
    for (const s of stripes) {
      s.o.visible = false;
      s.o.geometry.setDrawRange(0, 0);
    }
  }
  reset();
  const stamp = new T.Matrix4(),
    a = V(),
    b = V();
  return {
    reset,
    update(d, car) {
      const live = d > 146 && d < cliff;
      cloud.visible = d > 146 && d < cliff + 16;
      smokeMat.uniforms.travel.value = d;
      for (const { o } of stripes) o.visible = d > 146 && d < cliff + 13;
      if (!live || idx >= 140) return;
      const steps = idx
        ? Math.min(Math.floor((d - last) / 0.59), 140 - idx)
        : 1;
      if (!steps) return;
      for (const { o, side, origin, p } of stripes) {
        const pos = o.geometry.attributes.position;
        car.localToWorld(p.set(0.778 * side, -0.35, 1.212));
        if (!idx) origin.copy(p);
        for (let i = 0; i < steps; i++) {
          const j = idx + i;
          a.lerpVectors(origin, p, (i + 1) / steps);
          const w = 0.127 * ease(0, 13, j);
          for (let k = 0; k < 2; k++) {
            b.copy(a);
            b.x += k ? w : -w;
            pos.setXYZ(2 * j + k, b.x, slope(-b.z) + 0.02, b.z);
          }
          const m = (j % 48) * 2 + Number(side > 0);
          stamp.makeTranslation(a.x, slope(-a.z), a.z);
          stamp.elements[15] = d;
          cloud.setMatrixAt(m, stamp);
        }
        pos.needsUpdate = true;
        o.geometry.setDrawRange(0, (idx + steps - 1) * 6);
        origin.copy(p);
      }
      idx += steps;
      last = d;
      cloud.instanceMatrix.needsUpdate = true;
    },
  };
}
