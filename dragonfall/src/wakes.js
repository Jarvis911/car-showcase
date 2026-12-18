import * as T from "three";
import { V, mesh, surface } from "./forge";
import { moisture, storm } from "./route";
import { smoke } from "./breath";

// Sample the actual outermost finger bones. Keep old samples in world space
// as the rider turns. Use elapsed time rather than frame count for the fade.
export function downwash(world, charge) {
  const clock = { value: 0 },
    humidity = { value: 0 };
  const ribbon = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { clock, humidity, charge, mist: { value: smoke() } },
    vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform float clock,humidity,charge;
      uniform sampler2D mist;
      void main(){
        float seed=texture2D(mist,vec2(st.x*.71+clock*.31,.12*st.y+clock*.17)).r;
        float f=2.*st.y-1.+(seed-.5)*st.x;
        float filaments=exp(-46.*f*f)+.57*exp(-4.*f*f);
        float fade=smoothstep(0.,.09,st.x)*(1.-smoothstep(.16,1.,st.x));
        float spark=charge*(.52+.48*sin(42.*st.x+seed*8.-clock*19.));
        float glow=charge*exp(-8.*f*f)*(.17+.39*spark);
        vec3 tint=mix(vec3(.78,.86,.96),vec3(.17,.59,1.),charge);
        gl_FragColor=vec4(tint,fade*(filaments*humidity*seed+glow));
        #include <colorspace_fragment>
      }`,
  });
  ribbon.forceSinglePass = true;
  const wakes = [-1, 1].map((side) => {
    const sheet = mesh(
      world,
      surface(24, 1, () => [0, 0, 0]),
      ribbon,
    );
    sheet.frustumCulled = false;
    const points = Array.from({ length: 40 }, () => ({ p: V(), time: -10 }));
    return { sheet, side, points };
  });
  const center = V(),
    edge = V(),
    axis = V(),
    sight = V();
  function reset() {
    for (const { sheet, points } of wakes) {
      sheet.visible = false;
      for (const q of points) q.time = -10;
    }
  }
  reset();
  return {
    reset,
    frame(t, drake, camera, d, x, y, bank, load, tuck = 0) {
      if (!drake.tips) return;
      const wet = moisture(d, y);
      humidity.value =
        0.033 +
        0.88 * tuck +
        0.48 * wet +
        0.174 * storm(d) +
        0.089 * Math.abs(bank) +
        0.052 * load;
      clock.value = t;
      for (let j = 0; j < 2; j++) {
        const { sheet, side, points } = wakes[j];
        const pos = sheet.geometry.attributes.position;
        if (t - points[0].time >= 0.012 || t - points[1].time >= 0.023)
          points.unshift(points.pop());
        drake.tips[j].getWorldPosition(points[0].p);
        points[0].time = t;
        sheet.visible = true;
        let k = 0;
        for (let i = 0; i <= 24; i++) {
          const u = i / 24,
            stamp = t - u * 0.427;
          while (k < points.length - 2 && points[k + 1].time > stamp) k++;
          const a = points[k],
            b = points[k + 1];
          const valid = b.time > 0;
          center.lerpVectors(
            a.p,
            b.p,
            valid ? (a.time - stamp) / Math.max(0.00001, a.time - b.time) : 0,
          );
          center.x += side * u * 0.32 * Math.sin(u * 6 + t * 4);
          center.y -= u * (0.38 + load * 0.41);
          axis.subVectors(b.p, a.p);
          sight.subVectors(camera.position, center);
          edge
            .crossVectors(axis, sight)
            .normalize()
            .multiplyScalar(valid ? 0.066 + 0.91 * u : 0);
          pos.setXYZ(
            i * 2,
            center.x - edge.x,
            center.y - edge.y,
            center.z - edge.z,
          );
          pos.setXYZ(
            i * 2 + 1,
            center.x + edge.x,
            center.y + edge.y,
            center.z + edge.z,
          );
        }
        pos.needsUpdate = true;
      }
    },
  };
}
