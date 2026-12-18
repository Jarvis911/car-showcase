import { embers } from "./embers";
import * as T from "three";
import { V, clamp } from "./forge";
import { ease, ignition } from "./route";

// The same moving front dissolves the Porsche and releases the fragments.
// Measure the cut in chassis coordinates so the boundary rolls with the car.
export function ignitionFX(world, vehicle, reduced) {
  const cut = { value: -1 },
    tint = { value: new T.Color() },
    chassis = { value: new T.Matrix4() };
  const plume = embers(world, tint, reduced);
  const heat = { value: 0 };
  const paint = new Set(),
    sources = [];
  vehicle.updateMatrixWorld(true);
  vehicle.traverse((o) => {
    if (!o.isMesh) return;
    paint.add(o.material);
    if (o.geometry.attributes.position.count > 140) sources.push(o);
  });
  for (const m of paint) {
    const prepare = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + "-ignition";
    m.onBeforeCompile = (shader, renderer) => {
      prepare.call(m, shader, renderer);
      Object.assign(shader.uniforms, { cut, tint, chassis, heat });
      shader.vertexShader =
        "varying vec3 shellP; uniform mat4 chassis;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
        #include <project_vertex>
        shellP=(chassis*modelMatrix*vec4(transformed,1.)).xyz;
      `,
        );
      shader.fragmentShader =
        "varying vec3 shellP; uniform float cut,heat; uniform vec3 tint;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        if(heat>0.){
          vec3 q=shellP*vec3(7.,8.,5.);
          vec3 f=sin(q+sin(q.yzx*1.89)+.44*sin(q.zxy*3.2));
          float seam=abs(dot(f,vec3(.54,.39,.27))+.28);
          float wave=heat-.32*shellP.z-.24*sin(q.x+q.z);
          float fracture=exp(-28.*seam)*smoothstep(.32,1.,wave);
          outgoingLight+=heat*tint*(.19*wave*wave+.82*exp(-5.*seam)*heat+3.4*fracture);
          outgoingLight+=vec3(.97,.82,.54)*fracture*heat;
        }
        if(cut>0.){
          vec3 p=shellP;
          float ripple=sin(11.*p.x+sin(p.y*12.)+p.z*15.)*.073+sin(29.*p.y+p.x*19.)*.038;
          float dist=.5+.164*p.z+ripple-cut;
          if(dist<0.) discard;
          outgoingLight+=tint*(.47*exp(-abs(dist)*7.)+2.85*exp(-abs(dist)*43.));
          outgoingLight+=vec3(1.,.67,.38)*(1.-smoothstep(.0,.015,dist));
        }
        #include <opaque_fragment>
      `,
        );
    };
  }
  const count = 880;
  const tiles = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ toneMapped: false }),
    count,
  );
  tiles.frustumCulled = false;
  tiles.visible = false;
  world.add(tiles);
  let seed = 7612,
    links = [];
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pieces = Array.from({ length: count }, (_, i) => {
    const o = sources[Math.floor(rand() * sources.length)];
    const point = V()
      .fromBufferAttribute(
        o.geometry.attributes.position,
        Math.floor(rand() * o.geometry.attributes.position.count),
      )
      .applyMatrix4(o.matrixWorld);
    return {
      point,
      start: clamp(0.5 + 0.164 * point.z + 0.11 * (rand() - 0.5), 0.01, 0.99),
      angle: rand() * Math.PI * 2,
      reach: 0.62 + rand() * 2.2,
      size: 0.019 + rand() ** 3 * 0.096,
    };
  });
  function reset(drake) {
    seed = 3953;
    tint.value.set(drake.glow);
    cut.value = -1;
    heat.value = 0;
    tiles.visible = false;
    // Pair chassis samples with individual skin vertices. Spread the targets
    // over the whole wingspan, including the outer primaries.
    const targets = [];
    drake.root.traverse((o) => {
      if (o.isSkinnedMesh && o.geometry.attributes.position.count > 500)
        targets.push(o);
    });
    links = targets.length
      ? pieces.map((p, i) => {
          const m = targets[i % targets.length];
          return [m, Math.floor(rand() * m.geometry.attributes.position.count)];
        })
      : [];
  }
  const tile = new T.Object3D(),
    target = V(),
    light = new T.Color(),
    hot = new T.Color(0xfff8d8);
  function update(d, drake) {
    const distance = d - ignition;
    cut.value = ease(-7, 9, distance);
    heat.value = ease(-27, -2, distance);
    plume(distance, vehicle, drake);
    drake.ignition.value = distance >= 0 && distance < 48 ? distance / 48 : 1;
    tiles.visible = distance > -7 && distance < 46 && links.length > 0;
    if (!tiles.visible && distance <= -27) return;
    if (distance >= 46) return;
    vehicle.updateWorldMatrix(true, false);
    chassis.value.copy(vehicle.matrixWorld).invert();
    if (!tiles.visible) return;
    drake.root.updateMatrixWorld(true);
    for (let i = 0; i < count; i++) {
      const p = pieces[i],
        [m, j] = links[i];
      const fly = ease(p.start * 14 - 6, 29 + p.start * 17, distance);
      const spread = Math.sin(fly * Math.PI);
      if (spread < 0.001) {
        tile.scale.setScalar(0);
      } else {
        m.getVertexPosition(j, target).applyMatrix4(m.matrixWorld);
        tile.position
          .copy(p.point)
          .applyMatrix4(vehicle.matrixWorld)
          .lerp(target, fly);
        const a = p.angle + fly * 3.7;
        tile.position.x += Math.sin(a) * spread * p.reach;
        tile.position.y += Math.cos(a) * spread * p.reach;
        tile.position.z += spread * (p.reach - 0.55) * 1.4;
        const size = p.size * Math.sqrt(spread);
        tile.scale.set(size * 0.51, size * 0.19, size * 1.24);
        tile.rotation.set(a + 4 * fly, p.angle - 3 * fly, fly * 5);
        light
          .copy(tint.value)
          .lerp(hot, 0.65 * (1 - fly) ** 3)
          .multiplyScalar(0.22 + 0.78 * (0.5 + 0.5 * Math.sin(a * 6)));
        tiles.setColorAt(i, light);
      }
      tile.updateMatrix();
      tiles.setMatrixAt(i, tile.matrix);
    }
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
  }
  return { update, reset };
}
