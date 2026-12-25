import * as T from "three";

// Thin-lens approximation. The blur radius scales with the difference
// in reciprocal depths, with a disk of samples around the optical axis.
export function lens(renderer) {
  const size = new T.Vector2();
  const hdr = renderer.extensions.has("EXT_color_buffer_float");
  const buffer = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    samples: 2,
  });
  const plane = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    colorMap: { value: buffer.texture },
    focal: { value: 55 },
    zMap: { value: buffer.depthTexture },
    viewport: { value: size },
    distanceToSubject: { value: 1 },
    clip: { value: new T.Vector2() },
  };
  const screen = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
      fragmentShader: `varying vec2 v;
   uniform sampler2D colorMap,zMap;
   uniform vec2 viewport,clip;
   uniform float focal,distanceToSubject;
   float inverseDepth(vec2 uv){
     float raw=texture2D(zMap,uv).x;
     return mix(1./clip.x,1./clip.y,raw);
   }
   void main(){
     float center=inverseDepth(v);
     float delta=1.-center*distanceToSubject;
     float radius=min(1.,abs(delta)*2.8*focal/55.)*viewport.y*.012;
     vec3 rgb=texture2D(colorMap,v).rgb;
     float total=1.;
     if(radius>.38){
      for(int i=0;i<22;i++){
       float j=float(i)+.5;
       float angle=2.3999632*j;
       vec2 off=vec2(cos(angle),sin(angle))*sqrt(j/22.);
       vec2 uv=v+off*radius/viewport;
       // Keep a distant, soft surface from borrowing a nearby sharp edge.
       float weight=1.-smoothstep(.015,.13,(inverseDepth(uv)-center)*distanceToSubject);
       rgb+=weight*texture2D(colorMap,uv).rgb;
       total+=weight;
      }
     }
     vec2 film=(v-.5)*vec2(viewport.x/viewport.y,1.)*24./focal;
     float falloff=1./(1.+dot(film,film));
     gl_FragColor=vec4((rgb/total)*mix(1.,falloff*falloff,.46),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
    }),
  );
  screen.frustumCulled = false;
  let subject;
  return {
    aim(point) {
      subject = point?.clone();
    },
    draw(scene, camera, target) {
      renderer.getDrawingBufferSize(size);
      buffer.setSize(size.x, size.y);
      uniforms.focal.value = 12 / Math.tan((camera.fov * Math.PI) / 360);
      uniforms.clip.value.set(camera.near, camera.far);
      camera.updateMatrixWorld();
      uniforms.distanceToSubject.value = subject
        ? Math.max(
            camera.near,
            -subject.clone().applyMatrix4(camera.matrixWorldInverse).z,
          )
        : camera.position.distanceTo(target) * 0.906;
      renderer.setRenderTarget(buffer);
      try {
        renderer.render(scene, camera);
      } finally {
        renderer.setRenderTarget(null);
      }
      renderer.render(screen, plane);
    },
    dispose() {
      buffer.dispose();
      screen.geometry.dispose();
      screen.material.dispose();
    },
  };
}
