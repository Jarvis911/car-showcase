import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { center, finish, ground, random, sin, cos } from "./track.js";

const surface = `
uniform sampler2D printMap;
void main(){
 vec3 n=normalize(wn);
 float wear=noise3(wp*5.)*.65+.35*noise3(wp*61.);
 if(vCol.x>1.5){
   vec4 ink=texture2D(printMap,st);
   if(ink.a<.5)discard;
   vec3 fabric=ink.rgb*(.64+.41*wear);
   float through=.14+.21*abs(dot(sun,n));
   gl_FragColor=vec4(atmosphere(shade(fabric,n,.95,14.,.04)+fabric*through,wp),1.);
 }else{
   vec3 steel=vCol*(.57+.75*wear);
   gl_FragColor=vec4(atmosphere(shade(steel,n,.87,44.,.65),wp),1.);
 }
}`;
function print() {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  const r = random(81);
  ctx.fillStyle = "#211b18";
  ctx.fillRect(0, 0, 2048, 160);
  for (let row = 0; row < 4; row++)
    for (let j = 0; j < 52; j++) {
      ctx.fillStyle = (row + j) % 2 ? "#211b18" : "#ffe5bd";
      ctx.fillRect(j * 40, row * 40, 40, 40);
    }
  ctx.fillStyle = "#401f11";
  ctx.fillRect(691, 0, 666, 160);
  ctx.fillStyle = "#c14c19";
  ctx.fillRect(699, 0, 650, 160);
  ctx.font = "italic 1000 138px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff6df";
  ctx.fillText("F I N I S H", 1024, 130, 565);
  ctx.fillStyle = "rgba(55,27,16,.38)";
  for (let j = 0; j < 4000; j++)
    ctx.fillRect(r() * 2048, r() * 160, 1 + r() * 4, 1 + r() * 2);
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  return map;
}
// Static steel truss and a bowed sheet of stitched canvas.
export function finishGate(scene, light) {
  const list = [];
  function put(g, c) {
    const flat = g.index ? g.toNonIndexed() : g;
    const tint = new Float32Array(flat.attributes.position.count * 3);
    for (let i = 0; i < tint.length; i += 3) tint.set(c, i);
    flat.setAttribute("tint", new T.BufferAttribute(tint, 3));
    list.push(flat);
  }
  const iron = [0.27, 0.24, 0.21],
    rust = [0.61, 0.22, 0.097];
  function tube(a, b, r, c = iron) {
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b),
      d = q.clone().sub(p);
    const g = new T.CylinderGeometry(r, r, d.length(), 8);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        d.normalize(),
      ),
    );
    g.translate(...p.lerp(q, 0.5).toArray());
    put(g, c);
  }
  for (const sign of [-1, 1]) {
    const x = sign * 16.85;
    for (const dx of [-0.44, 0.44])
      for (const z of [-0.38, 0.38])
        tube([x + dx, -3, z], [x + dx, 11, z], 0.12);
    for (let i = -1; i < 10; i++) {
      tube([x - 0.44, i, 0.37], [x + 0.44, i + 1, 0.37], 0.063);
      tube([x - 0.44, i + 1, 0.37], [x + 0.44, i, 0.37], 0.063);
      tube([x - 0.54, i, 0.38], [x + 0.54, i, 0.38], 0.085, rust);
    }
    for (const h of [7.15, 10.18]) tube([x, h, -0.32], [0, h, -0.32], 0.094);
    tube([x, 10, 0], [sign * 23, -2, 1.8], 0.036);
    tube([x, 10, 0.36], [x, 13, 0.36], 0.076);
    for (let j = 0; j < 2; j++)
      put(
        new T.BoxGeometry(1.17, 0.35, 1.22).translate(x, 0.25 + j * 0.86, 0),
        rust,
      );
  }
  const cloth = new T.PlaneGeometry(33, 2.53, 78, 5);
  const pos = cloth.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      bow = 1 - (x / 16.5) ** 2;
    pos.setXYZ(
      i,
      x,
      y + 8.73 - 0.59 * bow,
      0.58 + bow * (0.1 * sin(4 * x + y) + 0.12 * cos(x * 1.38 + 0.7 * y)),
    );
  }
  cloth.computeVertexNormals();
  put(cloth, [2, 2, 2]);
  const gate = new T.Mesh(
    mergeGeometries(list),
    light.mat(
      surface,
      { side: T.DoubleSide },
      { printMap: { value: print() } },
    ),
  );
  gate.position.set(center(finish), ground(center(finish), finish), -finish);
  scene.add(gate);
  return gate;
}
