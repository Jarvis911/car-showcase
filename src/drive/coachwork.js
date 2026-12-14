import * as T from "three";
import { tracks } from "./coast";
import { cityLength } from "./run";

// Clearcoat catches a second, sharper reflection of the passing buildings.
// Compute the reflection ray in world space, then intersect the avenue on
// either side. The effect is tied to metres travelled, never to frame rate.
function cityClearcoat(original, travel, windows) {
  const mat = original.clone();
  mat.customProgramCacheKey = () => "avenue-" + original.uuid;
  mat.onBeforeCompile = (shader) => {
    original.onBeforeCompile(shader);
    shader.uniforms.metres = travel;
    shader.uniforms.facades = windows;
    shader.fragmentShader =
      "uniform float metres;uniform sampler2D facades;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec3 refl=reflect(normalize(-vViewPosition),normal)*mat3(viewMatrix);
      vec3 point=cameraPosition-vViewPosition*mat3(viewMatrix);
      float span=(17.-point.x*sign(refl.x))/max(.08,abs(refl.x));
      vec2 cityHit=vec2(metres-point.z-span*refl.z,point.y+span*refl.y);
      vec3 shop=texture2D(facades,cityHit/vec2(47.,43.),1.25).rgb;
      float sideFactor=smoothstep(.06,.56,abs(refl.x));
      float edgeFactor=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      float led=exp(-abs(cityHit.y-5.)*1.36);
      float lit=smoothstep(.48,.82,cos(cityHit.x*.24));
      vec3 ribbon=mix(vec3(.45,.73,1.),vec3(1.,.61,.28),lit);
      vec3 signal=shop*shop*(.36+.23*lit)+ribbon*led*.52;
      signal*=smoothstep(-.2,2.,cityHit.y)*(1.-smoothstep(14.,31.,cityHit.y));
      float catchLight=sideFactor*(.33+edgeFactor)*(.48+.52*lit);
      outgoingLight*=1.-.23*catchLight;
      outgoingLight+=signal*catchLight;
      #include <opaque_fragment>`,
      );
  };
  return mat;
}

// Keep the light guide registered to the curved, smoked outer lens on
// the model, including when the suspension loads up in a turn.
function tailGuide(lens, cover, braking) {
  const local = { value: lens.matrix };
  const base = cover.onBeforeCompile;
  cover.onBeforeCompile = (shader) => {
    base(shader);
    shader.uniforms.local = local;
    shader.uniforms.braking = braking;
    shader.vertexShader =
      "uniform mat4 local;varying vec3 lamp;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nlamp=(local*vec4(position,1.)).xyz;",
      );
    shader.fragmentShader =
      "uniform float braking;varying vec3 lamp;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float side=abs(lamp.x);
        float arc=.762-.031*pow(side,6.);
        float band=exp(-abs(lamp.y-arc)*206.);
        float rib=sin(side*196.+lamp.y*44.);
        float diode=step(.466,side)*smoothstep(.685,.704,lamp.y)*(1.-smoothstep(.719,.74,lamp.y));
        outgoingLight+=vec3(1.,.003,.014)*(band*(3.72+braking)+diode*(1.03+.77*rib+braking));
        #include <opaque_fragment>`,
      );
  };
}

export function coachwork(model, world, panes) {
  const { materials, meshes } = model;
  const travel = { value: 0 },
    braking = { value: 0 };
  const surfaces = [
    materials[1],
    meshes[143].material,
    meshes[205].material,
    meshes[5].material,
  ];
  const reflections = surfaces.map((m) => cityClearcoat(m, travel, panes));
  tailGuide(meshes[205], reflections[2], braking);
  const modified = Object.values(meshes)
    .filter((o) => surfaces.includes(o.material))
    .map((o) => [o, o.material, reflections[surfaces.indexOf(o.material)]]);
  // Small pools of local light catch the wheel arches and the tips of the wing.
  const lamps = [-1, 1].map((s) => {
    const lamp = new T.PointLight(s === 1 ? 0xffbc81 : 0xa6d2ff, 24, 21, 2);
    world.add(lamp);
    return lamp;
  });
  const patches = [];
  const level = new T.Quaternion(),
    flat = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
  model.root.children.forEach((o) => {
    if (
      o.isMesh &&
      o.material.blending === T.AdditiveBlending &&
      o.position.z < 0
    )
      patches.push([o, o.material.opacity, o.position.clone()]);
  });
  return {
    enter() {
      // Bring the selected studio colour into this run on each entry.
      for (const [i, source] of surfaces.entries()) {
        reflections[i].color.copy(source.color);
        reflections[i].metalness = source.metalness;
      }
      reflections[0].roughness = 0.19;
      reflections[0].clearcoatRoughness = 0.119;
      reflections[1].color.setHex(0x07122b);
      reflections[1].opacity = 0.96;
      reflections[1].roughness = 0.129;
      for (const [o, , mat] of modified) o.material = mat;
    },
    update(state, cockpit, brake) {
      const { distance: d } = state;
      travel.value = d;
      for (const [i, light] of lamps.entries()) {
        const z = ((d + 12 + i * 12) % 24) - 12;
        light.position.set(i === 0 ? -10.4 : 10.4, 5.28, z);
        light.intensity =
          (cockpit ? 28 : 66) * (0.78 + 0.22 * Math.cos(z * 0.26));
      }
      const shade = tracks.reduce(
        (sum, z) => sum + Math.exp(-((((d % cityLength) - z) / 3.1) ** 2)),
        0,
      );
      braking.value = brake ? 6.5 : 0;
      level.copy(model.root.quaternion).invert();
      for (const [o, , anchor] of patches) {
        o.material.opacity = brake ? 0.23 : 0.083;
        o.position.set(anchor.x, 0.004, -2.23).applyQuaternion(level);
        o.quaternion.copy(level).multiply(flat);
      }
      world.environmentIntensity *= 1 - 0.47 * shade;
    },
    leave() {
      for (const [o, mat] of modified) o.material = mat;
      for (const [o, opacity, p] of patches) {
        o.material.opacity = opacity;
        o.position.copy(p);
        o.quaternion.copy(flat);
      }
    },
  };
}
