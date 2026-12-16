import * as T from "three";
import { turn, lighting } from "./shaders";

const vertexShader = `
 varying vec3 p;
 varying vec4 clip;
 void main(){
  p=position;
  clip=projectionMatrix*viewMatrix*vec4(p,1.);
  gl_Position=clip;
 }`;
const fragmentShader =
  turn +
  lighting +
  `
 varying vec3 p;
 varying vec4 clip;
 uniform sampler2D tarmac,aggregate,reflected;
 uniform vec3 motorPos;
 uniform vec2 texel;
 float line(float x,float w){
    float aa=clamp(fwidth(x)*.51,.001,.143);
    return bar(x,w,aa);
 }
 vec3 mirror(vec2 uv,vec2 distortion,float rough){
    vec2 q=clamp(uv+distortion,vec2(.002),vec2(.998));
    vec2 vertical=vec2(0.,rough*2.45);
    vec2 dx=vec2(rough*.51,0.);
    vec3 c=texture2D(reflected,q).rgb*.35;
    c+=.19*(texture2D(reflected,q+vertical).rgb+texture2D(reflected,q-vertical).rgb);
    c+=.105*(texture2D(reflected,q+dx-vertical*2.).rgb+texture2D(reflected,q-dx+vertical*2.).rgb);
    c+=.03*(texture2D(reflected,q+vertical*4.).rgb+texture2D(reflected,q-vertical*4.).rgb);
    if(any(isnan(c))||any(isinf(c)))return vec3(.051,.061,.09);
    return clamp(c,.0,18.);
 }
 float transom(float x,float z){
   float s=mod(z,576.);
   if(Miami)return 1.-.47*bar(s-424.,3.6,.99);
   if(Neon)return 1.-.74*smoothstep(186.,197.,s)*(1.-smoothstep(275.,285.,s));
   if(China)return .97-.27*bar(mod(z+36.,144.)-72.,2.1,1.3);
   return .98-.47*bar(s-361.,3.45,.84);
 }
 void main(){
   vec2 uv=clip.xy/clip.w*.5+.5;
   uv.y=1.-uv.y;
   vec3 view=normalize(cameraPosition-p);
   float x=p.x-curve(p.z),z=mod(travel-p.z,576.);
   vec2 world=vec2(x,z);
   float d=length(cameraPosition-p),a=abs(x),shoulder=Edge-a;
   float across=abs(view.y);
   vec3 field=texture2D(dust,world/vec2(16.,36.)).rgb;
   float smear=texture2D(dust,world/vec2(4.,48.)).g;
   float fine=texture2D(dust,world/vec2(3.,6.)).g;
   vec2 drift=vec2(sin(clock*.418879),cos(clock*.418879)-1.);
   float ripples=texture2D(dust,world/vec2(29.,4.)+.068*drift).g;
   if(shoulder<-.13){
     vec2 water=world*vec2(.139,.79);
     vec2 chop=texture2D(dust,water-vec2(.036,.031)*drift-vec2(0.,clock/15.)).rg-.5;
     chop+=texture2D(dust,water*.22+vec2(clock/15.,0.)+vec2(.039,.08)*drift).gr-.5;
     vec2 dist=vec2(chop.y,chop.x+2.*(ripples-.5));
     vec3 r=mirror(uv,dist*vec2(.029,.052),.0016);
     float glints=pow(sat(1.-abs(chop.x-.37)),12.);
     vec3 sea=mix(vec3(.04,.11,.21),vec3(.026,.12,.145),ripples)*(.46+.64*smear);
     vec3 c=r*.66+sea*(1.-.75*Night);
     c+=min(vec3(.54),r)*glints*1.21;
     gl_FragColor=vec4(c,1.);return;
   }
   vec2 repeatAt=world/4.5;
   float grit=texture2D(tarmac,repeatAt).r;
   vec2 normal=texture2D(aggregate,repeatAt).xy-.5;
   float grains=texture2D(dust,world*vec2(.36,.18)).r;
   float w=field.g*.64+fine*.22+smear*.14;
   float puddle=smoothstep(.45,.73,w+.17*(Wet-.5));
   float mist=texture2D(dust,world/vec2(4.,288.)).g;
   float lanes=Edge>8.?3.7:(Japan?3.4:3.56);
   float track=mod(x+lanes*.5,lanes)-lanes*.5;
   float wheels=abs(abs(track+.058*sin(.13*z))-.78);
   float stripe=exp(-wheels*wheels*8.)*(.46+mist);
   float glaze=clamp(Wet*(.34+.39*field.g+.55*puddle)-.12*stripe,.02,1.);
   vec2 ripple=(normal*vec2(.068,.087)+vec2(fine-.5,smear-.5)*vec2(.032,.025))*(1.-.71*puddle);
   ripple*=min(1.,6./d+.24);
   float spread=(.00145+.0052*(1.-puddle))*(1.-.45*across);
   vec3 wet=mirror(uv,ripple,spread);
   vec3 t=ambient*(.22+.18*sat(d*.02))+.052;
   t*=clamp(.62+1.35*grit+.26*(grains-.5)+.19*(mist-.5)+.26*(field.g-.5),.43,1.83);
   t*=1.-.19*stripe;
   t*=1.-.19*line(track+1.46+.034*smear,.011);
   float expansion=mod(z+x*.048,36.)-21.;
   t*=1.-.27*line(expansion,.016);
   t*=1.-.37*line(shoulder-.69,.015);
   float shadow=transom(x,z);
   float palms=texture2D(dust,vec2((x+.8*z)/28.,z*.021)).g;
   float shade=smoothstep(.44,.69,palms-.04*sin(x*2.+z));
   if(Japan||Miami)t*=.82+.34*shade;
   t*=shadow;
   vec3 c=linearRGB(t);
   float fresnel=pow(sat(1.-across),4.);
   float blend=glaze*(.32+.39*fresnel)*(.41+2.19*grit+.67*(grains-.5));
   c*=1.-.4*glaze;
   c+=min(wet,vec3(3.9))*blend;
   c*=.78+.73*grit;
   c+=vec3(.19,.18,.21)*pow(max(0.,grains-.28),2.)*sat(12./d);
   float foot=exp(-abs(shoulder)*2.);
   float lamp=pow(sat(.5+.5*cos((z-.3*x)*.5235988)),6.);
   vec3 lights=mix(accent,practical,step(0.,x));
   float spill=exp(-.56*abs(shoulder))*(.12+.88*lamp)*(.19+.87*smear);
   c+=linearRGB(lights)*spill*(Neon?.58:.33);
   c*=1.-.49*foot;
   float material=clamp(.79+.84*(grit-.27)+.41*(fine-.5),.1,1.);
   vec3 paint=mix(vec3(.69,.71,.78),ambient,.26)*material*(.62-.32*Night+.25*shadow);
   float dash=1.-smoothstep(1.53,1.61,abs(mod(z,9.)-4.5));
   float lane=line(abs(track)-lanes*.5,.076)*(1.-step(Edge-1.,a));
   float edge=line(shoulder-.44,.088);
   vec3 gold=vec3(.92,.43,.039)*(.93-.39*Night);
   if(Edge<8.&&China){
      lane=line(abs(track)-lanes*.5,.062);
      c=mix(c,gold*material,.88*lane);
      lane=0.;
   }
   if(Edge<8.&&Japan){
      lane=line(a,.068);
      c=mix(c,gold*material,lane*.91);
      lane=0.;
   }
   if(Neon){
     c+=linearRGB(lights)*line(shoulder-.38,.039)*(1.42+.54*sin(z*.404));
     c+=linearRGB(lights)*line(shoulder-.55,.039)*.46;
     edge=0.;
   }
   c=mix(c,paint,.92*lane*dash);
   c=mix(c,(x<0.&&!Japan&&!China?gold*material:paint),edge);
   float marker=line(mod(z,6.)-2.4,.074);
   c+=vec3(1.38,.86,.26)*line(shoulder-.235,.064)*marker;
   c+=vec3(.87,.93,1.)*line(abs(track)-lanes*.5,.047)*marker*.58;
   // Worn thermoplastic markings before the light-controlled crossings.
   // A single analytic layer avoids coplanar geometry on the road surface.
   if(Miami || Japan){
     float crossing=Miami?min(abs(z-94.),abs(z-335.)):min(abs(z-164.),abs(z-265.));
     float stop=Miami?min(abs(z-89.),abs(z-330.)):min(abs(z-159.),abs(z-260.));
     float rail=1.-smoothstep(1.74,1.8,crossing);
     float walk=line(mod(x+.44,.88)-.44,.222);
     float street=(1.-smoothstep(Edge-.87,Edge-.65,a));
     float worn=clamp(.59+1.57*(grit-.23)+.25*(smear-.3)-stripe*.24,0.,.92);
     float mask=street*max(walk*rail,1.-smoothstep(.184,.232,stop));
     c=mix(c,paint*1.16,mask*worn);
     if(Miami){
        float arrow=mod(z+22.,144.)-82.;
        float stem=line(track,.139)*line(arrow,1.59);
        float head=line(abs(track)-.64*(2.36-arrow),.16)*line(arrow-1.93,.557);
        c=mix(c,paint,max(stem,head)*worn*street*sat(shoulder-1.12));
     }
   }
   if(Neon){
      float s=mod(z,48.);
      float warning=line(mod(z+x*.62,.93)-.465,.194);
      float caution=line(s-1.52,1.34)*line(shoulder-1.04,.29);
      c=mix(c,mix(vec3(.024),vec3(.88,.43,.029),warning),caution*.72);
   }
   // Cast-iron inspection covers, bolt ring, water sitting in the
   // stamped grid and narrow drains recessed into the shoulder.
   if(d<38.){
     vec2 off=vec2(x-1.22,mod(z+22.,72.)-36.);
     float r=length(off);
     if(r<.39){
        float grooves=line(mod(off.x+off.y,.044)-.022,.007)+line(mod(off.x-off.y,.044)-.022,.007);
        float disk=1.-smoothstep(.341,.362,r);
        vec3 castIron=vec3(.073,.076,.087)*(.53+.41*grit+.29*grooves);
        castIron*=1.-.92*line(r-.302,.018);
        castIron+=linearRGB(ambient)*.21*line(r-.341,.007);
        float bolt=line(r-.274,.014)*line(mod(atan(off.x,off.y),.785398)-.392699,.069);
        c=mix(c,castIron+wet*.076, disk*(1.-smoothstep(22.,36.,d)));
        c*=1.-.68*bolt;
     }
     float drain=line(shoulder-.212,.164)*line(mod(z,24.)-10.,.391);
     float gap=line(mod(z,.109)-.0545,.033)*line(shoulder-.215,.128);
     c=mix(c,vec3(.031+.059*grit)*(1.-.965*gap)+wet*.028,drain);
   }
   if(Japan){
     // Scattered fallen blossom caught in the gutter.
     vec2 cell=world*vec2(29.,20.);
     float seed=hash21(floor(cell));
     float fleck=1.-smoothstep(.18,.38,length(fract(cell)-.5));
     c+=vec3(.76,.39,.48)*step(.999-.17*foot,seed)*fleck*(1.-smoothstep(5.,13.,d));
   }
   // At low sun angles the car casts a long, soft penumbra across the
   // rough substrate. Leave the specular layer of the puddles visible.
   vec2 delta=p.xz-vec2(motorPos.x,0.);
   if(Miami||Japan){
      float trail=max(delta.y,0.);
      float taper=1.-smoothstep(3.,12.,trail);
      float side=abs(delta.x+trail*(Miami?.096-skyTurn:-.41));
      float dim=(1.-smoothstep(.83,.97+trail*.119,side))*taper*smoothstep(-1.,1.,delta.y);
      c*=1.-dim*(.46-.27*glaze)*(Miami?1.:.72);
   }
   // Photometric pools on the road from the moving hero car.
   float beam=exp(-abs(abs(delta.x)-.75)*1.05);
   float braking=exp(-abs(delta.y-motorPos.z)*1.1)*beam;
   c+=vec3(1.,.002,.003)*braking*(.045+.44*motorPos.y);
   float lightZ=abs(delta.y+4.8);
   float lamps=smoothstep(1.8,3.,-delta.y)*exp(-lightZ*.265)*beam*beam;
   c+=vec3(.11,.136,.169)*lamps*(.15+.69*Night)*(.48+2.*grit);
   c*=1.-.69*exp(-.5*pow(abs(delta.x)/1.04,4.)-.5*pow(abs(delta.y)/2.27,4.));
   gl_FragColor=vec4(aerial(c,p),1.);
 }`;

// The mirror is a second camera reflected in the road plane. Flip its Y basis
// as well as position so the usual face culling still works. Floor, shadow
// decals and light pools must never enter this pass.
export function boulevard(group, uniforms, renderer) {
  const ground = new T.PlaneGeometry(910, 720).rotateX(-Math.PI / 2);
  const target = new T.WebGLRenderTarget(1, 1, {
    type: renderer.extensions.has("EXT_color_buffer_float")
      ? T.HalfFloatType
      : T.UnsignedByteType,
  });
  const eye = new T.PerspectiveCamera();
  const motorPos = new T.Vector3();
  const texel = new T.Vector2();
  const floor = new T.Mesh(
    ground,
    new T.ShaderMaterial({
      uniforms: {
        ...uniforms,
        reflected: { value: target.texture },
        motorPos: { value: motorPos },
        texel: { value: texel },
      },
      vertexShader,
      fragmentShader,
    }),
  );
  floor.renderOrder = 5;
  floor.frustumCulled = false;
  group.add(floor);
  const aim = new T.Vector3(),
    size = new T.Vector2();
  function reflect(scene, camera, state, brake, quality, hidden) {
    renderer.getDrawingBufferSize(size);
    const scale = quality ? 0.69 : 0.43;
    const w = Math.round(size.x * scale),
      h = Math.round(size.y * scale);
    if (w !== target.width || h !== target.height) {
      target.setSize(w, h);
      texel.set(1 / w, 1 / h);
    }
    camera.updateMatrixWorld();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    eye.position.copy(camera.position);
    eye.position.y *= -1;
    camera.getWorldDirection(aim);
    aim.y *= -1;
    aim.add(eye.position);
    eye.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    eye.up.x *= -1;
    eye.up.z *= -1;
    eye.lookAt(aim);
    motorPos.set(state.x, brake ? 1 : 0, 2.47);
    const r = renderer.getRenderTarget();
    floor.visible = false;
    const disabled = hidden.filter((o) => o.visible);
    for (const o of disabled) o.visible = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, eye);
    renderer.setRenderTarget(r);
    for (const o of disabled) o.visible = true;
    floor.visible = true;
  }
  return {
    reflect,
    dispose: () => {
      ground.dispose();
      floor.material.dispose();
      target.dispose();
    },
  };
}
