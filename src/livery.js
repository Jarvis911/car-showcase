import * as T from "three";
import stripe from "./stripe.svg?raw";

async function svgTexture(svg) {
  const data = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  const tex = await new T.TextureLoader().loadAsync(data);
  tex.anisotropy = 8;
  return tex;
}
export function stripeMap() {
  return svgTexture(stripe.replace('fill="white"', 'fill="red"'));
}

export async function livery({ meshes, materials, root }) {
  // Paint graphic in the closed body coordinates so the stripe follows each door.
  const mark = await stripeMap();
  root.updateMatrixWorld();
  const paint = materials[1];
  for (const mesh of Object.values(meshes)) {
    if (mesh.material !== paint) continue;
    const p = mesh.geometry.attributes.position,
      b = [],
      v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
      b.push(v.x, v.y, v.z);
    }
    mesh.geometry.setAttribute("body", new T.Float32BufferAttribute(b, 3));
  }
  const base = paint.onBeforeCompile;
  paint.onBeforeCompile = (shader) => {
    base(shader);
    shader.uniforms.stripe = { value: mark };

    shader.vertexShader =
      "attribute vec3 body; varying vec3 pos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\npos=body;",
      );
    shader.fragmentShader =
      "uniform sampler2D stripe; varying vec3 pos;\n" +
      shader.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `
    #include <roughnessmap_fragment>
    float ink=0.;
    vec2 uvMark=vec2(.5-sign(pos.x)*(pos.z-.008)/1.49,(pos.y-.263)/.163);
    if(abs(pos.x)>.79 && all(greaterThan(uvMark,vec2(0.))) && all(lessThan(uvMark,vec2(1.)))){
      vec4 a=texture2D(stripe,uvMark);
      ink=a.a*mix(1.-a.r,a.r,step(.594,uvMark.y));
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.011,.011,.014),ink);
    roughnessFactor=mix(roughnessFactor,.41,ink);
    `,
      );
  };
}
