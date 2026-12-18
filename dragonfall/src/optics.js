import * as T from "three";

// The sun is part of the valley panorama. Use the same spherical projection
// as weather.js so shafts follow the sky in orbit and in exported photos.
const vertexShader = `
varying vec2 st;
void main(){
  st=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`;

// Integrate only light that passed the silhouettes. Both shaft visibility
// and the bright pass run at one quarter of the screen dimensions.
const atmosphere = `
varying vec2 st;
uniform sampler2D frame, rangeMap;
uniform vec2 px, sun;
uniform float sunlight;
void main(){
  vec3 bloom=vec3(0.);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec3 c=texture2D(frame,st+vec2(float(i),float(j))*px*2.).rgb;
    bloom+=min(c,vec3(3.))*smoothstep(.55,1.34,max(c.r,max(c.g,c.b)));
  }
  float energy=0.;
  if(sunlight>0.){
    vec2 ray=sun-st;
    float start=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    for(int i=0;i<24;i++){
      float f=(float(i)+start)/24.;
      vec2 p=st+ray*(.72*f);
      float sky=smoothstep(.99935,.99997,texture2D(rangeMap,p).r);
      vec3 c=texture2D(frame,p).rgb;
      energy+=sky*(.13+.87*smoothstep(.29,.9,c.r))*(1.-.54*f);
    }
    ray.x*=px.y/px.x;
    energy*=sunlight*exp(-3.8*length(ray))/17.5;
  }
  gl_FragColor=vec4(bloom/9.,energy);
}`;

const finish = `
varying vec2 st;
uniform sampler2D frame, haze, rangeMap;
uniform vec2 px;
uniform float nearClip, current, wet, clock;
float distanceAt(vec2 uv){
  return nearClip/max(.00005,1.-texture2D(rangeMap,uv).r);
}
// Opposite depth samples cancel the gradient of a flat surface. Reject
// discontinuities larger than the local radius to keep the sky edge clean.
float valley(vec2 u,float z){
  vec2 d=vec2(distanceAt(st+u),distanceAt(st-u))/z-1.;
  vec2 w=1.-smoothstep(vec2(.075),vec2(.27),abs(d));
  return clamp(dot(w,clamp(-d*42.,-1.,1.))-.08,0.,1.5);
}
void main(){
  vec2 sampleUV=st;
  vec2 radial=st-.5;
  float bead=0.;
  // Refraction is strongest around the edge of each travelling droplet.
  if(wet>.02){
    vec2 grid=vec2(14.*px.y/px.x,14.);
    vec2 cell=st*grid;
    cell.y+=clock*.57;
    vec2 tile=floor(cell);
    float seed=fract(sin(dot(tile,vec2(52.7,17.3)))*712.42);
    vec2 q=fract(cell)-.5+.24*sin(vec2(seed*75.,seed*41.));
    q.y*=.73;
    float r=length(q);
    float area=(.038+.069*seed)*wet;
    float mask=smoothstep(.52,.81,seed)*smoothstep(.18,.53,length(radial));
    float drop=mask*(1.-smoothstep(.76*area,area,r));
    bead=drop*(smoothstep(.32*area,.73*area,r)*.51+.23)*clamp(q.y*16.+.3,0.,1.);
    sampleUV-=drop*q*.18;
  }
  vec3 c=texture2D(frame,sampleUV).rgb+vec3(.48,.57,.69)*bead;
  // Keep the centered subject sharp. Give nearby scenery the most travel.
  float rush=current*smoothstep(.21,.61,length(radial));
  if(rush>.003){
    vec2 stepUV=radial*rush*(.002+.012*(1.-smoothstep(18.,135.,distanceAt(st))));
    vec3 trail=vec3(0.);
    for(int j=1;j<6;j++)trail+=texture2D(frame,sampleUV-stepUV*float(j)).rgb;
    c=mix(c,.2*trail,rush*.74);
  }
  float z=distanceAt(st);
  if(z<230.){
    vec2 r=px*clamp(.0048/px.y,2.,8.);
    float occ=valley(vec2(r.x,0.),z)+valley(vec2(0.,r.y),z)
             +valley(r*vec2(.42,.42),z)+valley(r*vec2(.42,-.42),z);
    c*=1.-.052*occ*(1.-smoothstep(34.,99.,z));
  }
  vec4 diffusion=texture2D(haze,st)*.24;
  for(int i=0;i<8;i++){
    float theta=float(i)*2.4;
    vec2 dir=vec2(cos(theta),sin(theta))*px;
    diffusion+=texture2D(haze,st+dir*(4.+float(i)*.91))*.068;
    diffusion+=texture2D(haze,st+dir*(12.+float(i)*2.75))*.027;
  }
  c+=diffusion.rgb*.16;
  c+=vec3(1.,.55,.26)*diffusion.a*(.084+.42*smoothstep(14.,115.,z));


  // Gentle highlight shoulder and cool fill, preserving the reds in the wings.
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(l),c,.96);
  c*=mix(vec3(.87,.97,1.06),vec3(1.08,1.01,.93),smoothstep(.012,.39,l));
  vec2 q=(st-.5)*2.;
  c*=1.-.094*dot(q,q);
  c=max(vec3(0.),c);
  vec3 high=max(vec3(0.),c-.54);
  c=min(c,vec3(.54))+.46*high/(.46+high);
  c=pow(c,vec3(1.058))*1.105+vec3(.002,.003,.004);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

export function optics(renderer, scene, sun) {
  // On devices without renderable half floats keep the regular MSAA path.
  if (!renderer.extensions.has("EXT_color_buffer_float"))
    return (camera) => renderer.render(scene, camera);
  const gl = renderer.getContext();
  const samples = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    gl.RGBA16F,
    gl.SAMPLES,
  );
  const frame = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: samples.includes(2)
      ? 2
      : samples.includes(4) && !matchMedia("(pointer: coarse)").matches
        ? 4
        : 0,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const haze = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    type: T.HalfFloatType,
  });
  const size = new T.Vector2(),
    ray = new T.Vector3(0.219, 0.163, -0.976).normalize();
  const uniforms = {
    frame: { value: frame.texture },
    rangeMap: { value: frame.depthTexture },
    haze: { value: haze.texture },
    px: { value: new T.Vector2() },
    sun: { value: new T.Vector2() },
    sunlight: { value: 0 },
    nearClip: { value: 0 },
    current: { value: 0 },
    clock: { value: 0 },
    wet: { value: 0 },
  };
  const quad = new T.PlaneGeometry(2, 2);
  function pass(fragmentShader) {
    const mesh = new T.Mesh(
      quad,
      new T.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        vertexShader,
        fragmentShader,
        uniforms,
      }),
    );
    mesh.frustumCulled = false;
    return mesh;
  }
  const scatter = pass(atmosphere),
    grade = pass(finish);
  const projected = new T.Vector3();
  return (camera) => {
    renderer.getDrawingBufferSize(size);
    frame.setSize(size.x, size.y);
    haze.setSize(Math.ceil(size.x / 4), Math.ceil(size.y / 4));
    uniforms.nearClip.value = camera.near;
    for (const name of ["current", "wet", "clock"])
      uniforms[name].value = camera.userData[name] ?? 0;
    uniforms.px.value.set(1 / size.x, 1 / size.y);
    renderer.setRenderTarget(frame);
    renderer.render(scene, camera);
    projected.copy(ray).add(camera.position).project(camera);
    uniforms.sun.value.set(0.5 + projected.x * 0.5, 0.5 + projected.y * 0.5);
    const edge = Math.max(Math.abs(projected.x), Math.abs(projected.y));
    uniforms.sunlight.value =
      projected.z < 1
        ? (1 - T.MathUtils.smoothstep(edge, 0.9, 1.42)) *
          T.MathUtils.smoothstep(sun.color.r - sun.color.b, 0, 0.32)
        : 0;
    renderer.setRenderTarget(haze);
    renderer.render(scatter, camera);
    renderer.setRenderTarget(null);
    renderer.render(grade, camera);
  };
}
