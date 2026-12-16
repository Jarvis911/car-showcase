import * as T from "three";
import { random } from "../drive/scenery";

// Use world-space seeded fields so a scrub, preview and offline recording
// sample the same drops and petals. Wrapping a 96 m volume is invisible past
// the distance fade. The closest particles fade before crossing the lens.
const vertexShader = `
 attribute vec4 seed;
 uniform float clock,travel;
 uniform vec4 weather;
 uniform vec2 car;
 varying vec2 st;
 varying vec4 tint;
 const float tau=6.2831853;
 void main(){
   st=position.xy;
   float t=clock*tau/15.;
   float phase=seed.w*tau;
   float z=mod(96.*seed.z+travel,96.)-48.;
   float x=(seed.x-.5)*(weather.w*2.+7.);
   float y=seed.y*12.;
   float s=.48+.66*seed.w;
   vec2 extent;
   float angle=0.;
   vec3 rgb;
   float alpha;
   #if defined(RAIN)
      float rate=19.+floor(seed.x*5.);
      y=mod(y-12.*rate*clock/15.,12.);
      x+=y*.077+sin(phase+t)*.25;
      extent=vec2(.012,.239)*s;
      angle=-.098;
      rgb=mix(vec3(.29,.69,.95),vec3(.98,.33,.63),smoothstep(-4.,4.,x));
      alpha=.38*(1.-smoothstep(189.,193.,travel-z)*(1.-smoothstep(286.,290.,travel-z)));
   #elif defined(PETAL)
      y=mod(y-.8*clock+sin(t*3.+phase)*.33,12.);
      x+=sin(t*2.+phase)*1.7+cos(t*4.+seed.y*tau)*.57;
      angle=t*(6.+floor(7.*seed.z))+phase;
      extent=vec2(.031*(.24+.76*abs(cos(t*10.+x+phase))),.043)*s;
      rgb=mix(vec3(1.08,.49,.69),vec3(1.33,1.14,1.2),seed.x);
      alpha=.87;
   #elif defined(SPRAY)
      float a=fract(clock*(37.+floor(seed.z*10.))/15.+seed.w);
      float speed=clamp(car.y/90.,0.,1.);
      z=1.32+speed*a*(1.3+2.74*seed.z);
      x=car.x+sign(seed.x-.5)*(.807+(seed.y-.32)*a*.84+(seed.x-.5)*.26);
      y=.019+a*(.97*seed.y+.55)*(.93-a)*speed;
      extent=vec2(1.56,1.)*(.028+a*.185);
      angle=-sign(seed.x-.5)*.22;
      rgb=mix(vec3(.46,.49,.62),vec3(1.18,.28,.33),(.72-a)*.74);
      alpha=(1.-a)*speed*weather.z*weather.z*.046;
   #else
      y+=sin(t*3.+phase)*.71;
      x+=sin(t*2.+phase)*.68;
      #ifdef MOTES
        extent=vec2(.038)*s;rgb=vec3(1.78,.79,.31);
        alpha=.26;
      #else
        extent=vec2(.079)*s;rgb=vec3(2.57,.94,.18);
        alpha=.77;
      #endif
      alpha*=.54+.46*sin(t*7.+phase*3.);
   #endif
   vec3 p=vec3(x,y,z);
   vec4 eye=viewMatrix*vec4(p,1.);
   alpha*=smoothstep(1.34,4.65,-eye.z)*(1.-smoothstep(21.,44.,-eye.z));
   #if !defined(SPRAY)
     // Never emit inside the car, even in the cockpit and reflected view.
     alpha*=smoothstep(.016,.37,y)*smoothstep(0.,.47,max(abs(x-car.x)-1.,max(abs(z)-2.4,y-1.22)));
   #endif
   tint=vec4(rgb,alpha);
   vec2 offset=position.xy*extent;
   eye.xy+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*offset;
   gl_Position=projectionMatrix*eye;
   if(alpha<.001||cameraPosition.y<0.)gl_Position=vec4(-2.,0.,0.,1.);
 }
`;
const fragmentShader = `
 varying vec2 st;
 varying vec4 tint;
 void main(){
  float r=dot(st,st);
  #if defined(PETAL)
    float a=1.-smoothstep(.64,.97,r+.23*st.y+.29*exp(-st.x*st.x*30.)*max(0.,st.y));
  #elif defined(RAIN)
    float a=max(0.,(1.-abs(st.x))*(1.-r));
  #elif defined(SPRAY)
    float a=exp(-3.*r)*(1.-smoothstep(.75,1.,r));
  #else
    float a=exp(-4.*r)*.51+.72*exp(-21.*r);
  #endif
  gl_FragColor=vec4(tint.rgb,a*tint.w);
 }
`;

export function weatherFX(id, root, uniforms) {
  const rand = random(412),
    layers = [];
  const car = { value: new T.Vector2() };
  function particles(kind, count) {
    const geo = new T.InstancedBufferGeometry();
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
    );
    geo.setAttribute(
      "seed",
      new T.InstancedBufferAttribute(new Float32Array(4 * count).map(rand), 4),
    );
    const material = new T.ShaderMaterial({
      defines: { [kind]: 1 },
      vertexShader,
      fragmentShader,
      uniforms: { ...uniforms, car },
      transparent: true,
      depthWrite: false,
      blending:
        kind === "PETAL" || kind === "SPRAY"
          ? T.NormalBlending
          : T.AdditiveBlending,
    });
    const mesh = new T.Mesh(geo, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 997;
    root.add(mesh);
    layers.push(mesh);
  }
  if (id === "japan") particles("PETAL", 1450);
  if (id === "cyberpunk") particles("RAIN", 4390);
  if (id === "china") particles("FIREFLY", 540);
  if (id === "miami") particles("MOTES", 595);
  if (id !== "japan") particles("SPRAY", 176);
  return {
    update(state) {
      car.value.set(state.x, state.speed);
    },
    dispose() {
      for (const { geometry, material } of layers) {
        geometry.dispose();
        material.dispose();
      }
    },
  };
}
