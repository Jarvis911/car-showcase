import * as T from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";

// Render the underside from floor level once per teardown state. Channels
// encode three different ranges of occluder height. Filter the nearest
// contacts tightly and diffuse the shadows from higher parts of the block.
function contact(renderer, scene, engine) {
  const target = new T.WebGLRenderTarget(512, 512, {
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
  });
  const camera = new T.OrthographicCamera(-950, 950, 950, -950, 0.1, 1500);
  camera.up.set(0, 0, 1);
  const depth = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader:
      "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `void main(){
   float h=max(0.,gl_FragCoord.z*1500.-2.);
   gl_FragColor=vec4(exp(-h/36.),exp(-h/156.),exp(-h/410.),1.);
  }`,
  });
  const pad = new T.Mesh(
    new T.PlaneGeometry(1900, 1900),
    new T.ShaderMaterial({
      uniforms: { base: { value: target.texture } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v; void main(){v=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D base; varying vec2 v;
    void main(){
     float ink=0.;
     for(int i=0;i<8;i++){
       float a=2.39996*float(i);
       vec2 o=vec2(cos(a),sin(a))*sqrt(float(i)+.5)/2.83;
       ink+=textureLod(base,v+o*.009,2.).r*.42
           +textureLod(base,v+o*.031,3.6).g*.53
           +textureLod(base,v+o*.067,5.1).b*.39;
     }
     float edge=1.-smoothstep(.36,.49,max(abs(v.x-.5),abs(v.y-.5)));
     gl_FragColor=vec4(.009,.01,.014,min(.92,ink*.125)*edge);
    }`,
    }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.visible = false;
  pad.renderOrder = -5;
  scene.add(pad);
  let invalid = true;
  return {
    mark() {
      invalid = true;
    },
    show(on, model = engine) {
      pad.visible = on;
      if (!on || !invalid) return;
      invalid = false;
      let y = Infinity;
      const box = new T.Box3(),
        hidden = [];
      model.updateMatrixWorld(true);
      model.traverseVisible((o) => {
        if (!o.isMesh) return;
        if (o.isInstancedMesh || o.material.transparent) {
          hidden.push(o);
          return;
        }
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        y = Math.min(
          y,
          box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).min.y,
        );
      });
      if (!Number.isFinite(y)) {
        pad.visible = false;
        return;
      }
      pad.position.y = y - 0.6;
      camera.position.set(0, y - 2, 0);
      camera.lookAt(0, y + 1, 0);
      for (const o of hidden) o.visible = false;
      const prev = renderer.getRenderTarget(),
        shadows = renderer.shadowMap.enabled;
      renderer.shadowMap.enabled = false;
      renderer.setRenderTarget(target);
      const others = scene.children.filter(
        (o) => o.visible && o !== model && !o.isLight,
      );
      for (const o of others) o.visible = false;
      scene.overrideMaterial = depth;
      try {
        renderer.render(scene, camera);
      } finally {
        scene.overrideMaterial = null;
        for (const o of others) o.visible = true;
        renderer.setRenderTarget(prev);
        renderer.shadowMap.enabled = shadows;
        for (const o of hidden) o.visible = true;
      }
    },
    dispose() {
      target.dispose();
      pad.geometry.dispose();
      pad.material.dispose();
      depth.dispose();
    },
  };
}
const setups = [
  // background, environmental reflection, key, edge, exposure, yaw
  [0xaaaeb4, 0x41464e, 0.76, 2.05, 1.3, 1.02, 1.42],
  [0x474d59, 0x090b10, 0.4, 1.62, 3.5, 0.98, -0.94],
  [0xe6e0d4, 0x938779, 0.88, 2.38, 0.81, 1.12, 0.24],
];
export function photography(renderer, scene, engine, key, redraw) {
  const floor = contact(renderer, scene, engine);
  const edge = new T.DirectionalLight(0xbad8ff, 1.3);
  edge.position.set(2.5, 3, -4);
  const fill = new T.HemisphereLight(0xfff8ee, 0xafb6c5, 0.4);
  scene.add(edge, fill);
  let disposed = false;
  const flash = new HDRLoader().load(
    "/tour/studio-small-09.hdr",
    (texture) => {
      if (disposed) {
        texture.dispose();
        return;
      }
      texture.mapping = T.EquirectangularReflectionMapping;
      scene.environment = texture;
      redraw();
    },
    undefined,
    () => {
      fill.intensity = 1.5;
      redraw();
    },
  );
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: {
        linearOutput: { value: false },
        topTint: { value: new T.Color() },
        bottomTint: { value: new T.Color() },
      },
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
      fragmentShader: `uniform bool linearOutput; uniform vec3 topTint,bottomTint;varying vec2 v;
   void main(){
    float spot=1.-smoothstep(.04,.91,length((v-vec2(.43,.54))*vec2(1.12,1.)));
    float sweep=.18+.55*spot+.16*smoothstep(.14,.66,v.y)+.08*exp(-pow(abs(v.y-.35)*6.,2.));
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    gl_FragColor=vec4(mix(bottomTint,topTint,clamp(sweep,0.,1.))+grain*.011,1.);
    if(linearOutput) gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(2.2));
   }`,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -100;
  scene.add(backdrop);
  function setup(i) {
    const [a, b, intensity, power, rim, exposure, yaw] = setups[i];
    const u = backdrop.material.uniforms;
    u.topTint.value.setHex(a).convertLinearToSRGB();
    u.bottomTint.value.setHex(b).convertLinearToSRGB();
    renderer.toneMappingExposure = exposure;
    scene.environmentIntensity = intensity;
    scene.environmentRotation.y = yaw;
    edge.intensity = rim;
    key.intensity = power;
    edge.color.setHex(i === 2 ? 0xffd8b1 : 0xbad8ff);
    key.color.setHex(i === 2 ? 0xffe4c9 : 0xfff9f2);
    fill.intensity = i === 1 ? 0.18 : 0.42;
    redraw();
  }
  return {
    setup,
    floor,
    linear(on) {
      backdrop.material.uniforms.linearOutput.value = on;
    },
    dispose() {
      disposed = true;
      floor.dispose();
      flash.dispose();
      backdrop.geometry.dispose();
      backdrop.material.dispose();
    },
  };
}
