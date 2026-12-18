import * as T from "three";
import { smoke } from "./breath";
import { group, V } from "./forge";

// Expand a cloud around the rolling chassis, then split the hot core into
// two slipstreams. The centers follow the unfolding wings, not the camera.
// Both particle fields are sampled by distance for smooth slow motion.
export function embers(parent, tint, reduced) {
  const root = group(parent);
  root.visible = false;
  const phase = { value: 0 },
    a = { value: V() },
    b = { value: V() };
  const uniforms = {
    phase,
    tint,
    tipA: a,
    tipB: b,
    noiseMap: { value: smoke() },
    gain: { value: reduced ? 0.48 : 1 },
  };
  const shared = `
 uniform float phase;
 uniform vec3 tipA,tipB;
 varying vec2 st;
 varying float strength,seed;
 float hash(float p){return fract(sin(p*192.76)*2289.6);}
 vec3 particle(float k,float t){
    float angle=6.283185*hash(k+1.);
    float r=hash(k+2.);
    float signX=hash(k+4.)<.5?-1.:1.;
    float d=t*(1.6-.6*t);
    vec3 leading=mix(tipA,tipB,step(0.,signX));
    vec3 q=leading*smoothstep(.13,.71,t)*(.23+.96*hash(k+5.));
    q+=vec3(cos(angle+t*1.8),sin(angle+t*1.8),.6+hash(k+6.))*(.55+d*(1.55+3.3*r));
    q.y+=.7*t-3.6*t*t*r;
    q.z-=.82;
    return q;
 }`;
  function layer(count, ash, vertex, fragment) {
    const mat = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: ash ? T.NormalBlending : T.AdditiveBlending,
      vertexShader: shared + vertex,
      fragmentShader:
        `
     uniform float phase,gain;
     uniform vec3 tint;
     uniform sampler2D noiseMap;
     varying vec2 st;
     varying float strength,seed;
     ` + fragment,
    });
    mat.forceSinglePass = true;
    const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
    geo.instanceCount = count;
    const o = new T.Mesh(geo, mat);
    o.frustumCulled = false;
    o.renderOrder = ash ? 2 : 3;
    root.add(o);
  }
  layer(
    84,
    true,
    `void main(){
   float k=float(gl_InstanceID)+.89;
   seed=hash(k);
   float t=clamp((phase-.27*seed)*1.36,0.,1.);
   strength=smoothstep(0.,.12,t)*(1.-smoothstep(.24,.94,t));
   vec3 center=particle(k,t);
   center.z-=1.8+2.1*t;
   vec4 mv=modelViewMatrix*vec4(center,1.);
   float r=(1.2+hash(k+7.)*2.3)*(.53+1.16*t);
   mv.xy+=position.xy*r;
   st=uv-.5;
   gl_Position=projectionMatrix*mv;
 }`,
    `void main(){
   vec2 p=st+vec2(seed,seed*7.);
   float n=texture2D(noiseMap,p*.91+vec2(0.,phase*.66)).r;
   float detail=texture2D(noiseMap,p*2.09-vec2(phase*.47,0.)).r;
   float d=length(st)+(.6-n)*.25+(.5-detail)*.09;
   float density=(1.-smoothstep(.03,.49,d))*.72;
   vec3 dark=vec3(.042,.031,.039)+.06*n;
   float fire=smoothstep(.48,.85,n+.33*detail-.28*phase);
   vec3 c=mix(dark,tint*(1.35+detail)+vec3(.57,.41,.19)*fire,fire);
   gl_FragColor=vec4(c,density*strength*gain);
   #include <colorspace_fragment>
 }`,
  );
  layer(
    495,
    false,
    `void main(){
   float k=float(gl_InstanceID)+71.98;
   seed=hash(k);
   float t=clamp((phase-.36*seed)*(1.26+.69*hash(k+9.)),0.,1.);
   strength=smoothstep(.0,.055,t)*(1.-smoothstep(.34,.98,t));
   vec3 p=particle(k,t);
   vec3 prev=particle(k,t-.012);
   vec4 mv=modelViewMatrix*vec4(p,1.);
   vec2 v=(mat3(modelViewMatrix)*(p-prev)).xy;
   vec2 norm=v/max(.0001,length(v));
   float reach=min(.93,length(v)*(.67+3.2*seed));
   mv.xy+=strength*(norm*position.x*(.037+reach)+vec2(-norm.y,norm.x)*position.y*(.032+.106*seed));
   st=uv;
   gl_Position=projectionMatrix*mv;
 }`,
    `void main(){
   float h=abs(st.y-.5)*2.;
   float shape=exp(-14.*h*h)+.31*exp(-3.*h*h);
   float core=pow(st.x,3.);
   vec3 c=tint*(.62+core*1.1)+vec3(.99,.82,.57)*core*seed;
   gl_FragColor=vec4(c,shape*strength*gain*smoothstep(0.,.78,st.x));
   #include <colorspace_fragment>
 }`,
  );
  return (distance, vehicle, model) => {
    root.visible = distance > -6 && distance < 55;
    if (!root.visible) return;
    phase.value = (distance + 6) / 61;
    root.position.copy(distance < 0 ? vehicle.position : model.root.position);
    if (distance < 0) {
      a.value.setScalar(0);
      b.value.setScalar(0);
      return;
    }
    model.tips[0].getWorldPosition(a.value).sub(root.position);
    model.tips[1].getWorldPosition(b.value).sub(root.position);
  };
}
