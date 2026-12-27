import * as T from "three";
import { center, finish } from "./track.js";

// Unroll each canyon wall along the route just once. Each half of this atlas
// records the first rock face looking out from the road, or transparent sky.
// The car can then sample both silhouettes even behind the chase camera.
export function survey(renderer, { cliffs, rock }, sun) {
  const span = finish + 360;
  const size = Math.min(renderer.capabilities.maxTextureSize, 4096);
  const target = new T.WebGLRenderTarget(size, 384, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { rock, sun },
    vertexShader: `
      attribute vec3 tint;
      attribute float lateral;
      varying vec3 p, n, shade;
      void main() {
        p=position;
        n=normal;
        shade=tint;
        float layer=step(0.,lateral);
        vec2 uv=vec2((180.-p.z)/${span},(.5*layer)+.5*clamp((p.y+9.)/112.,.0,1.));
        gl_Position=vec4(uv*2.-1.,abs(lateral)/130.-1.,1.);
      }`,
    fragmentShader: `
      uniform sampler2D rock;
      uniform vec3 sun;
      varying vec3 p, n, shade;
      void main() {
        vec3 slope=normalize(n);
        vec3 sampleRock=texture2D(rock, p.zy*vec2(.066,.104)).rgb;
        float strata=.81+.11*sin(p.y*2.3)+.08*sin(p.y*5.4);
        vec3 color=vec3(.68,.36,.225)*shade*strata*(.5+.88*sampleRock.b);
        color*=vec3(.54,.49,.49)+vec3(1.4,.98,.74)*max(0.,dot(slope,sun));
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const capture = new T.Scene();
  for (const geometry of cliffs) {
    const p = geometry.attributes.position;
    const x = new T.Float32BufferAttribute(p.count, 1);
    for (let i = 0; i < p.count; i++) x.setX(i, p.getX(i) - center(-p.getZ(i)));
    geometry.setAttribute("lateral", x);
    const wall = new T.Mesh(geometry, material);
    wall.frustumCulled = false;
    capture.add(wall);
  }
  const previous = renderer.getRenderTarget(),
    clear = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  renderer.setRenderTarget(target);
  renderer.render(capture, new T.Camera());
  renderer.setRenderTarget(previous);
  renderer.setClearAlpha(clear);
  material.dispose();
  return { wallMap: { value: target.texture }, span: { value: span } };
}

export const canyonLight = `
uniform sampler2D wallMap;
uniform float span;
uniform vec4 road;
vec3 environmentLight(vec3 ray, float blur) {
  float across=ray.x+ray.z*road.y;
  float side=sign(across);
  float distanceToWall=max(6.,road.z*.81-side*road.x);
  float t=min(160.,distanceToWall/max(.04,abs(across)));
  float height=(wp.y+ray.y*t+9.)/112.;
  vec2 uv=vec2((180.-wp.z-ray.z*t)/span,
               .5*(step(0.,across)+clamp(height,.026,.974)));
  vec4 cliff=textureLod(wallMap,uv,blur);
  float hit=(1.-smoothstep(.91,.98,height))*smoothstep(.02,.24,abs(across));
  vec3 color=sky(ray);
  vec3 rock=mix(vec3(.65,.43,.32)*cliff.a,cliff.rgb,.81);
  color=color*(1.-cliff.a*hit)+rock*hit;
  // Sand, or the cooler riverbed, fills the lower hemisphere.
  vec3 ground=mix(vec3(.58,.37,.23),vec3(.28,.34,.39),road.w);
  ground*=.72+.28*smoothstep(-.56,0.,ray.y);
  return mix(ground,color,smoothstep(-.16,.026,ray.y));
}`;
