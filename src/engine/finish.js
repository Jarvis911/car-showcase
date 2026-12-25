// Millimetre-scale finishes stay attached to moving components. Use the
// screen footprint to roll off the fine detail before it starts to alias.
export const finishGLSL = `
varying vec2 braidUV;
float pore(vec3 p){
 p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float machineFinish(vec3 p,float kind,float visibility,inout vec3 base,inout float rough){
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 float fine=1.-smoothstep(.055,.27,footprint);
 float mid=1.-smoothstep(.26,1.1,footprint);
 float grit=pore(floor(p*3.6))-.5;
 float sand=pore(floor(p*1.53))-.5;
 float stipple=grit*fine+sand*mid;
 float bloom=sin(p.x*.061+p.z*.039+1.4*sin(p.y*.08))*sin(p.y*.055+p.z*.086);
 float stain=sin(p.z*.037+p.y*.055+sin(p.x*.04)*1.8);
 float recess=smoothstep(.06,.82,1.-visibility);
 float oil=smoothstep(.08,.91,.6*stain+.35*bloom+.32*recess)*recess;
 float height=.006*stipple;
 float detail=stipple*.066;
 if(kind==1.){
   // A few thumb-sized deposits break up the reflections on polished metal.
   vec3 cell=floor((p+23.)/54.);
   float touch=smoothstep(.79,.96,pore(cell+8.7));
   vec3 q=mod(p+23.,54.)-27.;
   vec2 u=vec2(q.x+.5*q.y,q.z-.4*q.y)*vec2(.87,1.06);
   float zone=(1.-smoothstep(4.,10.,length(u)))*(1.-smoothstep(12.,23.,length(q)));
   float printOil=touch*zone*(.52+.38*fine*sin(13.*length(u+vec2(.8*sin(.58*u.y),.18*u.x)))+.23*stipple);
   rough+=.17*printOil;
   base*=1.-.13*printOil;
   float tool=sin(p.y*23.+.2*sin(p.x)+.13*p.z)*.43+sin(17.3*length(p.xy))*.57;
   float scratch=pow(max(0.,sin(p.x*8.7+p.z*.9+p.y*.17)),28.)*max(0.,bloom);
   detail+=fine*(tool*.135+scratch*.39);
   height+=fine*(.0022*tool-.006*scratch);
 }else if(kind==2.){
   vec3 temper=mix(vec3(.49,.56,.85),vec3(.96,.68,.53),smoothstep(-.95,.07,stain));
   temper=mix(temper,vec3(1.18,.96,.75),smoothstep(-.07,.62,stain));
   base*=mix(vec3(1.),temper,.76);
   detail+=bloom*.076;
   height+=.003*sin(p.z*26.)*fine;
 }else if(kind==3.){
   vec2 st=vec2(p.x+p.y*.5+p.z,p.z-p.x+p.y*.5)*.83;
   float twill=step(2.,mod(floor(st.x)+floor(st.y),4.));
   float uv=mix(st.x,st.y,twill);
   float yarn=sin(fract(uv)*3.14159);
   detail+=mid*(yarn*.32+.22*twill-.22)+fine*.1*sin(uv*41.);
   height+=mid*.019*yarn;
 }else if(kind==4.){
   float oxide=smoothstep(.15,.85,.36*stain+.45*recess+.35*stipple+.21*bloom);
   base=mix(base,base*vec3(.83,.79,.72),oxide);
   rough+=.12*oxide;
   detail+=.22*stipple+.056*bloom;
   height+=.036*stipple;
 }else if(kind==5.){
   detail+=.105*stipple;
   height+=.011*stipple;
   if(braidUV.x>.5){
     vec2 yarns=vec2(.74*braidUV.x+braidUV.y,.74*braidUV.x-braidUV.y);
     float over=mod(floor(yarns.x)+floor(yarns.y),2.);
     float strand=mix(yarns.x,yarns.y,over);
     float cord=sin(fract(strand)*3.14159);
     float turn=fract(braidUV.x/16.-braidUV.y*.5);
     float seam=1.-smoothstep(.0,.065,abs(turn-.5));
     detail+=mid*(.55*(cord-.52)+.16*(over-.5)-.27*seam)+fine*.13*sin(37.7*strand);
     height+=mid*(.055*cord-.037*seam);
     base*=1.48;
     rough+=.13;
   }
 }
 base*=1.+detail+.029*bloom;
 base=mix(base,base*vec3(.57,.46,.36),oil*.61);
 rough=clamp(rough+.47*detail+.03*bloom-.133*oil,.105,.94);
 return height;
}
// Surface gradient bump mapping in view space. Coordinates are independent
// of UV seams and do not require per-mesh tangent buffers.
vec3 toolingNormal(vec3 n,vec3 view,float h){
 vec3 dx=dFdx(view),dy=dFdy(view),r=cross(dy,n),s=cross(n,dx);
 float det=dot(dx,r);
 vec3 slope=(dFdx(h)*r+dFdy(h)*s)*sign(det)/max(abs(det),1.e-11);
 return normalize(n-slope*min(1.,.29/max(.0001,length(slope))));
}`;
