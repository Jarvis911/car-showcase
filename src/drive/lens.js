import * as T from "three";
import { vehicleList } from "../tour/palettes";

// A half-float scene keeps the intensity of tail lamps and emissive glass.
// A normalized buffer is sufficient on phones without float render targets.
const vertexShader = `
 varying vec2 st;
 void main() {
   st=uv;
   gl_Position=vec4(position.xy,0.,1.);
 }`;
const highlights = `
 varying vec2 st;
 uniform sampler2D image;
 uniform vec2 pixel;
 vec3 bright(vec2 p) {
   vec3 c=texture2D(image,p).rgb;
   float peak=max(c.r,max(c.b,c.g));
   return min(c,vec3(4.))*smoothstep(.42,1.24,peak);
 }
 void main() {
   vec2 v=pixel*vec2(-1.,1.);
   gl_FragColor=vec4((bright(st-pixel)+bright(st+pixel)+bright(st+v)+bright(st-v))*.25,1.);
 }`;
const blur = `
 varying vec2 st;
 uniform vec2 delta;
 uniform sampler2D image;
 void main(){
   vec3 c=.227*texture2D(image,st).rgb;
   c+=.3162*(texture2D(image,st+delta*1.3846).rgb+texture2D(image,st-delta*1.3846).rgb);
   c+=.0703*(texture2D(image,st+delta*3.2308).rgb+texture2D(image,st-delta*3.2308).rgb);
   gl_FragColor=vec4(c,1.);
 }`;

// Reconstruct the world position at each pixel. Only the city and passing
// traffic move through the shutter. The cockpit and the physical outline of
// the GT stay fixed. This also keeps the blur from washing over the roofline.
const develop = `
 varying vec2 st;
 uniform sampler2D image,depth,halo,wide;
 uniform mat4 unproject,projectScene;
 uniform vec4 hubs;
 uniform vec2 heading;
 uniform vec2 pixel;
 uniform vec3 slide,solar;
 uniform float aspect;
 float arcLight(vec2 q,float r,float feather) {
   return 1.-smoothstep(r,r+feather,length(q));
 }
 // Sample the sun through the main depth buffer. The effect disappears
 // behind an overpass, a solid building, or the car, including after a cut.
 vec3 flare(){
   if(solar.z<.001)return vec3(0.);
   vec2 stepSize=vec2(.013/aspect,.013);
   float light=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     vec2 pt=solar.xy+vec2(float(i),float(j))*stepSize;
     light+=step(.999998,texture2D(depth,pt).r);
   }
   vec2 delta=(st-solar.xy)*vec2(aspect,1.);
   vec2 lineOfSight=(solar.xy-.5)*vec2(aspect,1.);
   vec3 burn=vec3(.31,.092,.022)*exp(-9.2*length(delta));
   burn+=vec3(.326,.156,.089)*exp(-abs(delta.y)*212.-abs(delta.x)*6.7);
   burn+=vec3(.026,.061,.058)*arcLight(delta+lineOfSight*1.93,.025,.009);
   burn+=vec3(.064,.017,.003)*arcLight(delta+lineOfSight*2.48,.012,.023);
   return burn*(light/9.)*solar.z;
 }
 uniform float shutter,steer,carX;
 uniform bool cockpit;
 float luma(vec3 c){return dot(c,vec3(.27,.62,.11));}
 vec3 filtered(vec3 c) {
   vec3 l=texture2D(image,st-vec2(pixel.x,0.)).rgb;
   vec3 r=texture2D(image,st+vec2(pixel.x,0.)).rgb;
   vec3 b=texture2D(image,st-vec2(0.,pixel.y)).rgb;
   vec3 t=texture2D(image,st+vec2(0.,pixel.y)).rgb;
   vec2 grad=vec2(luma(l-r),luma(b-t));
   float edge=length(grad);
   float center=luma(c);
   float contrast=max(abs(center-(luma(l+r)*.5)),abs(center-(luma(t+b)*.5)));
   if(max(edge,contrast)<.042)return c;
   vec2 tangent=vec2(grad.y,-grad.x)/(edge+.001)*pixel*.68;
   vec3 near=.5*(texture2D(image,st+tangent).rgb+texture2D(image,st-tangent).rgb);
   vec3 crossAvg=(l+r+t+b)*.25;
   return mix(c,mix(near,crossAvg,.145),.68*smoothstep(.02,.19,edge+contrast));
 }
 vec3 expose(vec3 c) {
   c=max(c,vec3(.0));
   float peak=max(c.r,max(c.g,c.b));
   if(peak>.74) {
     float compressed=1.-.26*.26/(peak-.48);
     c*=compressed/peak;
     c=mix(c,vec3(compressed),1.-1./(1.+.15*(peak-compressed)));
   }
   return c;
 }
 // Integrate the rolling shutter along the actual projected wheel arc.
 // Reconstructing the hub in car space also works for a tracking camera.
 vec3 rolling(vec3 c,vec3 world){
   vec2 relative=world.xz-vec2(carX,0.);
   float z=dot(relative,heading.yx);
   float x=dot(relative,vec2(heading.x,-heading.y));
   if(abs(x)<.62)return c;
   vec2 axle=z<0.?hubs.xy:hubs.zw;
   vec2 d=vec2(world.y-axle.x,z+axle.y);
   float r=length(d)/axle.x;
   if(r>1.01||r<.086)return c;
   float turn=min(shutter*.86/axle.x,.79);
   float jitter=fract(51.237*fract(dot(gl_FragCoord.xy,vec2(.07213,.0299))))-.5;
   vec3 sum=vec3(0.);
   for(int j=0;j<18;j++){
      float a=(float(j)-8.5+jitter*.58)/18.*turn;
      vec2 arc=mat2(cos(a),sin(a),-sin(a),cos(a))*d-d;
      vec3 pos=world+vec3(heading.y*arc.y,arc.x,heading.x*arc.y);
      vec4 clip=projectScene*vec4(pos,1.);
      vec2 q=clip.xy/clip.w*.5+.5;
      sum+=texture2D(image,q).rgb;
   }
   float rolling=(1.-smoothstep(.944,1.004,r))*smoothstep(.035,.165,turn);
   return mix(c,sum/18.,.92*rolling);
 }
 void main(){
   float z=texture2D(depth,st).x;
   vec4 p=unproject*vec4(st*2.-1.,z*2.-1.,1.);
   vec3 world=p.xyz/p.w;
   bool fixedToCar=cockpit?world.z> -1.77:
     (abs(world.x-carX)<1.49&&abs(world.z)<2.49&&world.y>.011);
   vec3 c=texture2D(image,st).rgb;
   // Differential of the perspective divide. This stays finite for side
   // tracking shots and automatically reverses for a front-mounted camera.
   vec2 velocity=(slide.xy+(st-.5)*slide.z)*shutter*p.w;
   velocity.x+=steer*p.w;
   // Fade the shutter over the tyre contact patch to keep the road
   // from picking up spurious bumper highlights around the silhouette.
   if(!cockpit) velocity*=smoothstep(1.08,1.84,max(abs(world.x-carX),abs(world.z)*.41));
   float streak=length(velocity/pixel);
   if(fixedToCar||streak<.82||z>=.999999) {
     c=filtered(c);
     if(fixedToCar&&!cockpit&&shutter>.018&&world.y<.778)c=rolling(c,world);
   } else {
     vec2 path=velocity*min(1.,28./streak);
     float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5;
     vec3 sum=c;
     for(int j=0;j<8;j++){
       float t=(float(j)-3.5+jitter*.64)/8.;
       vec2 uv=clamp(st+path*t,vec2(.001),vec2(.999));
       sum+=texture2D(image,uv).rgb;
     }
     c=mix(c,sum/9.,smoothstep(.75,2.25,streak));
   }
   vec3 a=texture2D(halo,st).rgb;
   vec3 b=texture2D(wide,st).rgb;
   c+=a*.11+b*.146+flare();
   float vignette=dot(st-.5,st-.5);
   c*=1.043-.37*vignette;
   c=expose(c);
   c=pow(c,vec3(.48));
   c=mix(vec3(luma(c)),c,1.081);
   c=(c-.28)*1.045+.28;
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
   c+=(grain-.5)*.0071;
   c+=vec3(.0,.001,.023)*(1.-luma(c));
   gl_FragColor=vec4(c,1.);
 }`;

export function lens(renderer) {
  const hdr =
    renderer.extensions.has("EXT_color_buffer_float") ||
    renderer.extensions.has("EXT_color_buffer_half_float");
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const target = new T.WebGLRenderTarget(1, 1, {
    type,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const layers = Array.from(
    { length: 4 },
    () => new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false }),
  );
  const pixel = new T.Vector2(),
    slide = new T.Vector3(),
    delta = new T.Vector2();
  const unproject = new T.Matrix4();
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const stage = new T.Scene();
  const pass = (shader, params) =>
    new T.ShaderMaterial({
      uniforms: Object.fromEntries(
        Object.entries(params).map(([k, value]) => [k, { value }]),
      ),
      vertexShader,
      fragmentShader: shader,
      depthTest: false,
      depthWrite: false,
    });
  const bright = pass(highlights, { image: target.texture, pixel });
  const filter = pass(blur, { image: null, delta });
  const result = pass(develop, {
    image: target.texture,
    depth: target.depthTexture,
    halo: layers[1].texture,
    wide: layers[3].texture,
    unproject,
    projectScene: new T.Matrix4(),
    hubs: new T.Vector4(),
    heading: new T.Vector2(),
    pixel,
    slide,
    solar: new T.Vector3(),
    aspect: 1,
    shutter: 0,
    steer: 0,
    carX: 0,
    cockpit: false,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), bright);
  stage.add(quad);
  const size = new T.Vector2();
  function draw(material, layer) {
    quad.material = material;
    renderer.setRenderTarget(layer);
    renderer.render(stage, cam);
  }
  function soften(source, out, dx, dy) {
    filter.uniforms.image.value = source.texture;
    delta.set(dx * pixel.x, dy * pixel.y);
    draw(filter, out);
  }
  function render(world, camera, state, cockpit, reduced, quality = false) {
    renderer.getDrawingBufferSize(size);
    const { x: w, y: h } = size;
    const samples = quality ? Math.min(4, renderer.capabilities.maxSamples) : 0;
    if (target.samples !== samples) {
      target.dispose();
      target.samples = samples;
    }
    if (target.width !== w || target.height !== h) {
      target.setSize(w, h);
      for (const [i, layer] of layers.entries()) {
        const scale = i < 2 ? 4 : 8;
        layer.setSize(
          Math.max(1, Math.ceil(w / scale)),
          Math.max(1, Math.ceil(h / scale)),
        );
      }
      pixel.set(1 / w, 1 / h);
    }
    renderer.setRenderTarget(target);
    renderer.render(world, camera);
    draw(bright, layers[1]);
    const radius = Math.max(3, h * 0.0054);
    soften(layers[1], layers[0], radius, 0);
    soften(layers[0], layers[1], 0, radius);
    soften(layers[1], layers[2], radius * 3.8, 0);
    soften(layers[2], layers[3], 0, radius * 3.8);
    unproject.multiplyMatrices(
      camera.matrixWorld,
      camera.projectionMatrixInverse,
    );
    const v = camera.matrixWorldInverse.elements;
    const projection = camera.projectionMatrix.elements;
    slide.set(v[8] * projection[0] * 0.5, v[9] * projection[5] * 0.5, v[10]);
    const u = result.uniforms;
    u.shutter.value = reduced ? 0 : Math.max(0, state.speed - 18) * 0.00342;
    u.steer.value = reduced ? 0 : state.vx * 0.006;
    u.aspect.value = camera.aspect;
    const sun = u.solar.value;
    sun.z = 0;
    if (state.sun !== undefined) {
      sun
        .set(Math.sin(state.sun), 0.065, -Math.cos(state.sun))
        .transformDirection(camera.matrixWorldInverse);
      if (sun.z < -0.001) {
        sun.applyMatrix4(camera.projectionMatrix);
        const amount =
          1 -
          T.MathUtils.smoothstep(
            Math.max(Math.abs(sun.x), Math.abs(sun.y)),
            0.88,
            1.08,
          );
        sun.set(sun.x * 0.5 + 0.5, sun.y * 0.5 + 0.5, amount);
      } else sun.z = 0;
    }
    u.carX.value = state.x;
    u.projectScene.value.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    const [front, rear] = vehicleList[state.car].axles;
    u.hubs.value.set(...front, ...rear);
    u.heading.value.set(Math.cos(state.yaw), Math.sin(state.yaw));
    u.cockpit.value = cockpit;
    draw(result, null);
  }
  return {
    render,
    release() {
      target.dispose();
      layers.forEach((layer) => layer.dispose());
    },
  };
}
