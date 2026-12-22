import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { paintReflections, locationReflect } from "./reflections";
import { shadow } from "../studio";
import { signFont, vehicleList } from "./palettes";

const geometry = {
  centenario: { coat: 18, glass: 31, lamps: [38], head: [39] },
  laferrari: { coat: 0, glass: 3, lamps: [], head: [] },
  supra: { coat: 7, glass: 42, lamps: [32, 58, 27, 33], head: [30, 57] },
};
const inventory = new Map();
// Park the car at the origin with its nose on +Z. Rims, sidewalls and
// discs turn on the measured axle centers. Calipers stay with the body.
export function loadVehicle(id) {
  if (!inventory.has(id))
    inventory.set(
      id,
      build(id).catch((err) => {
        inventory.delete(id);
        throw err;
      }),
    );
  return inventory.get(id);
}
export async function build(id, garage = false) {
  const { scene: root } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(vehicleList[id].url);
  const mats = {},
    meshes = [],
    p = geometry[id];
  root.traverse((o) => {
    if (o.isMesh) {
      meshes.push(o);
      mats[+o.material.name.slice(1)] = o.material;
    }
  });
  for (const m of Object.values(mats)) {
    m.metalness = 0.24;
    m.roughness = 0.4;
    m.side = T.DoubleSide;
    m.forceSinglePass = true;
    m.emissive.setHex(0);
    m.onBeforeCompile = occlusion;
  }
  function finish(list, color, metal = 0.34, rough = 0.32, alpha = 1) {
    for (const k of list) {
      const m = mats[k];
      if (color !== null) {
        m.map = null;
        m.color.setHex(color);
      }
      m.transparent = alpha !== 1;
      m.depthWrite = alpha === 1;
      m.opacity = alpha;
      m.metalness = metal;
      m.roughness = rough;
    }
  }
  if (id === "centenario") {
    finish([1, 3], 0x454657, 0.86, 0.23);
    finish([2, 35], 0x14131d, 0.44, 0.26);
    finish([5], 0x191921, 0.07, 0.67);
    finish([6], 0x4d4744, 0.23, 0.55);
    finish([32], 0x201729, 0.54, 0.112, 0.17);
    finish([33], 0x161727, 0.44, 0.123, 0.61);
    finish([34], 0x241f25);
    finish([37], 0x14151c, 0.55, 0.214);
    finish([40, 41], 0x1a2027, 0.83, 0.12);
    finish([22, 27, 17, 14, 15, 12, 11], 0x1e2026, 0.22, 0.48);
    finish([30, 42, 36], 0xacb2bd, 0.89, 0.197);
  } else if (id === "supra") {
    await signFont("japan");
    if (!garage) plate(root);
    finish([56, 10, 46, 8], 0x16151b, 0.06, 0.61);
    finish([5, 9, 25, 26, 37], 0x1a1921, 0.28, 0.3);
    finish([24, 13, 16, 49], 0xa8a6ae, 0.9, 0.2);
    finish([48], 0x958879, 0.89, 0.22);
    finish([51, 55], 0x5e5d67, 0.79, 0.34);
    finish([52, 53], 0xc60212);
    finish([2, 59, 61], 0x191821);
    finish([29], 0x201721, 0.46, 0.145, 0.17);
    finish([43], 0x530504, 0.3, 0.22);
    finish([11, 12, 14, 15], 0x27242a, 0.04, 0.74);
  } else {
    finish([4, 1], 0x0c0c13, 0.57, 0.19);
    finish([5], 0x66676e, 0.8, 0.25);
    finish([8, 9, 12], 0x1b181e, 0.34, 0.32);
    finish([14], 0xb9bcc2, 0.94, 0.223);
    finish([13], 0x16161c, 0.05, 0.63);
    finish([15, 16], 0xeaa115, 0.4, 0.32);
    finish([2], null, 0.37, 0.17);
    if (!garage)
      highlight(
        mats[2],
        meshes.find((o) => o.material === mats[2]),
      );
  }
  finish([p.glass], 0x14152a, 0.64, 0.137, id === "laferrari" ? 0.79 : 0.86);
  const original = mats[p.coat];
  const lacquer = new T.MeshPhysicalMaterial({
    color: vehicleList[id].color,
    metalness: id === "supra" ? 0.63 : 0.38,
    roughness: 0.184,
    side: T.DoubleSide,
    vertexColors: true,
    clearcoat: 0.75,
    clearcoatRoughness: 0.085,
  });
  lacquer.onBeforeCompile = occlusion;
  for (const m of meshes) if (m.material === original) m.material = lacquer;
  original.dispose();
  if (garage) return { root, meshes, mats, lacquer, p };
  for (const m of p.head) mats[m].emissive.setRGB(3.35, 4.61, 6.98);
  for (const m of p.lamps) mats[m].emissive.setRGB(3.85, 0.003, 0.009);
  const spins = vehicleList[id].axles.map(([radius, z], index) => {
    const group = new T.Group();
    root.add(group);
    group.position.set(0, radius, z);
    for (const o of meshes)
      if (o.name[0] === (index === 0 ? "F" : "R")) group.attach(o);
    for (const side of [1, -1]) {
      const a = shadow(root, 0.83, 0.74, 0.96, 4);
      a.position.set(0.832 * side, 0.003, z);
    }
    return { group, radius };
  });
  paintReflections(lacquer);
  paintReflections(mats[p.glass], true);
  const update = (state, location) => {
    locationReflect(lacquer, location, state.distance);
    locationReflect(mats[p.glass], location, state.distance);
    for (const { group, radius } of spins)
      group.rotation.x = (state.rollDistance ?? state.distance) / radius;
    for (const m of p.lamps) mats[m].emissiveIntensity = state.brake ? 2 : 1;
  };
  return { root, update, coat: lacquer, glass: mats[p.glass] };
}
function occlusion(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <color_fragment>", "")
    .replace(
      "#include <opaque_fragment>",
      "outgoingLight *= vColor.rgb;\n#include <opaque_fragment>",
    );
}
// This car has the lamp reflector, the carbon surround and the lighting
// guide in one UV atlas. Isolate just the two tail rings and DRLs in it.
function highlight(mat, mesh) {
  mat.onBeforeCompile = (shader) => {
    occlusion(shader);
    shader.uniforms.objectBasis = { value: mesh.matrix };
    shader.vertexShader =
      "uniform mat4 objectBasis;varying vec3 carPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
    carPoint=(objectBasis*vec4(position,1.)).xyz;carPoint.z*=-1.;`,
      );
    shader.fragmentShader =
      "varying vec3 carPoint;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     float x=abs(carPoint.x);
     if(carPoint.z>1.8&&carPoint.y>.55){
        float r=length(vec2(x-.75646,carPoint.y-.71527));
        float a=1.-smoothstep(.006,.017,abs(r-.068));
        outgoingLight+=vec3(1.,.003,.009)*(4.8*a+.12);
     }else if(carPoint.z< -1.15){
        float z=-carPoint.z;
        float dotBeam=length(vec2(x-.746,carPoint.y-.529));
        float lens=(1.-smoothstep(.027,.047,dotBeam))*smoothstep(1.685,1.741,z);
        float edge=abs(x-(1.201-.24*z));
        float blade=(1.-smoothstep(.005,.022,edge))*smoothstep(1.307,1.378,z)*(1.-smoothstep(1.702,1.735,z));
        float led=.41+.59*smoothstep(-.42,.1,cos(z*132.));
        outgoingLight+=vec3(.61,.8,1.)*(lens*14.8+blade*led*11.8);
     }
     #include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => "la-lights";
}

// Mount a fictional JDM plate inside the recessed cutout in the Supra bumper.
export function plate(root) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 384;
  const g = canvas.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, "#acb0ac");
  grad.addColorStop(0.27, "#f8fff5");
  grad.addColorStop(1, "#e0e2dc");
  g.fillStyle = "#11141b";
  g.fillRect(0, 0, 768, 384);
  g.fillStyle = grad;
  g.beginPath();
  g.roundRect(13, 13, 742, 358, 28);
  g.fill();
  g.strokeStyle = "#164439";
  g.lineWidth = 9;
  g.stroke();
  g.fillStyle = "#123a2d";
  g.textAlign = "center";
  g.font = 'bold 89px "TourSign-japan",sans-serif';
  g.fillText("山梨 330", 384, 121);
  g.font = 'bold 86px "TourSign-japan",sans-serif';
  g.fillText("や", 89, 276);
  g.font = "bold 194px Arial,sans-serif";
  g.fillText("··  80", 424, 321);
  for (const x of [101, 667]) {
    g.fillStyle = "#363638";
    g.beginPath();
    g.arc(x, 84, 21, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#c8bcb0";
    g.beginPath();
    g.arc(x, 81, 18, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#343433";
    g.fillRect(x - 11, 80, 22, 4);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const rim = new T.Mesh(
    new T.BoxGeometry(0.344, 0.171, 0.025),
    new T.MeshStandardMaterial({ color: 0x25252b, metalness: 0.38 }),
  );
  rim.position.set(0, 0.606, -2.236);
  const face = new T.Mesh(
    new T.PlaneGeometry(0.343, 0.17),
    new T.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.18,
    }),
  );
  face.rotation.y = Math.PI;
  face.position.z = -0.0128;
  rim.add(face);
  root.add(rim);
}
