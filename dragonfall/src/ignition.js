import { bodywork, shockFront } from "./breakout";
import { embers } from "./embers";
import * as T from "three";
import { V, clamp } from "./forge";
import { ease, ignition } from "./route";

// The same moving front dissolves the Porsche and releases the fragments.
// Measure the cut in chassis coordinates so the boundary rolls with the car.
export function ignitionFX(world, vehicle, reduced) {
  const cut = { value: -1 },
    tint = { value: new T.Color() };
  const plume = embers(world, tint, reduced);
  const heat = { value: 0 },
    tear = { value: -35 };
  const parts = bodywork(vehicle),
    front = shockFront(world, tint);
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
      Object.assign(shader.uniforms, { cut, tint, heat, tear });
      shader.vertexShader =
        "attribute vec4 chassisPoint;varying vec3 shellP; varying float metalPart; \n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
        #include <project_vertex>
        shellP=chassisPoint.xyz;metalPart=chassisPoint.w;
      `,
        );
      shader.fragmentShader =
        "varying vec3 shellP; varying float metalPart; uniform float cut,heat,tear; uniform vec3 tint;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        if(heat>0.){
          vec3 q=shellP*vec3(6.,7.,4.);
          vec3 f=sin(q+.79*sin(q.yzx*1.89)+.22*sin(q.zxy*3.2)+.07*sin(q*10.));
          float seam=abs(dot(f,vec3(.54,.39,.27))+.18);
          float wave=heat*1.35-.19*shellP.z-.18*sin(q.x+q.z);
          float fracture=exp(-35.*seam)*smoothstep(.25,1.,wave);
          float strength=heat*(1.-.69*smoothstep(2.,18.,tear));
          outgoingLight+=strength*tint*(.019+.41*exp(-6.*seam)+4.3*fracture);
          outgoingLight+=vec3(1.,.86,.55)*fracture*strength;
        }
        if(cut>0.){
          vec3 p=shellP;
          float ripple=sin(11.*p.x+sin(p.y*12.)+p.z*15.)*.073+sin(29.*p.y+p.x*19.)*.038;
          float progress=metalPart>0.?smoothstep(9.,37.,tear+(1.-metalPart)*17.):cut;
          float dist=.46+.153*p.z+ripple-progress;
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
    parts.reset();
    front(-50, drake.root);
    tear.value = -35;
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
    tear.value = distance;
    parts.update(distance, drake);
    if (!reduced) front(distance, drake.root);
    cut.value = ease(-3, 14, distance);
    heat.value = ease(-41, -8, distance) * (reduced ? 0.57 : 1);
    plume(distance, vehicle, drake);
    drake.ignition.value = distance >= 0 && distance < 48 ? distance / 48 : 1;
    tiles.visible = distance > -7 && distance < 46 && links.length > 0;
    if (!tiles.visible) return;
    vehicle.updateWorldMatrix(true, false);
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
