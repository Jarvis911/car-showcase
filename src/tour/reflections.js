import * as T from "three";

// Bake both sides of this particular street into one small floating-point
// atlas. The coordinate along the atlas is the same station as the road
// shader. This works for the short loop without six cube renders per frame.
export function survey(renderer, chunks, uniforms) {
  const high = renderer.extensions.has("EXT_color_buffer_float");
  const width = Math.min(4096, renderer.capabilities.maxTextureSize);
  const height = width / 16;
  const wall = new T.WebGLRenderTarget(width, height * 2, {
    type: high ? T.HalfFloatType : T.UnsignedByteType,
    wrapS: T.RepeatWrapping,
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
    generateMipmaps: true,
  });
  const scene = new T.Scene(),
    groups = chunks.map(({ group }) => group);
  const clean = groups.map((g) => g.parent);
  const camera = new T.OrthographicCamera(-288, 288, 18, -18, 0.05, 64);
  const before = renderer.getRenderTarget(),
    clear = renderer.getClearColor(new T.Color()),
    a = renderer.getClearAlpha();
  for (const group of groups) {
    scene.add(group);
    group.position.z = 288;
  }
  const bend = uniforms.bend.value,
    orig = bend.clone();
  const auto = renderer.autoClear;
  try {
    bend.set(0, 0, 0, 0);
    uniforms.travel.value = 288;
    uniforms.baking.value = true;
    renderer.autoClear = false;
    renderer.setClearColor(0, 0);
    renderer.setRenderTarget(wall);
    renderer.clear();
    for (const s of [-1, 1]) {
      camera.position.set(0, 18, 0);
      camera.lookAt(s, 18, 0);
      wall.viewport.set(0, s > 0 ? height : 0, width, height);
      renderer.setRenderTarget(wall);
      renderer.render(scene, camera);
    }
  } finally {
    groups.forEach((g, i) => clean[i].add(g));
    uniforms.baking.value = false;
    bend.copy(orig);
    renderer.autoClear = auto;
    renderer.setClearColor(clear, a);
    renderer.setRenderTarget(before);
  }
  return wall;
}

export function paintReflections(mat, window = false) {
  const inherited = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader) => {
    inherited(shader);
    const { uniforms: u } = shader;
    u.walls = mat.street.wall;
    u.landscape = mat.street.sky;
    u.zone = mat.street.zone;
    u.panorama = mat.street.panorama;
    u.trim = mat.street.trim;
    shader.fragmentShader =
      `
     uniform sampler2D walls,landscape;
     uniform vec4 zone,panorama;
     uniform vec3 trim;
   ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     vec3 refl=reflect(normalize(-vViewPosition),normal)*mat3(viewMatrix);
     vec3 point=cameraPosition-vViewPosition*mat3(viewMatrix);
     float face=sign(refl.x);
     float horiz=max(.076,abs(refl.x));
     float width=max(1.,zone.z-point.x*face);
     float depth=width/horiz;
     float hit=zone.x-point.z-depth*refl.z;
     float ht=point.y+depth*refl.y;
     vec2 uvW=vec2(-face*hit/576.,clamp(ht/36.,.007,.994)*.5+.5*step(0.,face));
     vec4 sideWall=texture2D(walls,uvW,${window ? "-.3" : ".12"});
     vec2 envST=vec2(.5+atan(refl.x,-abs(refl.z))/panorama.y,
                       clamp(asin(clamp(refl.y,-1.,1.))*2.5/panorama.y+panorama.x,.01,.99));
     vec3 sky=pow(texture2D(landscape,clamp(envST,.03,.97),1.18).rgb,vec3(2.2));
     float border=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
     float mask=smoothstep(.08,.46,horiz)*smoothstep(-.6,1.,ht)*(1.-smoothstep(24.,36.,ht));
     float road=smoothstep(-.22,.185,refl.y);
     vec3 glass=mix(sky*.63*road,sideWall.rgb,mask*sideWall.a);
     float gleam=exp(-abs(ht-4.15)*1.42)*(.12+.88*pow(.5+.5*cos(.52359877*hit),4.));
     glass+=mix(trim,vec3(.26,.61,.95),step(refl.x,0.))*gleam*mask;
     float character=${window ? "0.72" : "0.27"}+pow(border,3.)*.6+zone.w*.19;
     float sideMask=.52+.48*mask;
     vec3 paint=mix(vec3(.79),diffuseColor.rgb,.64);
     outgoingLight*=max(.36,1.-.28*character-.14*mask-.24*zone.w);
     outgoingLight+=(glass*paint*sideMask)*character*(.66+zone.w*.57);
     outgoingLight+=trim*pow(max(0.,1.-abs(.22-refl.y)*11.),3.)*.22*abs(refl.x);
     #include <opaque_fragment>`,
      );
  };
  mat.street = {
    wall: { value: null },
    sky: { value: null },
    zone: { value: new T.Vector4() },
    panorama: { value: new T.Vector4() },
    trim: { value: new T.Vector3() },
  };
  mat.customProgramCacheKey = () => "road-clear-" + mat.uuid;
  return mat;
}
export function locationReflect(material, location, station) {
  if (!material?.street || !location) return;
  const { wall, sky, zone, panorama, trim } = material.street;
  wall.value = location.wall;
  const { uniforms: u } = location;
  sky.value = u.horizon.value;
  zone.value.set(
    station,
    u.skyTurn.value,
    u.weather.value.w + 4.79,
    u.weather.value.y,
  );
  panorama.value.copy(u.skyArea.value);
  trim.value.copy(u.practical.value);
}
