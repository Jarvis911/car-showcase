import * as T from "three";
import { smoke } from "./breath";
import { mesh, surface } from "./forge";
import { east } from "./route";

// Three scales of moving water: a falling sheet, turbulent impact mist,
// and individual droplets dragged back towards the pool by gravity.
export function waterfalls(clock, glow) {
  const sheet = new T.ShaderMaterial({
    uniforms: { clock, field: { value: smoke() } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 st;
      varying vec3 p;
      void main(){
        st=uv;
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 p;
      uniform sampler2D field;
      uniform float clock;
      void main(){
        // In free fall the travel time to a point grows with sqrt(height).
        float t=sqrt(max(st.y,.00001))-.291*clock;
        float x=p.z*.17+sin(5.*t+p.z)*.084+sin(23.*t+p.z*1.7)*.044;
        float a=texture2D(field,vec2(x,t*1.71)).r;
        float b=texture2D(field,vec2(x*2.74+1.2*a,t*4.28)).r;
        float thread=texture2D(field,vec2(9.1*x+.4*b,t*1.53)).r;
        float stream=texture2D(field,vec2(1.21*x+.17*a,t*.41)).r;
        float density=.34*a+.24*b+.21*thread+.21*stream;
        float taper=smoothstep(.0,.27,min(st.x,1.-st.x)+.22*(b-.55));
        float air=smoothstep(.46,.99,st.y);
        float alpha=taper*(1.-smoothstep(.76,.997,st.y+.12*(a-.45)))*
           smoothstep(.33+.065*air,.79,density);
        vec3 color=mix(vec3(.108,.21,.29),vec3(.82,.91,1.),smoothstep(.35,.74,density+.07*air));
        gl_FragColor=vec4(color,alpha*.74);
        #include <colorspace_fragment>
      }`,
  });
  sheet.forceSinglePass = true;
  const foam = new T.ShaderMaterial({
    uniforms: { clock, field: { value: smoke() }, glow: { value: glow } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float clock;
      attribute vec3 drift; attribute vec4 seed;
      varying float alpha;
      varying vec2 st;
      void main(){
        st=uv;
        float t=fract(seed.x+clock*seed.y);
        float h=4.*t*(1.-t);
        float mist=step(.26,seed.z);
        vec3 p=position;
        p.y+=h*seed.w;
        p.x+=t*drift.x;
        p.z+=t*drift.z;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        eye.xy+=(uv-.5)*seed.z*(.6+.91*t);
        alpha=h*(.87-.62*mist);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      uniform sampler2D field,glow;
      varying vec2 st;
      varying float alpha;
      void main(){
        float noise=texture2D(field,st*.79).r;
        gl_FragColor=vec4(.71,.86,.91,alpha*texture2D(glow,st).a*(.18+noise*1.34));
        #include <colorspace_fragment>
      }`,
  });
  return function build(g, d, sign, h) {
    const center = east(d),
      level = -132 + 1.75 * Math.cos(d * 0.0048);
    const pool = center + 3 * Math.sin(0.04 * d) + sign * 9.2;
    let seed = d;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 7; i++) {
      const gap = (i - 3) * 2.21,
        width = 3 + 2.7 * rand();
      mesh(
        g,
        surface(14, 38, (u, v) => {
          const flight = 0.7 * Math.sqrt(v) + 0.3 * v;
          const drift = 0.63 * Math.sin(5.17 * i) + 0.22 * Math.cos(2.8 * i);
          const lip =
            center + sign * (32 + 0.038 * gap * gap + 0.74 * Math.sin(1.1 * i));
          return [
            lip +
              (pool - lip) * flight +
              sign *
                (drift + 0.9 * Math.sin(5 * v + i) + 1.2 * Math.cos(4 * u + i)),
            level + (1 - v) * (h + 1.1) - 1,
            -d +
              gap +
              (u - 0.5) * width * (1 + 0.53 * v) +
              Math.sin(8 * v + i) * 0.64,
          ];
        }),
        sheet,
      );
    }
    const geo = new T.BufferGeometry();
    const pos = [],
      uv = [],
      travel = [],
      seeds = [],
      indices = [];
    for (let i = 0; i < 392; i++) {
      const plume = i < 39;
      const z = -d + (rand() - 0.5) * 16,
        x = pool + sign * rand() * 2;
      const y = level + 0.25 + rand() * (plume ? 4.5 : 0.64);
      const size = plume ? 4 + rand() * 8 : 0.045 + 0.165 * rand();
      const dx = -sign * rand() * (plume ? 6 : 4),
        dz = rand() * 8 - 4;
      const time = rand(),
        duration = (plume ? 0.22 : 0.89) * (0.81 + 0.85 * rand());
      const lift = plume ? 1 + rand() * 6 : rand() ** 2 * 4;
      for (let j = 0; j < 4; j++) {
        pos.push(x, y, z);
        uv.push(j % 2, j >> 1);
        travel.push(dx, 0, dz);
        seeds.push(time, duration, size, lift);
      }
      const k = i * 4;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    geo.setIndex(indices);
    for (const [name, array, n] of [
      ["position", pos, 3],
      ["uv", uv, 2],
      ["drift", travel, 3],
      ["seed", seeds, 4],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(array, n));
    mesh(g, geo, foam);
  };
}
