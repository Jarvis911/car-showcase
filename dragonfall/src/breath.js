import * as T from "three";
import { group } from "./forge";

// Billboards aligned to the camera keep their volume even when viewed straight
// down the jet. Advect a tileable density field with each puff as it cools.
let noise;
export function smoke() {
  if (noise) return noise;
  const n = 256,
    data = new Uint8Array(n * n);
  let seed = 717;
  const taps = Float32Array.from(
    { length: 65536 },
    () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  );
  for (let i = 0; i < data.length; i++) {
    let h = 0;
    for (let k = 4; k <= 128; k *= 2) {
      const x = ((i % n) * k) / n,
        y = ((i >> 8) * k) / n;
      const sample = (a, b) => taps[(a % k) + 256 * (b % k)];
      const a = x | 0,
        b = y | 0;
      const f = x - a,
        g = y - b,
        u = f * f * (3 - 2 * f),
        v = g * g * (3 - 2 * g);
      h +=
        ((sample(a, b) * (1 - u) + sample(a + 1, b) * u) * (1 - v) +
          (sample(a, b + 1) * (1 - u) + sample(a + 1, b + 1) * u) * v) *
        Math.pow(4 / k, 0.77);
    }
    data[i] = Math.min(255, h * 113);
  }
  noise = new T.DataTexture(data, n, n, T.RedFormat);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = T.LinearMipmapLinearFilter;
  noise.magFilter = T.LinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  return noise;
}
function vapor(type, clock, steam) {
  return new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    blending: steam ? T.NormalBlending : T.AdditiveBlending,
    uniforms: {
      density: { value: smoke() },
      clock,
      shade: { value: new T.Color([0xff4204, 0x48d5ff, 0xffad2a][type]) },
    },
    vertexShader: `
      varying vec2 st;
      varying float age,seed;
      void main(){
        st=uv-.5;
        vec4 center=modelViewMatrix*instanceMatrix[3];
        seed=float(gl_InstanceID)*.618;
        age=instanceMatrix[2][2];
        float zoom=length(modelViewMatrix[0].xyz);
        center.xy+=mat2(instanceMatrix)*position.xy*zoom;
        gl_Position=projectionMatrix*center;
      }
    `,
    fragmentShader: `
      uniform float clock;
      uniform sampler2D density;
      uniform vec3 shade;
      varying vec2 st;
      varying float age,seed;
      void main(){
        vec2 uv=st*.66+vec2(seed,seed*.83+clock*.157);
        float low=texture2D(density,uv).r;
        float n=texture2D(density,uv*2.96+low*.3+clock*.09).r;
        float billow=1.-length(st)*2.4+(low-.53)*1.24+(n-.51)*.71;
        float fog=smoothstep(.02,.85,billow)*(1.-smoothstep(.3,.5,length(st)));
        float hot=smoothstep(.29,1.57,billow)*(1.-.8*age);
        vec3 col=mix(shade,vec3(1.,.97,.86),hot*hot);
        ${steam ? "gl_FragColor=vec4(mix(vec3(.59,.64,.72),shade,.22),fog*.19*(1.-age));" : "gl_FragColor=vec4(col, fog*(.41+.24*hot)*(1.-age*age));"}
        #include <colorspace_fragment>
      }
    `,
  });
}

// A turbulent jet, with a second, cooler population of ballistic fragments.
// Draw the entire plume in two instanced batches instead of one call per sprite.
export function breathFX(d, map) {
  const g = group(d.head, 0, -0.464, -0.79);
  const light = new T.PointLight(d.glow, 8, 4),
    throat = new T.PointLight(d.glow, 0.25, 1.74);
  g.add(light);
  d.head.add(throat);
  throat.position.set(0, -0.226, -0.68);
  const ice = d.type === 1,
    storm = d.type === 2;
  const clock = { value: 0 },
    n = 76;
  const cloud = new T.InstancedMesh(
    new T.PlaneGeometry(),
    vapor(d.type, clock, false),
    n,
  );
  const nares = new T.InstancedMesh(
    new T.PlaneGeometry(),
    vapor(d.type, clock, true),
    24,
  );
  nares.frustumCulled = false;
  d.head.add(nares);
  const particles = new T.InstancedMesh(
    ice ? new T.OctahedronGeometry() : new T.SphereGeometry(1, 5, 3),
    new T.MeshBasicMaterial({
      color: ice ? 0xd8ffff : 0xffb432,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    84,
  );
  particles.frustumCulled = cloud.frustumCulled = false;
  g.add(cloud, particles);
  const o = new T.Object3D();
  let bolts;
  if (storm) {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(3 * 2 * 96 * 4), 3),
    );
    bolts = new T.LineSegments(
      geo,
      new T.LineBasicMaterial({
        color: 0xffedba,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    bolts.frustumCulled = false;
    g.add(bolts);
  }
  g.traverse((o) => {
    if (o.isMesh || o.isLine) o.layers.enable(1);
  });
  return (t, power, flight, angle = 0) => {
    g.rotation.x = -angle;
    clock.value = t;
    const puff = Math.max(0, -Math.cos(t * 1.51 + 0.19 * Math.sin(t * 0.74)));
    nares.visible = !flight && (puff > 0.01 || power > 0.05);
    if (nares.visible) {
      for (let i = 0; i < nares.count; i++) {
        const side = i % 2 ? 1 : -1,
          u = (t * 1.45 + Math.floor(i / 2) / 12) % 1;
        const w = (0.047 + 0.42 * u) * (puff + 0.48 * power) * (1 - u * u);
        o.position.set(
          side * (0.29 + 0.194 * u),
          0.218 + 0.187 * u + 0.16 * u * u,
          -1.599 - u * 0.55,
        );
        o.rotation.set(0, 0, i * 2.4 + t * 0.45);
        o.scale.set(w, w * 1.35, u);
        o.updateMatrix();
        nares.setMatrixAt(i, o.matrix);
      }
      nares.instanceMatrix.needsUpdate = true;
    }
    throat.intensity = 0.056 + 0.023 * Math.sin(t * 4.7) + 0.76 * power;
    g.visible = power > 0.03;
    if (!g.visible) return;
    const L = (flight ? 42 : 8) * power,
      R = (flight ? 2.76 : 1) * power;
    const lift = flight ? 0.21 : 0.056;
    light.intensity = power * (5.6 + Math.sin(t * 22) * 1.26);
    for (let i = 0; i < n; i++) {
      const u = (i / n + t * (1.34 + 0.21 * (i % 4))) % 1;
      const z = L * u,
        a = i * 14.51 + t * (i % 2 ? 1 : -1) + u * 7;
      const r = (i % 3 ? 0.54 : 1.08) * (u + 0.092) * R;
      o.position.set(r * Math.sin(a), r * Math.cos(a) + z * lift, -z);
      o.rotation.set(0, 0, a);
      const w = (0.616 + 3.61 * u) * R * (i % 3 ? 1 : 0.79) * (1 - u ** 5);
      o.scale.set(w, w * 1.27, u);
      o.updateMatrix();
      cloud.setMatrixAt(i, o.matrix);
    }
    cloud.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < particles.count; i++) {
      const u = (i / particles.count + t * (0.74 + (i % 4) * 0.132)) % 1,
        a = i * 2.4 + u * 0.75,
        z = u * L;
      const r = R * (0.47 + (1.2 * (i % 7)) / 7) * (u + 0.03);
      o.position.set(
        r * Math.cos(a),
        r * Math.sin(a) + z * lift + (ice ? -0.16 : 0.17) * u * u,
        -z,
      );
      o.rotation.set(a * 0.04, Math.sin(a) * 0.22, t + i);
      const w = R * (ice ? 0.031 : 0.009) * Math.sin(u * Math.PI);
      o.scale.set(w, w, w * (3 + (i % 5)));
      o.updateMatrix();
      particles.setMatrixAt(i, o.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
    if (bolts) {
      const p = bolts.geometry.attributes.position;
      for (let j = 0; j < 4; j++) {
        let x = 0,
          y = 0,
          z = 0;
        for (let i = 0; i < 96; i++) {
          const index = (j * 96 + i) * 2,
            u = (i + 1) / 96,
            k = Math.floor(t * 23) + j * 80;
          const a = k + u * 15,
            r = R * (0.025 + u * (j === 0 ? 0.175 : 0.629));
          p.setXYZ(index, x, y, z);
          x =
            r *
            (Math.sin(a + Math.cos(i * 3.77 + k) * 0.58) +
              0.36 * Math.sin(i * 1.33));
          z = -L * u;
          y = -z * lift + r * (Math.cos(a) + 0.26 * Math.sin(i * 3.16 + k));
          p.setXYZ(index + 1, x, y, z);
        }
      }
      p.needsUpdate = true;
    }
  };
}
