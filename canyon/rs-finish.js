import * as T from "three";
import { gtSilver } from "../src/rs-model.js";
import { canyonLight, survey } from "./reflections.js";

function rearPlate() {
  const plate = document.createElement("canvas");
  plate.width = 512;
  plate.height = 128;
  const ctx = plate.getContext("2d");
  ctx.fillStyle = "#101014";
  ctx.fillRect(0, 0, 512, 128);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#efeff0";
  ctx.font = "italic 700 74px Arial, sans-serif";
  ctx.fillText("911 GT3 RS", 256, 68, 428);
  for (const x of [17, 495]) {
    ctx.fillStyle = "#76777a";
    ctx.beginPath();
    ctx.arc(x, 64, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#191a1b";
    ctx.fillRect(x - 3, 63, 6, 2);
  }
  const texture = new T.CanvasTexture(plate);
  texture.anisotropy = 4;
  return texture;
}

// M and P numbers refer to the materials and mesh names in the garage GLB.
// Work in the canyon's scene-referred palette. Post processing is shared with
// the other cars, so bloom and grading happen once, after the river pass.
const surface =
  canyonLight +
  `
uniform vec3 silver;
uniform sampler2D carbon, grille, crest, stripe, plate;
uniform float stopLight, boost;

float doorInk(vec3 p) {
  vec2 mark=vec2(.5-sign(p.x)*(p.z+.008)/1.49,(p.y-.263)/.163);
  if(abs(p.x)<.79 || any(lessThan(mark,vec2(0.)))||any(greaterThan(mark,vec2(1.))))return 0.;
  vec4 a=texture2D(stripe,mark);
  return a.a*mix(1.-a.r,a.r,step(.594,mark.y));
}
vec3 lightGuide(vec3 p) {
  float side=abs(p.x);
  float arc=.763-.031*pow(side,6.);
  float edge=max(.001,fwidth(p.y)*.48);
  float bar=1.-smoothstep(.0028,.006+edge,abs(p.y-arc));
  float diode=smoothstep(.435,.487,side)*smoothstep(.701,.706,p.y)*(1.-smoothstep(.715,.724,p.y));
  float stripe=.94+.06*cos(745.*p.x);
  float halo=exp(-abs(p.y-arc)*73.);
  float sweep=step(.678,side)*smoothstep(.721,.742,p.y)*pow(.5+.5*sin(370.*p.x+169.*p.y),4.);
  float red=.18*halo+.86*bar*stripe+.69*diode+.19*sweep;
  return vec3(1.,.016,.01)*(.057+red)+vec3(2.45,.19,.058)*stopLight*(bar+1.18*diode+.62*halo+.43*sweep);
}
void main() {
  if(mirror&&wp.y<0.)discard;
  int m=int(vCol.y+.5);
  int id=int(vCol.z+.5);
  if(id==1||id==222||id==225)m=0;
  if(id==10)m=1;
  if(id==27)m=2;

  vec3 v=normalize(eye-wp);
  vec3 n=normalize(wn);
  if(dot(n,v)<0.)n=-n;
  vec3 r=reflect(-v,n);
  float edge=pow(1.-clamp(dot(n,v),0.,1.),4.);
  float ao=mix(1.,vCol.x,level(5.));
  float polish=level(4.), day=level(6.);
  float fresnel=level(10.)*edge;
  float shadow=visibility(wp,n);
  float glint=max(0.,dot(r,sun));
  float direct=max(0.,dot(n,sun))*shadow;
  vec3 key=mix(vec3(1.),vec3(1.,.79,.53),day);
  vec3 fill=mix(vec3(.65),mix(vec3(.43,.35,.32),vec3(.66,.695,.74),.5+.5*n.y),day);
  vec3 irradiance=fill+direct*key*1.21;
  vec3 env=environmentLight(r,m==1?1.15:.72);
  vec3 c=vec3(.094,.095,.103)*irradiance;
  float alpha=1.;

  if(m==1) {
    vec3 base=silver*irradiance;
    float ink=doorInk(vLocal)*level(2.);
    // Neutral aluminium below a smooth dielectric coat. The broad flake lobe
    // stays visible under the narrow warm highlight, even at grazing angles.
    float flake=noise3(vLocal*218.)-.5;
    float broad=pow(glint,31.)*.48;
    float clear=pow(glint,520.)*1.65;
    vec3 reflections=mix(env,vec3(dot(env,vec3(.28,.55,.17))),.58);
    vec3 paint=silver*(fill*.55+.45*direct*key)+reflections*(.53+.19*edge);
    paint*=mix(.9,1.1,smoothstep(-.14,.22,n.y));
    paint+=key*(broad+clear)*shadow+env*.31*fresnel;
    paint+=.023*flake*(.3+direct);
    paint=mix(paint,irradiance*.043+env*(.064+fresnel*.29),ink);
    // Fine dry sediment collects along the rocker panels and washes off
    // at the river crossing. Keep the original silver hue on the shoulders.
    float skirt=(1.-smoothstep(.16,.51,vLocal.y))*(1.-road.w);
    paint=mix(paint,vec3(.51,.306,.176)*irradiance,skirt*.19*noise3(vLocal*53.));
    c=mix(base,paint,polish);
    if(vLocal.z>1.75) c+=vec3(.25,.004,.001)*stopLight*exp(-abs(vLocal.y-.71)*26.);
  } else if (id==205) {
    c=vec3(.074,.018,.024)+env*(.085+.51*fresnel)+key*pow(glint,255.)*shadow;
    c+=mix(vec3(.52,.014,.008),lightGuide(vLocal),polish);
  } else if (id==25) {
    c=vec3(.39,.011,.008)*(.69+.35*direct+.07*sin(vLocal.x*733.)) + env*(.071+.22*edge);
  } else if(m==44 || m==45 || m==6 || m==43 || m==71 || m==75) {
    float highlight=pow(glint,405.)*shadow;
    c=vec3(.034,.041,.057)*irradiance+polish*(env*(.17+.67*edge)+key*highlight*1.8);
    alpha=m==44?.89:(m==6?.46:.087);
    if(id==220||id==221||id==168) alpha=.2;
    if(id==143){
      float heater=abs(fract(vLocal.z*25.)-.5);
      c+=vec3(.058,.037,.022)*(1.-smoothstep(.01,.038,heater))*(1.-smoothstep(.002,.027,fwidth(vLocal.z)));
    }
  } else if(id==0||id==1||id==4) {
    // Wrap the carbon sheet around the wing endplates as well as the foil.
    vec3 weights=pow(abs(n),vec3(5.));
    weights/=max(dot(weights,vec3(1.)),.001);
    vec3 p=vLocal/.092;
    float twill=dot(weights,vec3(texture2D(carbon,p.zy).r,texture2D(carbon,p.xz).r,texture2D(carbon,p.xy).r));
    c=(.135+.35*twill)*irradiance + polish*(env*(.135+fresnel*.41)+key*pow(glint,205.)*shadow);
  } else if(m==3||m==10||m==17) {
    float weave=pow(texture2D(carbon,st).r,.455);
    c=(.061+.29*weave)*irradiance;
    c+=polish*(env*(.101+fresnel*.39)+key*pow(glint,195.)*shadow*.89);
  } else if(m==4) {
    if(texture2D(grille,st).a<.42)discard;
    c=vec3(.087)*irradiance;
  } else if(m==5) {
    c=pow(texture2D(crest,st).rgb,vec3(.455))*irradiance;
  } else if(m==91){
    c=texture2D(plate,st).rgb*(.82+.17*direct);
  } else if(id==78||id==123||id==79||id==122||id==80) {
    // Dark bores and a heat-stained titanium lip on the original pipes.
    float lip=smoothstep(2.218,2.249,vLocal.z-.35*(vLocal.y-.276));
    c=mix(vec3(.021,.02,.022),irradiance*vec3(.19,.18,.17)+env*.72,lip);
    c+=vec3(.96,.214,.056)*boost*level(12.);
  } else if(id==214||id==218||id==36||m==77) {
    c=vec3(.97,1.02,1.09)*(.7+.62*polish)+env*.11;
  } else if(id==24) {
    c=vec3(.112,.116,.127)*irradiance + polish*env*(.092+fresnel*.24);
    c+=vec3(.12,.038,.01)*boost*exp(-6.*abs(vLocal.x))*level(12.);
    c+=vec3(.064,.03,.01)*noise3(vLocal*61.)*(1.-road.w);
    if(abs(vLocal.x)<.221&&vLocal.y<.56&&vLocal.y>.39)c+=.054;
  } else if(m==84) {
    float grain=noise3(vLocal*88.);
    float radius=length(vLocal.yz);
    float tread=smoothstep(.295,.348,radius);
    c=vec3(.118,.116,.12)*irradiance*(.89+.2*grain);
    c+=level(2.)*tread*(vec3(.092,.055,.029)*grain*(1.-road.w)+.1*road.w*env);
    c+=.026*pow(glint,9.)*shadow;
  } else if(m==87||m==39||m==49||m==56||m==79||m==81||m==72||m==73||m==9) {
    c=vec3(.67,.028,.061)*irradiance+env*(.06+.21*fresnel);
  } else if(m==2||m==8||m==15||m==26||m==64||m==76||m==77||m==85||m==86) {
    c=vec3(.53,.53,.54)*irradiance;
    c=mix(c,c*.24+env*.83+key*pow(glint,148.)*shadow,polish);
    if(id==27)c=(c+.53)/max(.41,ao);
  } else {
    float forged=float(m==27||m==28);
    c=(vec3(.092,.095,.106)+.036*forged)*irradiance;
    c+=polish*(env*(.074+.135*forged+.32*fresnel)+key*pow(glint,118.)*shadow*.72);
  }
  c*=ao;
  if(level(2.)<.5){
    vec3 solid=m==1?silver:vec3(.17,.18,.2);
    c=solid*(.7+.47*max(0.,dot(n,sun)));
    if(id==205)c=vec3(.77,.035,.008);
  }
  gl_FragColor=vec4(atmosphere(c,wp),alpha);
}`;

export function finishes(renderer, land, light, model, mark) {
  const road = { value: new T.Vector4() };
  const map = (id) => ({ value: model.getObjectByName("P" + id).material.map });
  const uniforms = {
    ...survey(renderer, land, light.U.sun),
    road,
    silver: { value: new T.Color(gtSilver).convertLinearToSRGB() },
    carbon: map(3),
    grille: map(8),
    crest: map(9),
    stripe: { value: mark },
    plate: { value: rearPlate() },
  };
  return {
    finish: light.mat(surface, { side: T.DoubleSide }, uniforms),
    glass: light.mat(
      surface,
      {
        side: T.DoubleSide,
        transparent: true,
        forceSinglePass: true,
        depthWrite: false,
      },
      uniforms,
    ),
    road,
  };
}
