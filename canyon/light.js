import * as T from "three";
import { stageAt, stages, smooth } from "./track.js";

const common = `
uniform sampler2D grit;
uniform float tick,edition,split,compareRaw;
uniform vec3 sun,eye;
uniform vec2 size;
uniform bool mirror;
float level(float n){
 float s=gl_FragCoord.x/size.x;
 float k=edition-1.+smoothstep(split-.006,split+.006,s);
 return step(n-.5,mix(k,1.+16.*step(split,s),compareRaw));
}
float noise2(vec2 v){return texture2D(grit,v/256.).r;}
float noise3(vec3 v){
 vec3 p=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 vec2 u=p.xy+f.xy+vec2(39.,67.)*p.z;
 return mix(noise2(u+.5),noise2(u+vec2(39.5,67.5)),f.z);
}
float fbm(vec2 v){
 return .5*noise2(v)+.29*noise2(v*2.13+.3)+.14*noise2(v*4.2)+.07*noise2(v*9.1);
}
vec3 sky(vec3 dir){
 float warm=level(6.);
 vec3 s=normalize(sun);
 float facing=clamp(dot(dir,s),0.,1.);
 float d=length(dir-s);
 float y=max(0.,dir.y);
 float fade=pow(clamp(y*1.54,0.,1.),.55);
 vec3 c=mix(vec3(1.,.73,.5),vec3(.208,.313,.437),fade);
 float cloud=fbm(dir.xz/(.11+y)*vec2(2.7,6.5)+tick*.035);
 c+=.24*smoothstep(.39,.74,cloud)*smoothstep(0.,.19,y)*vec3(1.,.62,.38);
 c=mix(c,vec3(1.08,.73,.4),.47*facing*facing);
 c+=vec3(1.,.68,.33)*(.34*pow(facing,19.)+.66*exp(-20.*d));
 c+=vec3(1.,.98,.79)*(1.-smoothstep(.033,.039,d))*2.;
 c+=vec3(1.,.9,.64)*.54*exp(-185.*d*d);
 return mix(mix(vec3(.82,.9,1.),vec3(.22,.59,.91),smoothstep(-.25,.62,y)),c,warm);
}
vec3 atmosphere(vec3 c,vec3 p){
 vec3 v=p-eye;
 float dist=length(v);
 float cosA=max(dot(normalize(v),sun),0.);
 float day=level(6.);
 float haze=level(11.);
 float sunlit=pow(cosA,6.);
 vec3 f=mix(vec3(.82,.9,1.),mix(vec3(.89,.55,.34),vec3(1.35,.94,.59),sunlit),day);
 float opacity=1.-exp(-dist*(.00054+haze*(.00121+.00058*sunlit)));
 opacity+=.088*haze*smoothstep(22.,135.,dist)*exp(-.08*max(0.,p.y))*fbm(p.xz*.023+tick*.18);
 return mix(c,f,min(opacity,.99));
}
`;
const vertex = `
varying vec3 wp,wn,vLocal,vCol;
varying vec2 st;
attribute vec3 tint;
void main(){
 vec4 p=vec4(position,1.);
 vec3 n=normal;
 vCol=tint;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 mat3 m=mat3(instanceMatrix);
 n=m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
 #ifdef USE_INSTANCING_COLOR
 vCol=instanceColor;
 #endif
 #endif
 vec4 w=modelMatrix*p;
 wp=w.xyz;
 wn=normalize(mat3(modelMatrix)*n);
 vLocal=position;
 st=uv;
 gl_Position=projectionMatrix*viewMatrix*w;
}`;
const lighting =
  common +
  `
varying vec3 wp,wn,vLocal,vCol;
varying vec2 st;
uniform sampler2D depthNear,depthWide;
uniform mat4 mNear,mWide;
float compareShadow(sampler2D map,vec3 coord,float px){
 vec2 uv=coord.xy;
 float lit=0.;
 vec2 f=fract(uv/px);
 vec2 at=uv+(.5-f)*px;
 // Collapse the four overlapping 2x2 kernels into nine unique taps.
 vec3 wx=vec3(1.-f.x,1.,f.x),wy=vec3(1.-f.y,1.,f.y);
 for(int j=0;j<3;j++)for(int i=0;i<3;i++){
   vec2 u=at+px*vec2(float(i-1),float(j-1));
   lit+=step(coord.z,texture2D(map,u).r)*wx[i]*wy[j];
 }
 return .25*lit;
}
float visibility(vec3 p,vec3 n){
 if(level(6.)<.5)return 1.;
 float slope=1.-max(0.,dot(n,sun));
 vec3 a=(mNear*vec4(p+n*(.009+.045*slope),1.)).xyz*.5+.5;
 vec3 b=(mWide*vec4(p+n*(.12+.26*slope),1.)).xyz*.5+.5;
 float ca=max(abs(a.x-.5),abs(a.y-.5)),cb=max(abs(b.x-.5),abs(b.y-.5));
 float nearLight=1.,farLight=1.;
 if(ca<.5)nearLight=compareShadow(depthNear,a-vec3(0.,0.,.00017),1./1536.);
 if(cb<.5&&ca>.43)farLight=mix(compareShadow(depthWide,b-vec3(0.,0.,.00064),1./1024.),1.,smoothstep(.42,.5,cb));
 return mix(nearLight,farLight,smoothstep(.43,.5,ca));
}
vec3 shade(vec3 albedo,vec3 n,float ao,float gloss,float specular){
 float env=level(6.);
 vec3 v=normalize(eye-wp);
 vec3 h=normalize(v+sun);
 float ndl=max(0.,dot(n,sun));
 float shadow=visibility(wp,normalize(wn));
 float spec=pow(max(0.,dot(n,h)),gloss);
 vec3 indirect=mix(vec3(.39,.252,.177),vec3(.632,.545,.505),n.y*.5+.5);
 vec3 fill=mix(vec3(.76),indirect,env);
 vec3 key=mix(vec3(.49),vec3(1.44,.985,.65),env);
 return albedo*(fill+key*shadow*ndl)*mix(1.,ao,level(5.))+vec3(1.,.89,.7)*spec*specular*shadow;
}
`;
const skyVert = `
varying vec3 ray;
void main(){
 vec3 p=vec3(position.xy,1.);
 ray=vec3(p.x/projectionMatrix[0][0],p.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
 gl_Position=vec4(position.xy,1.,1.);
}`;
const quadVert = `varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const grade =
  common +
  `
uniform sampler2D picture;
uniform vec2 light;
uniform float boost;
varying vec2 coord;
vec3 curve(vec3 c){
 vec3 v=c*c*1.12;
 return sqrt(clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),.0,1.));
}
void main(){
 vec2 uv=coord;
 vec3 c=texture2D(picture,uv).rgb;
 vec2 r=uv-.5;
 float w=level(11.);
 // Subpixel contrast blend on high-frequency edges of the car and flag.
 vec2 texel=1./size;
 vec3 left=texture2D(picture,uv-vec2(texel.x,0.)).rgb;
 vec3 right=texture2D(picture,uv+vec2(texel.x,0.)).rgb;
 vec3 top=texture2D(picture,uv+vec2(0.,texel.y)).rgb;
 vec3 bottom=texture2D(picture,uv-vec2(0.,texel.y)).rgb;
 vec3 avg=(left+right+top+bottom)*.25;
 c=mix(c,avg,.52*smoothstep(.042,.29,length(avg-c)));
 float solar=0.;
 vec2 delta=(light-uv)*.072;
 if(edition>=11.)for(int j=1;j<=8;j++){
  vec2 t=uv+float(j)*delta;
  vec3 sampleCol=textureLod(picture,t,3.).rgb;
  solar+=smoothstep(.84,1.12,sampleCol.g)*.026;
 }
 float aspect=size.x/size.y;
 float facing=1.-smoothstep(.0,.51,length((light-uv)*vec2(aspect,1.)));
 c+=vec3(1.,.69,.34)*solar*(.25+facing)*w;
 vec3 hot=vec3(0.);
 if(edition>=13.)for(int j=1;j<=5;j++){
   vec3 a=textureLod(picture,uv,float(j)+.3).rgb;
   hot+=max(vec3(0.),a-.84)*.18;
 }
 c+=hot*level(13.)*.68;
 float zoom=clamp(length(r)*2.-.32,0.,1.)*(.009+.049*boost)*w;
 vec3 motion=vec3(0.);
 if(zoom>.0004){
 for(int j=1;j<=4;j++)motion+=texture2D(picture,uv-r*zoom*float(j)/4.).rgb;
 c=mix(c,.25*motion,min(zoom*26.,.82));
 }
 c=mix(c,mix(c,curve(c),.73),level(14.));
 c*=1.-.46*dot(r,r)*level(6.);
 c+=((noise2(gl_FragCoord.xy+floor(tick*24.)*vec2(34.,47.))-.5)*.018)*level(4.);
 if(split>0.&&split<1.)c+=vec3(1.,.92,.74)*(.13*exp(-abs(uv.x-split)*75.)+1.3*(1.-smoothstep(.0007,.0026,abs(uv.x-split))));
 gl_FragColor=vec4(c,1.);
}`;
export function daylight(renderer, scene) {
  const V = T.Vector3,
    M = T.Matrix4;
  const data = new Uint8Array(256 * 256);
  let seed = 36251;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = seed % 256;
  }
  const grit = new T.DataTexture(data, 256, 256, T.RedFormat);
  grit.wrapS = grit.wrapT = T.RepeatWrapping;
  grit.minFilter = grit.magFilter = T.LinearFilter;
  grit.needsUpdate = true;
  const sun = new V(0.27, 0.222, -1).normalize(),
    eye = new V(),
    size = new T.Vector2();
  const U = Object.fromEntries(
    Object.entries({
      sun,
      eye,
      size,
      grit,
      tick: 0,
      edition: 17,
      split: 0,
      boost: 0,
      mirror: false,
      light: new T.Vector2(),
      hero: new V(),
      heroAxis: new T.Vector2(1, 0),
      thrust: new T.Vector2(),
      stopLight: 0,
      compareRaw: 0,
    }).map(([k, value]) => [k, { value }]),
  );
  function mat(fragment, props = {}, extra = {}) {
    const material = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: lighting + fragment,
      uniforms: { ...U, ...extra },
      ...props,
    });
    material.defaultAttributeValues.tint = [1, 1, 1];
    return material;
  }
  const depthMat = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const shadows = [
    [1536, 35, 17, "Near"],
    [1024, 170, 111, "Wide"],
  ].map(([n, r, lead, name]) => {
    const depth = new T.DepthTexture(n, n, T.UnsignedIntType);
    const target = new T.WebGLRenderTarget(n, n, { depthTexture: depth });
    const lens = new T.OrthographicCamera(-r, r, r, -r, 0.1, 660);
    const matrix = new M();
    U["depth" + name] = { value: depth };
    U["m" + name] = { value: matrix };
    return function (p) {
      const at = p.clone().add(new V(0, 0, -lead));
      lens.position.copy(at).addScaledVector(sun, 330);
      lens.lookAt(at);
      lens.updateMatrixWorld();
      matrix.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse);
      renderer.setRenderTarget(target);
      renderer.render(scene, lens);
    };
  });
  const type = renderer.extensions.has("EXT_color_buffer_float")
    ? T.HalfFloatType
    : T.UnsignedByteType;
  const target = new T.WebGLRenderTarget(1, 1, {
    type,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  // Supersample geometry edges for captures, including the narrow light
  // strip and wing. Keep the normal real-time pass single-sampled.
  const gl = renderer.getContext();
  const formats = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    type === T.HalfFloatType ? gl.RGBA16F : gl.RGBA8,
    gl.SAMPLES,
  );
  const samples = Array.from(formats || []).find((n) => n <= 4) ?? 0;
  function captureQuality(high) {
    const next = high ? samples : 0;
    if (target.samples !== next) {
      target.dispose();
      target.samples = next;
    }
  }
  U.picture = { value: target.texture };
  const final = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: U,
      vertexShader: skyVert,
      fragmentShader:
        common +
        "varying vec3 ray;void main(){gl_FragColor=vec4(sky(normalize(ray)),1.);}",
      depthWrite: false,
      depthTest: false,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  sky.layers.set(1);
  scene.add(sky);
  const screen = new T.Mesh(
    sky.geometry,
    new T.ShaderMaterial({
      uniforms: U,
      vertexShader: quadVert,
      fragmentShader: grade,
      depthWrite: false,
      depthTest: false,
    }),
  );
  screen.frustumCulled = false;
  final.add(screen);
  const mirrorCam = new T.PerspectiveCamera();
  mirrorCam.layers.enable(1);
  const lake = new T.WebGLRenderTarget(1, 1, { type });
  U.lake = { value: lake.texture };
  U.projection = { value: new T.Matrix4() };
  let wideAt = -1e4;
  function draw(camera, p, t, boost, story, force = false) {
    const stage = story ? stageAt(t) : 17;
    U.edition.value = t < 2.95 && story ? 17 : stage;
    U.split.value =
      story && stage >= 2 && stage < 15
        ? 1 - smooth(0, 0.83, t - stages[stage][0])
        : 0;
    U.compareRaw.value = story && stage === 15 ? 1 : 0;
    if (U.compareRaw.value)
      U.split.value = 0.94 * smooth(42, 42.81, t) * smooth(45.3, 43.52, t);
    U.tick.value = t;
    U.boost.value = boost;
    U.hero.value.copy(p);
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x, size.y);
    camera.layers.enable(1);
    camera.layers.enable(2);
    camera.updateMatrixWorld();
    const l = camera.position.clone().addScaledVector(sun, 500).project(camera);
    U.light.value.set(l.x * 0.5 + 0.5, l.y * 0.5 + 0.5);
    if (U.edition.value >= 6) {
      scene.overrideMaterial = depthMat;
      shadows[0](p);
      if (force || Math.abs(-p.z - wideAt) > 10) {
        shadows[1](p);
        wideAt = -p.z;
      }
      scene.overrideMaterial = null;
    }
    if (p.z < -760 && p.z > -1235 && U.edition.value >= 8) {
      mirrorCam.copy(camera);
      mirrorCam.layers.disable(2);
      mirrorCam.position.y *= -1;
      const look = camera.getWorldDirection(new V());
      look.y *= -1;
      mirrorCam.up.set(0, 1, 0);
      mirrorCam.lookAt(look.add(mirrorCam.position));
      mirrorCam.updateMatrixWorld();
      U.projection.value.multiplyMatrices(
        mirrorCam.projectionMatrix,
        mirrorCam.matrixWorldInverse,
      );
      eye.copy(mirrorCam.position);
      U.mirror.value = true;
      lake.setSize(Math.ceil(size.x * 0.6), Math.ceil(size.y * 0.6));
      renderer.setRenderTarget(lake);
      renderer.render(scene, mirrorCam);
      U.mirror.value = false;
    }
    eye.copy(camera.position);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(final, ortho);
  }
  return { U, mat, draw, common, captureQuality };
}
