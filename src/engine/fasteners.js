import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const up = new T.Vector3(0, 1, 0),
  tau = Math.PI * 2;
function steel(parts) {
  const geometry = mergeGeometries(
    parts.map(([g, v]) => {
      const col = new Float32Array(g.attributes.position.count * 3);
      col.fill(v);
      g.setAttribute("color", new T.BufferAttribute(col, 3));
      g.deleteAttribute("uv");
      return g;
    }),
  );
  return geometry;
}
// A turned flange, chamfered wrench flats and a recessed six-sided socket.
function head() {
  const outer = new T.Shape(),
    socket = new T.Path();
  for (let j = 0; j <= 6; j++) {
    const x = Math.sin((tau * j) / 6),
      z = Math.cos((tau * j) / 6);
    for (const [path, r] of [
      [outer, 0.97],
      [socket, 0.425],
    ])
      path[j ? "lineTo" : "moveTo"](x * r, z * r);
  }
  outer.holes.push(socket);
  const hex = new T.ExtrudeGeometry(outer, {
    depth: 0.62,
    bevelSize: 0.038,
    bevelThickness: 0.052,
    bevelSegments: 1,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, 0.37, 0);
  const flange = new T.LatheGeometry(
    [
      [0.42, 0.21],
      [1.03, 0.21],
      [1.12, 0.25],
      [1.09, 0.33],
      [0.93, 0.37],
      [0.42, 0.37],
    ].map((v) => new T.Vector2(...v)),
    24,
  );
  return steel([
    [hex, 0.91],
    [flange.toNonIndexed(), 0.72],
    [
      new T.CylinderGeometry(0.48, 0.48, 0.05, 12)
        .translate(0, 0.39, 0)
        .toNonIndexed(),
      0.042,
    ],
  ]);
}
function shaft(steps = 24) {
  // Continuous triangular profile with runout over the last turn.
  const points = [],
    indices = [],
    turns = 16,
    segments = turns * steps;
  for (let i = 0; i <= segments; i++) {
    const a = (-i * tau) / steps,
      y = -4.45 + (i * 0.25) / steps;
    for (const offset of [-1, 0, 1]) {
      const r = offset
        ? 0.43
        : 0.44 + 0.09 * Math.min(1, i / steps, (segments - i) / steps);
      points.push(r * Math.cos(a), y + offset * 0.121, r * Math.sin(a));
    }
    if (i)
      for (let j = 0; j < 2; j++) {
        const b = (i - 1) * 3 + j;
        indices.push(b, b + 1, b + 3, b + 1, b + 4, b + 3);
      }
  }
  const thread = new T.BufferGeometry();
  thread.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  thread.setIndex(indices);
  thread.computeVertexNormals();
  return steel([
    [thread, 0.82],
    [
      new T.LatheGeometry(
        [
          [0, -4.54],
          [0.36, -4.54],
          [0.44, -4.46],
          [0.44, 0.2],
          [0.51, 0.28],
        ].map((p) => new T.Vector2(...p)),
        steps,
      ),
      0.62,
    ],
  ]);
}
const washer = new T.LatheGeometry(
  [
    [0.55, 0.05],
    [1.23, 0.05],
    [1.26, 0.09],
    [1.26, 0.19],
    [1.22, 0.24],
    [0.55, 0.24],
    [0.55, 0.05],
  ].map((p) => new T.Vector2(...p)),
  28,
);
const metal = new T.MeshStandardMaterial({
  metalness: 0.84,
  roughness: 0.285,
  vertexColors: true,
  side: T.DoubleSide,
});
const finish = new T.MeshStandardMaterial({
  metalness: 0.75,
  roughness: 0.34,
  color: 0x969699,
  side: T.DoubleSide,
});
const crown = head(),
  stud = shaft();
const matrix = new T.Matrix4(),
  q = new T.Quaternion(),
  v = new T.Vector3(),
  s = new T.Vector3();
export function poseBolt(mesh, i, seat, t = 0, washer = false) {
  const { p, axis, r } = seat;
  const d = washer
    ? Math.max(0, t - 0.6) * 5.5
    : Math.min(t * 1.5, 1) * 4 + Math.max(0, 3 * t - 2) * 4.3;
  const normal = new T.Vector3(...axis).normalize();
  q.setFromUnitVectors(up, normal);
  if (!washer)
    q.multiply(
      new T.Quaternion().setFromAxisAngle(up, Math.min(t * 1.5, 1) * 16 * tau),
    );
  matrix.compose(
    v.fromArray(p).addScaledVector(normal, r * d),
    q,
    s.setScalar(r),
  );
  mesh.boundingSphere = null;
  mesh.setMatrixAt(i, matrix);
  mesh.instanceMatrix.needsUpdate = true;
}
export function mountBolts(root) {
  const groups = [];
  root.traverse((o) => {
    if (o.userData.seats) groups.push(o);
  });
  for (const node of groups) {
    const seats = node.userData.seats;
    for (const disk of [true, false]) {
      const batch = new T.InstancedMesh(
        disk ? washer : crown,
        disk ? finish : metal,
        seats.length,
      );
      batch.name = disk ? "Washers" : "Socket bolts";
      batch.userData.hardware = true;
      batch.frustumCulled = false;
      node.add(batch);
      seats.forEach((seat, i) => {
        poseBolt(batch, i, seat);
        if (!disk) batch.setColorAt(i, new T.Color(seat.color));
      });
    }
  }
}
export function threadedBatch(count) {
  const mesh = new T.InstancedMesh(stud, metal, count);
  mesh.frustumCulled = false;
  for (let i = 0; i < count; i++)
    mesh.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0));
  return mesh;
}

// At inspection distance, resolve the thread crests and tooling marks.
// Keep the extra vertices and shader off the assembled engines.
const fineStud = shaft(72);
// A small die impression, with a generic three-stroke maker symbol.
// The grade is illustrative and omitted on brass-coloured hardware.
let marks;
function stamp() {
  if (marks) return marks;
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 512;
  const ctx = sheet.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 512, 512);
  ctx.translate(256, 256);
  ctx.rotate(-Math.PI / 6);
  ctx.fillStyle = "white";
  ctx.font = "bold 42px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("10.9", 0, -132);
  ctx.rotate(Math.PI);
  ctx.transform(1, 0, -0.32, 1, -46, 0);
  for (let i = -1; i <= 1; i++) ctx.fillRect(i * 20 - 6, -165, 12, 32);
  marks = new T.CanvasTexture(sheet);
  marks.anisotropy = 4;
  return marks;
}
function impression(shader) {
  shader.uniforms.die = { value: stamp() };
  shader.fragmentShader =
    "uniform sampler2D die;\n" +
    shader.fragmentShader.replace(
      "#include <metalnessmap_fragment>",
      `#include <metalnessmap_fragment>
 vec2 stampUV=toolPoint.xz*.5+.5;
 float mark=texture2D(die,stampUV).r*step(1.03,toolPoint.y);
 if(diffuseColor.r>diffuseColor.b*1.6 && dot(toolPoint.xz,vec2(.5,.866))>0.)mark=0.;
 float lip=texture2D(die,stampUV+vec2(.002,-.003)).r*step(1.03,toolPoint.y);
 diffuseColor.rgb*=1.-.53*mark+.23*(lip-mark);
 roughnessFactor+=.09*mark;
 `,
    );
}
metal.onBeforeCompile = (shader) => {
  shader.vertexShader =
    "varying vec3 toolPoint;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n toolPoint=position;",
    );
  shader.fragmentShader = "varying vec3 toolPoint;\n" + shader.fragmentShader;
  impression(shader);
};
function machined(material) {
  const mat = material.clone();
  mat.metalness = 0.92;
  mat.roughness = 0.32;
  mat.onBeforeCompile = (shader) => {
    if (material === metal) impression(shader);
    shader.vertexShader =
      "varying vec3 toolPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n toolPoint=position;",
      );
    shader.fragmentShader =
      "varying vec3 toolPoint;\n" +
      shader.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
   vec3 p=toolPoint;
   float radius=length(p.xz);

   float fade=1.-smoothstep(.003,.03,length(fwidth(p)));
   float tooling=sin((radius+sin(p.y*6.)*.002)*440.)*.44+sin(p.y*274.)*.56;
   float patina=fract(sin(dot(floor(p*212.),vec3(31.54,17.01,12.93)))*4153.)-.5;
   float grooves=smoothstep(.437,.527,radius);
   float ao=mix(.29,1.,grooves);
   if(p.y>.34)ao=mix(.14,1.,smoothstep(.38,.50,radius));
   diffuseColor.rgb*=ao*(.68+fade*(patina*.21+tooling*.08));
   roughnessFactor=clamp(roughnessFactor+fade*(patina*.16+tooling*.066),.19,.48);
  `,
      );
  };
  mat.customProgramCacheKey = () => "machined-" + material.uuid;
  return mat;
}
const milled = machined(metal),
  turned = machined(finish);
export function magnify(bolt) {
  bolt.shaft.geometry = fineStud;
  bolt.shaft.material = bolt.head.material = milled;
  bolt.disk.material = turned;
}
