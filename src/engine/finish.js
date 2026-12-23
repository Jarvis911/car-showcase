// Object-space finish, in millimetres. Fade machining marks smaller than
// one display pixel to keep close-up details from shimmering when orbiting.
export const finishGLSL = `
void machineFinish(in vec3 p,in float type,inout vec3 base,inout float roughness) {
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float fine=1.-smoothstep(.08,.42,footprint);
  float medium=1.-smoothstep(.4,1.45,footprint);
  float radial=sin(length(p.xy)*14.1+sin(p.z*.2));
  float brush=sin(19.*p.y+.1*sin(p.z))*.45+sin(35.1*p.y)*.28+radial*.27;
  float gritNoise=fract(sin(dot(floor(p*1.8),vec3(9.134,17.692,26.712)))*3651.21)-.5;
  if(type==1.){
    base*=1.+brush*fine*.135;
    roughness+=.092*brush*fine;
  }else if(type==2.){
    float stain=sin(p.z*.043+p.y*.07+sin(p.x*.061)*1.5);
    vec3 oxide=mix(vec3(.58,.59,.79),vec3(1.16,.82,.51),smoothstep(-1.,.74,stain));
    base*=mix(vec3(1.),oxide,.65);
    roughness+=.041*stain+.07*fine*brush;
  }else if(type==3.){
    vec2 st=vec2(p.x+p.z,p.z-p.x)*1.9;
    float twill=step(1.,mod(floor(st.x)+floor(st.y),4.));
    float yarn=sin(mix(st.x,st.y,twill)*3.14159);
    base*=1.+(.3*yarn+.18*twill)*medium;
    roughness+=yarn*medium*.11;
  }else if(type==4.){
    base*=1.+gritNoise*.27*medium;
    roughness+=.2*gritNoise*medium;
  }
  roughness=clamp(roughness,.11,.98);
}`;
