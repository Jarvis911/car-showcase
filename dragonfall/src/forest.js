import { riverBreath, surfaceReaction } from "./elements";
import { waterLevel, waterCenter } from "./skim";
import { maples, leafDrift } from "./maples";
import { riverMirror } from "./reflection";
import { riverbanks } from "./understory";
import { smoke } from "./breath";
import * as T from "three";
import { mesh, surface } from "./forge";
import { east, height, forest } from "./route";

// Paint four individual fir silhouettes once. Each bough carries its own
// sprays, including lighter tips on the sunward side of the crown.
function needles(rand) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");
  for (let j = 0; j < 4; j++) {
    const x = 128 + j * 256;
    ctx.fillStyle = "#503e2b";
    ctx.beginPath();
    ctx.moveTo(x - 6, 512);
    ctx.lineTo(x, 7);
    ctx.lineTo(x + 6, 512);
    ctx.fill();
    for (let b = 0; b < 182; b++) {
      const v = 1 - b / 183,
        y = 8 + v * 448,
        a = b * 2.399;
      const w =
        (0.52 + 0.46 * rand()) *
        Math.sin(a) *
        107 *
        (0.03 + v ** (0.58 + j * 0.14));
      const hue = 111 + rand() * 42;
      const l = 9 + rand() * 17 + 11 * (1 - v) + Math.sin(a) * 4;
      ctx.strokeStyle = "hsl(" + hue + ",24%," + l + "%)";
      ctx.lineWidth = 1.2 + v * 1.8;
      ctx.beginPath();
      for (let k = 0; k < 34; k++) {
        const u = k / 34,
          xx = x + u * w,
          yy = y + (Math.sin(u * 2.4) * 24 + u * 12) * v - u * 9;
        const length = (1.4 - u) * (0.42 + rand() * 0.88) * (5 + v * 16);
        ctx.moveTo(xx, yy);
        ctx.lineTo(
          xx + (rand() - 0.43) * length,
          yy + length * (rand() - 0.23),
        );
        ctx.moveTo(xx, yy);
        ctx.lineTo(xx + Math.sign(w) * length * 0.6, yy - length * 0.48);
      }
      ctx.stroke();
    }
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshBasicMaterial({
    map: tex,
    side: T.DoubleSide,
    alphaTest: 0.36,
    vertexColors: true,
    forceSinglePass: true,
  });
}
export function forestBuilder(rand, turf, soil, track, parent) {
  const fir = needles(rand);
  let positions = [],
    uv = [],
    colors = [],
    faces = [];
  function tree(x, y, z, h) {
    const tile = Math.floor(rand() * 4),
      theta = rand() * 0.95 - 0.48;
    const w = h * (0.175 + 0.12 * rand()),
      bend = (rand() - 0.5) * h * 0.16;
    const shade = 0.43 + rand() * 0.74;
    for (const angle of [theta, theta + Math.PI * 0.5]) {
      const dx = Math.cos(angle) * w,
        dz = Math.sin(angle) * w,
        b = positions.length / 3;
      for (const k of [0, 1])
        for (const s of [-1, 1]) {
          positions.push(x + s * dx + bend * k, y + h * k, z + s * dz);
          uv.push((tile + (s + 1) * 0.49 + 0.01) / 4, k);
          const light = shade * (k ? 1.35 : 0.27);
          colors.push(light * 0.96, light * 0.86, light);
        }
      faces.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
    }
  }
  function flush(g) {
    if (!positions.length) return;
    const geo = new T.BufferGeometry();
    for (const [name, data, n] of [
      ["position", positions, 3],
      ["color", colors, 3],
      ["uv", uv, 2],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(data, n));
    geo.setIndex(faces);
    geo.computeBoundingSphere();
    mesh(g, geo, fir);
    // Limit the second pass to the local silhouettes and the riverbed.
    for (const o of g.children)
      if ([fir, moss, shale, groves.foliage, groves.bark].includes(o.material))
        o.layers.enable(1);
    positions = [];
    colors = [];
    uv = [];
    faces = [];
  }
  // The channel bends beneath the route. Heights are measured from its
  // banks, leaving a clear path even when diving at full steering lock.
  const center = waterCenter,
    bed = waterLevel;
  function ground(x, d) {
    const timber = forest(d),
      r = Math.abs(x - center(d));
    const slope = Math.max(0, r - 4);
    const noise =
      Math.sin(0.44 * x + 0.06 * d) +
      Math.cos(0.19 * d + 0.2 * x) +
      Math.sin(0.36 * x + 0.55 * d) * 0.4;
    const ridge = Math.max(0, r - 24);
    return (
      bed(d) -
      1.9 +
      Math.min(slope, 22) * 0.29 +
      Math.min(1, slope * 0.16) * noise +
      ridge * (0.61 + timber * 0.24 + 0.18 * Math.sin(d * 0.044)) +
      Math.min(1, ridge / 46) * Math.max(0, height(d) + 68) * 0.76
    );
  }
  const moss = new T.MeshLambertMaterial({
    map: turf,
    normalMap: soil,
    normalScale: new T.Vector2(0.84, 0.84),
    color: 0x809678,
    side: T.DoubleSide,
  });
  moss.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: smoke() };
    shader.fragmentShader =
      "uniform sampler2D grain;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      vec2 p=vMapUv;
      float n=texture2D(grain,p*.089).r;
      vec3 detail=texture2D(map,p*3.17+n*.28).rgb;
      vec3 earth=mix(vec3(.062,.053,.045),vec3(.017,.072,.032),smoothstep(.35,.57,n));
      diffuseColor.rgb=mix(diffuseColor.rgb,earth,.36)*(.43+2.4*detail.g)*(.67+.78*n);
    `,
      );
  };
  // Low, irregular gravel bars conceal the junction between water and land.
  const cobble = new T.DodecahedronGeometry(1, 1);
  const pos = cobble.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const weight = 1 + 0.16 * Math.sin(5 * x + 3 * y) * Math.cos(6 * z - 4 * y);
    pos.setXYZ(i, x * weight, Math.tanh(y * 2.3) * weight, z * weight);
  }
  cobble.computeVertexNormals();
  const shale = new T.MeshLambertMaterial({
    map: turf,
    normalMap: soil,
    color: 0x95897c,
    flatShading: true,
  });
  const river = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const mirror = riverMirror(bed);
  // Retain a cheaper joint-based silhouette as the mirror fades out.
  const joints = Array.from({ length: 4 }, () => new T.Vector3());
  function pose(dragon) {
    dragon.head.getWorldPosition(joints[0]);
    dragon.tips[0].getWorldPosition(joints[1]);
    dragon.tips[1].getWorldPosition(joints[2]);
    dragon.fin.getWorldPosition(joints[3]);
  }
  const streamTime = { value: 0 };
  const jet = riverBreath(parent, streamTime);
  const rider = { value: new T.Vector3(0, 200, 0) };
  // The trunks stay rooted while the crowns bend in passing gusts.
  fir.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = streamTime;
    shader.uniforms.rider = rider;
    shader.vertexShader =
      "uniform float windTime; uniform vec3 rider;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float gust = sin(position.z*.087+windTime*1.44+position.x*.021);
      vec3 dp=position-rider;
      float arrival=smoothstep(-6.,12.,dp.z)*(1.-smoothstep(12.,68.,dp.z));
      float wash=arrival*exp(-.0029*dot(dp.xy,dp.xy));
      transformed.x+=uv.y*uv.y*wash*sign(dp.x)*1.32*cos(.114*dp.z-1.);
      transformed.z+=uv.y*wash*1.73;
      transformed.x+=uv.y*uv.y*(.115*gust+.066*sin(position.z*.29+windTime*3.));
    `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      vec3 light=mix(vec3(1.09,1.,.90),vec3(.41,.58,.81),cloud);
      diffuseColor.rgb*=light+bolt*vec3(.42,.86,1.5);
      float streak=pow(.5+.5*sin(sight.z*.068+sight.x*.078+sight.y*.037+cameraPosition.z*.068+cameraPosition.x*.078+cameraPosition.y*.037),5.);
      diffuseColor.rgb*=mix(vec3(.78,.88,.96),vec3(1.72,1.4,1.),streak*(1.-cloud));
    `,
    );
  };
  river.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, mirror.uniforms);
    Object.assign(shader.uniforms, jet.uniforms);
    shader.uniforms.track = track;
    shader.uniforms.tide = streamTime;
    shader.uniforms.chop = { value: smoke() };
    shader.uniforms.joints = { value: joints };
    shader.uniforms.rider = rider;
    shader.vertexShader =
      "varying vec3 flow;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
     #include <begin_vertex>
     flow=vec3((uv.x-.5)*30.,position.z,position.x);
   `,
      );
    shader.fragmentShader =
      `uniform vec4 strike[17], track[24];uniform float element, jetActive; uniform sampler2D pool; uniform mat4 reflectedView; uniform float reflectionWeight;
      uniform sampler2D chop; uniform float tide,discharge; uniform vec3 rider,joints[4],forks[2]; varying vec3 flow;
      float stroke(vec2 p,vec2 a,vec2 b,float w,float tip){
        vec2 d=b-a;
        float s=clamp(dot(p-a,d)/max(.001,dot(d,d)),0.,1.);
        vec2 delta=p-a-s*d;
        float radius=mix(w,tip,s);
        return 1.-smoothstep(.25,1.45,dot(delta,delta)/(radius*radius));
      }
      vec2 mirrorPoint(vec3 q,float level){
        float u=(cameraPosition.y-level)/max(.1,cameraPosition.y+q.y-2.*level);
        return mix(cameraPosition.xz,q.xz,clamp(u,.0,1.));
      }
      ` +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
    #include <color_fragment>
    float x=flow.x,z=flow.y+tide*1.8;
    vec2 stream=vec2(flow.z*.104,flow.y*.116+tide*.135);
    float curl=texture2D(chop,stream*.39).r;
    float crest=texture2D(chop,stream*vec2(.73,1.8)+curl*.36).r;
    float wave=texture2D(chop,stream*vec2(2.13,3.15)-vec2(.11*tide,.21*tide)+crest*.47).r;
    z+=curl*2.1+.44*crest;
    vec2 flowUV=vec2(flow.z*.54,flow.y*.69);
    vec2 cell=floor(flowUV);
    float eddy=fract(sin(dot(cell,vec2(73.51,12.47)))*2456.32);
    float swirl=sin(2.7*x+z*.98+sin(.7*z-3.*x)*1.6)+.51*cos(9.*x+z*3.7);
    float a=sin(.8*x+sin(z*.97)+sin(2.8*z))+2.*(crest-.5);
    float b=sin(.63*x+z*4.7+a*3.1)+(wave-.5)*4.1;
    float g=sin(x*.9+z*.16+a*.68);
    float edge=smoothstep(2.3,10.,abs(x)+.9*a+.38*b+1.4*g);
    float scatter=smoothstep(.2,2.,b)*(.25+.75*g*g);
    vec3 water=mix(vec3(.045,.147,.188),vec3(.008,.048,.045),edge);
    water+=vec3(.079,.14,.19)*scatter*(1.-edge);
    water+=vec3(.32,.204,.083)*pow(scatter,4.)*(1.-edge)*max(0.,1.-abs(x-1.6)*.24);
    // Sun glints and the dark silhouette of the wooded banks. The
    // pressure trough opens into two diverging foamy ridges downstream.
    float trail=flow.y-rider.z;
    float lateral=flow.z-rider.x;
    float altitude=rider.y+132.-1.75*cos(flow.y*.0048);
    float push=(1.-smoothstep(8.,20.,altitude))*smoothstep(-4.,5.,trail)*(1.-smoothstep(8.,33.,trail));
    float bow=abs(lateral+.21*b+.33*swirl)-1.55-max(0.,trail)*.36;
    float foam=exp(-.65*bow*bow)*push*smoothstep(-1.08,1.67,.5*b+.7*a+.79*swirl)*(.43+.45*eddy);
    // Trace the fin through the bent channel, keeping foam attached to
    // its original contact point after a bank or a pull-up.
    float waveFront=0.;
    if(flow.y>=track[0].y && flow.y<track[23].y && track[0].z>tide-.55){
      for(int j=0;j<23;j++){
        vec4 start=track[j],end=track[j+1];
        if(flow.y<start.y||flow.y>=end.y) continue;
        vec4 contact=mix(start,end,(flow.y-start.y)/max(.0001,end.y-start.y));
        float age=max(.0,tide-contact.z);
        float force=contact.w*(1.-smoothstep(.21,.51,age));
        float fromFin=abs(flow.z-contact.x+.095*swirl+.12*b);
        float front=fromFin-.31-13.7*age;
        float middle=exp(-fromFin*fromFin/(.24+age*6.));
        waveFront=force*(exp(-1.72*front*front)+.39*middle);
        float bubble=smoothstep(.33,.68,wave+.11*swirl+.18*eddy);
        foam=max(foam,clamp(waveFront*(.56+.74*bubble)+.71*middle*force*bubble,0.,1.));
        b+=waveFront*1.17*sin(front*6.3);
        break;
      }
    }
    float reflectivity=1.-smoothstep(0.,12.,abs(x)+b+.87*sin(x*4.+a));
    vec3 reflection=mix(vec3(.021,.056,.048),mix(vec3(.32,.51,.64),vec3(.109,.19,.32),cloud),reflectivity);
    float fresnel=pow(1.-clamp(abs(normalize(sight).y),0.,1.),3.);
    water=mix(water,reflection,.14+.41*fresnel+.11*g+.2*(wave-.5));
    if(reflectionWeight>0.){
      vec4 clip=reflectedView*vec4(flow.z,rider.y-altitude,flow.y,1.);
      vec2 uv=.5+.5*clip.xy/max(.01,clip.w);
      vec2 ripple=vec2(.0028*(swirl+.47*a),.008*b+.0053*g);
      ripple*=.55+.63*edge+.84*foam+.25*push;
      vec3 image=.72*texture2D(pool,uv+ripple).rgb+.28*texture2D(pool,uv+.35*ripple).rgb;
      vec2 bounds=min(uv,1.-uv);
      float weight=reflectionWeight*smoothstep(0.,.02,min(bounds.x,bounds.y));
      water=mix(water,image*vec3(.89,.99,1.)+vec3(.006,.024,.028),weight*(.63+.31*fresnel));
    }
    float bank=abs(x)+.89*swirl+2.*(crest-.51);
    water*=1.-.58*smoothstep(4.7,10.2,bank);
    float shingle=texture2D(chop,stream*4.9+vec2(0.,-.6615*tide)).r;
    water+=vec3(.038,.043,.024)*smoothstep(.4,.68,shingle)*smoothstep(5.,8.4,bank);
    float foamEdge=smoothstep(6.3,9.6,abs(x)+swirl+.86*g);
    float whitecap=smoothstep(.59,.79,wave+.21*crest);
    float torrent=max(exp(-.012*pow(abs(flow.y+723.),2.))*step(x,0.),
      max(exp(-.012*pow(abs(flow.y+792.),2.)),exp(-.012*pow(abs(flow.y+1459.),2.)))*step(0.,x));
    water=mix(water,vec3(.59,.79,.84),clamp((.24+torrent)*foamEdge*(.16+.77*whitecap+.18*swirl),0.,.92));
    water+=vec3(.92,.81,.61)*pow(clamp(.5*b,0.,1.1),12.)*(.18+.72*eddy)*reflectivity;
    water*=1.-.51*push*exp(-.035*lateral*lateral);
    if(reflectionWeight<1. && altitude<31.&&trail>-9.&&trail<26.){
       float level=rider.y-altitude;
       vec2 sampleP=vec2(flow.z,flow.y)+vec2(.22*swirl+.39*a,.43*b+.37*g);
       vec2 center=mirrorPoint(rider,level);
       float size=clamp(1.-(cameraPosition.y-level)/max(.5,cameraPosition.y+altitude-level),.23,.77);
       vec2 u=mirrorPoint(joints[0],level),v=mirrorPoint(joints[3],level);
       float shade=max(stroke(sampleP,u,center,.34,.85),stroke(sampleP,center,v,.68,.19));
       for(int i=1;i<=2;i++){
          vec2 end=mirrorPoint(joints[i],level);
          float silk=stroke(sampleP,center,end,size*2.96,.19);
          shade=max(shade,silk*.79);
       }
       float strength=(1.-smoothstep(14.,31.,altitude))*(.67+.24*swirl);
       water=mix(water,vec3(.032,.029,.038),shade*strength*(1.-reflectionWeight));
       vec3 ray=normalize(sight);
       vec3 reflected=reflect(ray,normalize(vec3(.047*a,1.,.036*b)));
       vec3 glint=horizon(reflected);
       water+=(1.-reflectionWeight)*glint*(.052+.24*pow(1.-abs(ray.y),4.))*reflectivity;
    }
    // Project the two channels into the river, broken up by the same ripples
    // as the silhouette. Restrict this cost to the low crossing.
    if(discharge>0. && altitude<40. && abs(trail)<50.){
       float level=rider.y-altitude;
       vec2 probe=flow.zy+vec2(.33*swirl+.27*b,.29*g+.32*a);
       for(int i=0;i<2;i++){
          vec3 fork=forks[i];
          vec2 foot=mirrorPoint(vec3(fork.x,level,fork.z),level);
          vec2 bend=mirrorPoint(fork,level);
          vec2 crown=mirrorPoint(fork+vec3((.5-float(i))*19.,19.,0.),level);
          float glare=max(stroke(probe,foot,bend,1.9,1.15),stroke(probe,bend,crown,1.15,.35));
          float core=max(stroke(probe,foot,bend,.33,.18),stroke(probe,bend,crown,.18,.075));
          water+=discharge*(.21+.79*eddy)*vec3(.24,.64,1.)*(glare+3.*core);
       }
    }
    float bodyShade=exp(-lateral*lateral*.28-trail*trail*.032);
    float wingShade=exp(-lateral*lateral*.014-(trail-.72)* (trail-.72)*.23);
    water*=1.-.45*max(bodyShade,wingShade)*(1.-smoothstep(11.,28.,altitude));
    water=mix(water,vec3(.53,.75,.82),foam);
    water+=vec3(.13,.17,.22)*waveFront*(.26+.79*eddy);
    water+=vec3(.18,.27,.3)*pow(max(0.,.5*b),4.)*smoothstep(6.,9.,abs(x))*.57;
    ${surfaceReaction}
    diffuseColor.rgb=water;
   `,
      );
  };
  const groves = maples(ground, streamTime, rider);
  const drift = leafDrift(streamTime, rider);
  const undergrowth = riverbanks(
    ground,
    bed,
    center,
    shale,
    cobble,
    streamTime,
  );
  function gorge(g, z) {
    if (z < 0) return;
    const length = 85;
    if (forest(z + 42) > 0.32) {
      undergrowth(g, z);
      groves.plant(g, z);
      drift(g, z, ground);
      for (let i = 0; i < 143; i++) {
        const d = z + ((i + 0.45 * Math.sin(i * 13)) * length) / 143;
        const sign = i % 2 ? 1 : -1;
        const x =
          center(d) +
          sign * (10.1 + 1.81 * Math.sin(0.23 * d) + 1.45 * Math.cos(i * 2.65));
        const r = 0.37 + 0.69 * (1 + Math.cos(i * 7.87)) ** 1.12;
        const y = ground(x, d);
        const b = mesh(
          g,
          cobble,
          shale,
          [x, Math.max(bed(d) - 0.36, y - 0.32), -d],
          [0.18 * Math.cos(i), i, 0.28 * Math.sin(d)],
        );
        b.scale.set(r * 0.77, r * 0.37, r * 1.21);
      }
    }
    const terrain = surface(54, 48, (u, v) => {
      const d = z + length * v,
        x =
          center(d) +
          Math.sign(u - 0.5) * Math.pow(Math.abs(u * 2 - 1), 1.5) * 83;
      return [x, ground(x, d), -d];
    });
    const tex = terrain.attributes.uv;
    for (let i = 0; i < tex.count; i++)
      tex.setXY(
        i,
        terrain.attributes.position.getX(i) * 0.123,
        terrain.attributes.position.getZ(i) * 0.123,
      );
    mesh(g, terrain, moss);
    mesh(
      g,
      surface(5, 64, (u, v) => {
        const d = z + length * v;
        return [
          center(d) + (u - 0.5) * 30,
          bed(d) + 0.029 * Math.sin(d * 3.25 + u * 19),
          -d,
        ];
      }),
      river,
    );
    for (let i = 0; i < 850; i++) {
      const d = z + rand() * length,
        timber = forest(d),
        s = rand() < 0.5 ? -1 : 1;
      const r = 7 + rand() * 58,
        x = center(d) + s * r;
      if (rand() > 0.18 + 0.81 * timber || ground(x, d) < bed(d) - 0.24)
        continue;
      const room = Math.abs(x - east(d)),
        high = room > 25 && timber > 0.68;
      const h = high ? 13 + rand() * 17 : 3 + rand() * 9;
      // Keep the low, banked flight envelope free of tall crowns.
      const ceiling = height(d) - ground(x, d) - 8;
      const crown =
        room < 23 && timber > 0.72 ? Math.max(1.2, Math.min(h, ceiling)) : h;
      if (crown < 3.1) {
        // Keep scrub below the dive envelope. Consume the same tree seed
        // sequence so changing undergrowth never moves the next cliff.
        for (let j = 0; j < 5; j++) rand();
        continue;
      }
      tree(x, ground(x, d) - 0.98, -d, crown);
    }
  }
  return {
    jet,
    reflect: mirror.reflect,
    tree,
    flush,
    gorge,
    streamTime,
    rider,
    pose,
  };
}
