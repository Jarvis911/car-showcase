import * as T from "three";
import { roadFrame, cityLength } from "./run";
import { sky, road, tracks, signs } from "./coast";
import { mesh, random, batch, noiseMap, cityVertex, haze } from "./scenery";
import { towers, windows } from "./towers";
import { palms, boards, posters, trainWindows, interiors } from "./signage";

const streetShader =
  haze +
  `
 varying vec3 p,base; varying vec2 st;
 flat varying float type; flat varying vec2 side;
 uniform sampler2D palm,signMap,art,train,noiseMap;
 uniform float clock;
 void main(){
   vec3 c=base;
   if(type==1.){
     vec4 tex=texture2D(palm,st);
     if(tex.a<.46)discard;
     c=tex.rgb*base+vec3(.31,.13,.026)*exp(-p.y*.63);
   }else if(type==2.)c=texture2D(signMap,st).rgb;
   else if(type==3.){
     vec2 q=st*vec2(.22,.45);
     float joint=step(.045,st.x);
     float stain=texture2D(noiseMap,q).g;
     c*=.75+.21*stain+.13*smoothstep(.1,.78,p.y);
     c*=.65+.35*joint;
     c+=vec3(.17,.13,.08)*exp(-abs(st.x-2.)*1.7)*exp(-abs(st.y-.55)*4.);
     c-=.2*exp(-st.y*9.);
   }else if(type==4.)c*=1.82;
   else if(type==5.)c=texture2D(art,st).rgb*1.24;
   else if(type==6.)c=texture2D(train,st).rgb*1.29;
   else if(type==7.){
     float d=length(st-.5)*2.;
     float a=.67*exp(-d*5.)*(1.-smoothstep(110.,255.,-p.z));
     gl_FragColor=vec4(linearLight(c),a);return;
   }else if(type==8.) {
     vec2 q=st*vec2(.95,.6);
     c*=.35+.64*texture2D(noiseMap,q).g+.39*texture2D(noiseMap,q).r;
     c+=.1*smoothstep(.2,.84,p.y);
   } else c*=.72+.28*side.y;
   gl_FragColor=vec4(linearLight(mist(c,p)),1.);
 }`;

function rail(q, glow, z) {
  q.box(0, 7.77, z, 92, 1.18, 4.12, 0x433851);
  q.box(0, 7.32, z, 92, 0.24, 4.68, 0x19192e);
  q.box(0, 8.52, z, 92, 0.33, 4.74, 0x7c7183);
  q.box(0, 7.91, z + 2.13, 92, 0.103, 0.04, 0x61fafa, 4);
  q.box(0, 8.61, z + 2.39, 92, 0.066, 0.04, 0xffc684, 4);
  for (const x of [-30, -10.35, 13.8, 32]) {
    q.box(x, 3.6, z, 1.12, 7.2, 2.6, 0xa6979d);
    q.box(x, 6.63, z, 2.85, 1, 3.2, 0x665d73);
    q.box(x, 6.05, z, 1.67, 0.24, 2.78, 0x928496);
  }
  for (let x = -30; x <= 30; x += 3) {
    q.box(x, 7.14, z + 0.97, 1.46, 0.075, 0.86, 0xffebb6, 4);
    glow.face(x, 5.7, z + 1.1, 4.7, 3.1, 0xffbd5f, 7);
  }
}

function expressway(q, z, idx) {
  q.box(0, 6.6, z, 22, 0.42, 0.55, 0x3e4158);
  for (let i = 0; i < 20; i++) {
    const x = i - 10;
    q.beam([x, 6.68, z], [x + 1, 7.74, z], 0.095, 0x5d5261);
  }
  q.box(0, 7.79, z, 22, 0.19, 0.37, 0x4c4552);
  for (const s of [-1, 1]) {
    q.box(s * 10.48, 3.98, z, 0.38, 8, 0.49, 0x413846);
    const x = 4.47 * s;
    const row = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ][idx][s < 0 ? 0 : 1];
    q.quad(
      [
        [x - 4.18, 6.46, z + 0.34],
        [x + 4.18, 6.46, z + 0.34],
        [x + 4.18, 8.55, z + 0.34],
        [x - 4.18, 8.55, z + 0.34],
      ],
      0xffffff,
      2,
      1,
      0.25,
      0,
      row * 0.25,
    );
    q.box(x, 6.36, z + 0.45, 8.5, 0.095, 0.49, 0xc2bdb7);
    for (const dx of [-2.44, 0, 2.44])
      q.box(x + dx, 6.53, z + 0.74, 0.73, 0.083, 0.22, 0xffe3b0, 4);
  }
}

function island(q, glow, rand, s, z, waterfront, sequence) {
  const lamp = s * (s < 0 ? 10.25 : 10.58);
  const light = lamp - s * 1.9;
  q.box(lamp, 3.42, z, 0.118, 6.91, 0.118, 0x383344);
  q.box(lamp, 0.71, z, 0.22, 1.45, 0.22, 0x6b6170);
  q.beam([lamp, 6.8, z], [lamp - 0.55 * s, 7.32, z], 0.102, 0x494159);
  q.beam([lamp - 0.55 * s, 7.32, z], [light, 7.51, z], 0.092, 0x4e455b);
  q.box(light, 7.49, z, 0.92, 0.14, 0.27, 0x574e5a);
  q.box(light, 7.39, z, 0.82, 0.061, 0.21, 0xffedb6, 4);
  glow.face(light, 3.88, z + 0.15, 7.74, 7.16, 0xffc179, 7);
  const verge = s < 0 ? 19.35 : 11.75;
  if (!waterfront || sequence % 3 !== 1) {
    for (let j = 0; j < 2; j++) {
      const x = s * (verge + rand() * 1.84);
      const cz = z + rand() * 2.55 - 4 - 11 * j;
      const h = (waterfront ? 8 : 9) + rand() * 7.8,
        w = h * 0.275;
      const variant = Math.floor(rand() * 4);
      const tint = [0xfffac2, 0xdefbe5, 0xeaffd8, 0xffea95][variant];
      q.quad(
        [
          [x - w, 0.09, cz],
          [x + w, 0.09, cz],
          [x + w, h, cz],
          [x - w, h, cz],
        ],
        tint,
        1,
        0.249,
        1,
        variant * 0.25 + 0.0005,
      );
      q.box(x, 0.32, cz, 1.05, 0.55, 1.05, 0x6e676d);
      q.box(x, 0.63, cz, 0.24, 0.13, 0.23, 0xffae57, 4);
      glow.face(x, -1.07, cz + 0.4, 3.2, 4.26, 0xff7b38, 7);
    }
  }
  if (waterfront) return;
  if (sequence % 3 === 1) {
    const x = s * (verge + 3.2);
    const id = (sequence * 5 + (s < 0 ? 1 : 4)) % 8;
    const w = 5.4,
      h = 4.9;
    const ad = (y) => [
      [x - s * w * 0.5, y, z],
      [x + s * w * 0.5, y, z + 3.8],
    ];
    q.box(x + s * 0.38, 2.72, z + 1.9, 0.5, 5.44, 0.5, 0x1e2232);
    const [a, b] = ad(5.3),
      [d, c] = ad(5.3 + h);
    q.quad(
      s < 0 ? [b, a, d, c] : [a, b, c, d],
      0xffffff,
      5,
      0.5,
      0.25,
      (id % 2) * 0.5,
      Math.floor(id / 2) * 0.25,
    );
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, d],
      [d, a],
    ])
      q.beam(u, v, 0.13, 0x221c36);
  }
}

function buildingsAndStreet(scene, uniforms, i) {
  const q = batch(),
    glow = batch(),
    rand = random(131 + i * 32);
  for (const s of [-1, 1]) {
    const coast = s === 1 && i >= 8 && i < 16;
    if (!coast) {
      const edge = s < 0 ? 18.4 : 10.3;
      for (let j = 0; j < 8; j++) {
        const z = -6 - j * 12;
        q.box(s * (edge + 7.5), 0.05, z, 15, 0.16, 12, 0x6b6778);
        q.box(s * (edge + 2.4), 0.27, z, 1.82, 0.32, 11.6, 0x6d6378);
        q.box(s * (edge + 2.4), 0.58, z, 1.62, 0.57, 11.45, 0x354425, 8);
      }
    } else {
      for (let k = 0; k < 6; k++) {
        const x = 28 + rand() * 62,
          z = -rand() * 96,
          h = rand() * 12 + 6;
        // Small sailboats offshore.
        q.box(x, 0.36, z, 1.92, 0.84, 6.9, 0xd2cadd);
        q.box(x, h * 0.5, z, 0.093, h, 0.093, 0x635a75);
        q.quad(
          [
            [x, 0.98, z],
            [x - 3.6, 1, z - 1.8],
            [x, h, z],
            [x, h, z],
          ],
          0xffdfc6,
        );
        q.quad(
          [
            [x, 1, z],
            [x + 2.2, 1.1, z + 1.9],
            [x, h * 0.75, z],
            [x, h * 0.75, z],
          ],
          0xcab3d2,
        );
      }
    }
    for (let j = 0; j < 24; j++) {
      const z = -j * 4 - 2;
      if (s < 0) {
        q.box(-10.14, 0.4, z, 0.6, 0.82, 4, 0xc0b5c8, 3);
        q.box(-10.14, 0.81, z, 0.65, 0.076, 4, 0xfaeee4);
        q.box(-9.83, 0.52, z, 0.06, 0.071, 0.24, 0xffc354, 4);
        q.box(-10.13, 0.069, z, 0.92, 0.17, 4, 0x8e879d);
      } else {
        q.box(10.17, 0.24, z, 0.51, 0.5, 4, 0x817a93, 3);
        q.box(10.17, 0.65, z, 0.11, 0.5, 0.12, 0x433f54);
        q.box(10.14, 0.86, z, 0.174, 0.111, 4, 0xc9bedc);
        q.box(10.14, 0.61, z, 0.11, 0.063, 4, 0xb6a7c4);
        q.box(10.04, 0.826, z, 0.064, 0.09, 0.252, 0xd6f4ff, 4);
      }
    }
    for (let j = 0; j < 4; j++)
      island(q, glow, rand, s, -j * 24, coast, i * 4 + j);
  }
  const track = tracks.find((d) => Math.floor(d / 96) === i);
  if (track !== undefined) rail(q, glow, i * 96 - track);
  const id = signs.findIndex((d) => Math.floor(d / 96) === i);
  if (id !== -1) expressway(q, i * 96 - signs[id], id);
  const params = {
    uniforms,
    side: T.DoubleSide,
    vertexShader: cityVertex,
    fragmentShader: streetShader,
  };
  const objects = [
    mesh(scene, q.finish(), params),
    towers(scene, uniforms, i),
    mesh(scene, glow.finish(), {
      ...params,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  ];
  if (track !== undefined) {
    const carriages = batch();
    for (let k = -4; k <= 4; k++) {
      const x = k * 10,
        z = i * 96 - track;
      carriages.box(x, 9.96, z, 9.77, 2.4, 2.5, 0x3e4153);
      carriages.face(x, 8.71, z + 1.28, 9.81, 2.48, 0xffffff, 6);
      carriages.box(x, 11.27, z, 8.95, 0.26, 2.18, 0xcfc9cb);
    }
    objects.push(mesh(scene, carriages.finish(), params));
  }
  return objects;
}

export function city(scene) {
  const uniforms = {
    frame: { value: new T.Vector4() },
    travel: { value: 0 },
    clock: { value: 0 },
    palm: { value: palms() },
    signMap: { value: boards() },
    art: { value: posters() },
    train: { value: trainWindows() },
    panes: { value: windows() },
    shops: { value: interiors() },
    noiseMap: { value: noiseMap() },
  };
  sky(scene, uniforms);
  road(scene, uniforms);
  const chunks = Array.from({ length: cityLength / 96 }, (_, i) =>
    buildingsAndStreet(scene, uniforms, i),
  );
  function update(distance, time, reverse = false) {
    const frame = roadFrame(distance);
    uniforms.frame.value.set(frame.u, frame.v, frame.x, frame.slope);
    uniforms.travel.value = distance;
    uniforms.clock.value = time;
    for (const [i, items] of chunks.entries()) {
      const near =
        ((distance - i * 96 + 2 * cityLength - 370) % cityLength) -
        cityLength +
        370;
      for (const [j, item] of items.entries()) {
        item.visible = reverse
          ? near >= 0 && near < 330
          : near <= 110 && near > -(j === 2 ? 268 : 419);
        item.position.z = near;
        // Draw the closest facades first, including across the loop seam.
        if (j !== 2) item.renderOrder = 100 + Math.abs(near - 48);
        if (j === 3) item.position.x = 42 * Math.sin(time * 0.41 + i);
      }
    }
    return frame;
  }
  return { update, panes: uniforms.panes };
}
