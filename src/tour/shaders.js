// Distances are expressed relative to the car to retain precision as a
// manual run accumulates kilometres. Positive station points down -Z.
export const turn = `
 uniform vec4 arc,bend;
 float curve(float z){
   return dot(sin(arc.xy-z*bend.zw),bend.xy)-arc.z+arc.w*z;
 }`;
export const lighting = `
 uniform vec3 air,ambient,keyLight,accent,practical;
 uniform vec4 weather,skyArea;
 uniform float clock,travel,skyTurn;
 uniform bool baking;
 uniform sampler2D horizon, dust;
 #define Miami (weather.x<.5)
 #define Neon (weather.x==1.)
 #define China (weather.x==2.)
 #define Japan (weather.x>2.5)
 #define Night (weather.y)
 #define Wet (weather.z)
 #define Edge (weather.w)
 float sat(float a){return clamp(a,0.,1.);}
 float hash21(vec2 p) {
    vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));
    v+=dot(v,v.yzx+19.19);
    return fract((v.x+v.y)*v.z);
 }
 float bar(float v,float r,float aa){
    return 1.-smoothstep(max(0.,r-aa),r+aa,abs(v));
 }
 vec3 linearRGB(vec3 c) {return pow(max(vec3(0.),c),vec3(2.2));}
 vec3 dawn(vec3 ray){
    float yaw=atan(ray.x,-ray.z)+skyTurn;
    // The panoramic sky occupies the forward field. Wrap around to a
    // different stretch of shoreline for the camera tracking in front.
    yaw=mod(yaw+3.141593,6.283186)-3.141593;
    float angle=abs(yaw);
    float side=sign(yaw);
    float u=angle/skyArea.z;
    if(u>.39)u=.39+.105*tanh((u-.39)/.105);
    float h=asin(clamp(ray.y,-1.,1.));
    float v=(h-.008)*(2.5/skyArea.z)+skyArea.x;
    float q=clamp(v,.006,.996);
    vec3 tex=texture2D(horizon,vec2(.5+side*u,q)).rgb;
    // Keep a finite angular scale at the rear. Sample the opposite shore
    // instead of stretching the sun, moon or summit across the meridian.
    if(angle>1.06){
      float rear=side*(3.141593-angle);
      float other=.211+rear*.72/skyArea.z;
      other=.014+abs(other-.014);
      if(other>.357)other=.357+.058*tanh((other-.357)/.058);
      vec3 coast=texture2D(horizon,vec2(other,q)).rgb;
      tex=mix(tex,coast,smoothstep(1.06,1.94,angle));
    }
    vec3 top=texture2D(horizon,vec2(.54,.995)).rgb;
    tex=mix(tex,top,smoothstep(.87,1.48,v));
    vec3 c=linearRGB(tex);
    if(Miami) {
      vec2 delta=vec2(yaw-.096, h-.065);
      float radius=length(delta);
      float sun=exp(-10.2*radius);
      c*=vec3(1.12,1.03,1.07);
      c+=vec3(1.,.58,.19)*(sun*.49+4.9*exp(-radius*41.)+6.7*bar(radius,.024,.002));
      c+=vec3(1.,.137,.011)*.47*exp(-abs(delta.y)*152.)*sun;
    } else if(Neon)c*=1.12+1.5*smoothstep(.77,1.,max(tex.r,tex.g));
    else if(China)c*=1.03+2.04*smoothstep(.83,1.,tex.r);
    else c*=vec3(1.10,1.02,1.);
    return c;
 }
 vec3 aerial(vec3 c,vec3 p){
   if(baking)return c;
   float d=length(p-cameraPosition);
   vec3 haze=air;
   float sun=Miami ? exp(-length(vec2(p.x-(.096-skyTurn)*d,p.y-d*.062))*.031)*step(p.z,.0):0.;
   haze+=sun*vec3(.31,.105,.004);
   float density=Neon?.00305:(Japan?.00262:.0021);
   float transmission=exp(-d*d*.000016-density*d);
   vec3 rgb=mix(linearRGB(haze)*mix(.84,.49,Night),c,transmission);
   float fade=smoothstep(174.,252.,abs(p.z));
   if(fade>.0001)rgb=mix(rgb,dawn(normalize(p-cameraPosition)),fade);
   return rgb;
 }`;

export const avenueVertex =
  turn +
  `
 attribute vec4 paint;
 varying vec3 p,local,base;
 varying vec2 st;
 flat varying float style;
 uniform float travel,clock;
 void main(){
  base=paint.rgb/255.;style=paint.a;st=uv;
  vec4 v=vec4(position,1.);
  #ifdef USE_INSTANCING
    v=instanceMatrix*v;
  #endif
  p=(modelMatrix*v).xyz;
  local=vec3(p.x,p.y,travel-p.z);
  if(style==13.){
    float phase=clock*1.25663706+local.z*.327249+local.x*.42;
    float sway=(st.y-.503)*2.;
    p.x+=sway*sway*(.096*sin(phase)+.046*sin(phase*2.+local.x*.24));
    p.y+=sway*sway*.066*cos(phase*2.);
  }
  p.x+=curve(p.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
export const avenueFragment =
  lighting +
  `
 varying vec3 p,local,base;
 varying vec2 st;
 flat varying float style;
 uniform sampler2D letters,leaf,ads,sakura;
 vec3 hotelWindows(vec3 n,vec3 v,float size,bool room){
   // Window divisions in metres, with parallax behind the spandrel and
   // depth-dependent mullion widths to avoid distant crawling.
   vec2 face=st/vec2(size,room?3.08:3.47);
   vec2 cell=floor(face);
   vec2 f=fract(face);
   vec2 border=min(f,1.-f);
   vec2 w=max(fwidth(face),vec2(.0005));
   float seed=hash21(cell+floor(base.rb*91.));
   float frame=smoothstep(.009,.024+w.x*.54,border.x)*smoothstep(.008,.042+w.y*.48,border.y);
   float interior=frame*smoothstep(.022,.105,border.y);
   float spandrel=bar(f.y-.075,.082,w.y*.44);
   vec2 across=vec2(dot(v.xz,vec2(n.z,-n.x)),v.y);
   vec2 shift=across*.22/max(.26,abs(dot(n,v)));
   vec2 parallax=f+shift;
   float mullion=smoothstep(.026,.09,abs(fract(parallax.x*.71+seed)-.5));
   float floorShadow=smoothstep(.08,.18+seed*.28,parallax.y);
   float blinds=.5+.5*sin(f.y*92.);
   float fins=1.-smoothstep(.003,.008+w.x,abs(fract(face.x*2.)-.5));
   float slit=bar(parallax.y-.83,.012,.009+w.y);
   float lit=smoothstep(room?.27:.71,room?.44:.89,seed);
   vec3 roomLight=mix(vec3(1.,.599,.266),vec3(.59,.79,1.),step(.89,seed));
   if(Neon)roomLight=mix(mix(accent,practical,step(.84,seed)),roomLight,.17);
   vec3 q=reflect(v,n);
   q.y=abs(q.y)*.84+.01*seed;
   vec3 r=dawn(normalize(q));
   vec3 glazing=base*(.39+.23*seed)+mix(vec3(.021),r,.44)*(1.-.61*lit);
   vec3 inside=roomLight*(.35+.46*mullion+.2*blinds+.44*floorShadow+slit*.87)*lit;
   float facing=sat(abs(dot(v,n)));
   glazing+=inside*(room?.9:.52)*(Neon?1.19:1.);
   glazing+=pow(1.-facing,3.)*(ambient*.28+.04);
   vec3 outColor=mix(base*.25,glazing,interior);
   outColor=mix(outColor,base*.41,spandrel*.67);
   outColor*=1.-fins*.37;
   if(room)outColor+=vec3(1.,.65,.37)*bar(f.y-.91,.013,w.y)*frame*.8;
   return outColor;
 }
 void main(){
  vec3 v=normalize(p-cameraPosition);
  vec3 faceNormal=cross(dFdx(p),dFdy(p));
  vec3 n=faceNormal*inversesqrt(max(dot(faceNormal,faceNormal),1e-18));
  if(dot(n,v)>0.)n=-n;
  vec2 grid=local.xz+vec2(local.y*.51,-local.y*.77);
  vec3 noise=texture2D(dust,grid*.043).rgb;
  float cloud=noise.g;
  vec3 sun=normalize(vec3(Japan?-.86:.19,.34,-.95));
  float ndl=sat(dot(n,sun));
  float up=sat(n.y);
  float side=.48+.48*abs(n.z);
  float feet=smoothstep(-.24,2.7,local.y);
  float lamps=.5+.5*cos(local.z*.523599);
  float pool=exp(-max(.0,abs(local.x)-Edge-2.)*.141)*exp(-max(.0,p.y-3.)*.52);
  float spec=pow(sat(dot(reflect(v,n),sun)),20.);
  vec3 lamp=mix(accent,practical,step(0.,p.x));
  float light=Neon?.56:.26;
  vec3 fill=ambient*(.39+.30*feet+.14*side+.14*up);
  fill+=keyLight*(.14+.51*ndl+.21*up+.18*spec)*(1.-Night*.43);
  fill+=lamp*light*(.31+.68*lamps)*pool;
  vec3 c=base*fill*(.80+.26*cloud+.066*noise.r);
  if(style==1.){
    c=base*1.66+base*base*.46;
  } else if(style==2.||style==3.||style==10.){
    c=hotelWindows(n,v,style==10.?2.98:style==2.?1.93:2.4,style==3.);
  }else if(style==4.) {
    c+=base*(up*.21+spec*.77)+lamp*.095*pool;
  }else if(style==5.||style==21.){
    vec2 coord=style==21.?st*vec2(4.,.4):st*vec2(.27,3.6);
    c*=.71+.59*texture2D(dust,coord).g;
    c+=vec3(.128,.046,.04)*Night*lamps*pool;
    if(style==21.&&Miami){
      float scars=local.y*5.7+.25*noise.g+.061*noise.b;
      c*=.71+.29*smoothstep(.032,.24,fract(scars));
      c+=vec3(.16,.103,.067)*bar(fract(scars)-.81,.093,.06);
    }
  }else if(style==6.){
    vec2 tile=st*vec2(6.4,4.3);
    float roll=.5+.5*cos(tile.x*6.283);
    float t=fract(tile.y);
    c*=.62+.34*roll+.23*t;
    c+=vec3(.24,.29,.38)*roll*roll*(.25+.5*up);
    c+=vec3(.51,.36,.18)*bar(t-.9,.035,.033+fwidth(tile.y))*(1.-smoothstep(.05,.35,fwidth(tile.y)));
  }else if(style==7.||style==17.){
    vec2 tile=st*vec2(style==7.?8.:6.,style==7.?1.7:4.);
    vec2 f=abs(fract(tile)-.5);
    vec2 w=min(fwidth(tile),vec2(.19));
    float panel=smoothstep(.05,.091+w.x*.6,f.x)*smoothstep(.042,.081+w.y*.4,f.y);
    panel*=smoothstep(.12,.21,abs(fract(st.x*.751)-.5));
    float rn=hash21(floor(st*vec2(1.5,.47)));
    vec3 lit=base*(.63+.68*rn+.18*cloud)*vec3(1.24,1.12,.94);
    c=mix(vec3(.14,.065,.04),lit,panel*(.65+.35*smoothstep(.2,1.3,p.y)));
  }else if(style==8.) {
    float glow=pow(max(0.,sin(3.14159*st.y)),.75);
    float ring=.9+.10*cos(st.y*69.);
    c=base*(.53+glow)*ring+vec3(.47,.21,.09)*glow*glow;
    c*=.82+.18*abs(dot(n,v));
  }else if(style==9.){
    float arrow=fract(st.x*.58-abs(st.y-.5)*.74-clock*.8);
    c=base*(.11+1.8*step(arrow,.45));
  }else if(style==11.) {
    c+=vec3(.07,.059,.08)*up+.12*lamp*pool*lamps;
    c*=.69+.36*noise.g+.12*noise.b;
    c+=.21*exp(-abs(st.x)*7.)*lamps*base;
  }else if(style==12.||style==13.){
    bool blossom=Japan&&st.x<.5&&st.y<.5;
    vec4 flora=blossom?texture2D(sakura,st*2.,-.52):texture2D(leaf,st,-.41);
    if(flora.a<.325) discard;
    float dapple=smoothstep(1.,8.,p.y);
    c=flora.rgb*base*(.41+.36*dapple+.28*ndl);
    if(style==13.) {
      c*=vec3(.74,.67,.73);
      c+=vec3(.19,.091,.021)*sat(1.-abs(dot(n,v)))*side;
    } else {
      c+=keyLight*(.12+.21*ndl)*base;
      if(China)c*=.67;
      if(blossom)c=flora.rgb*mix(vec3(1.),base,.3)*(.66+.32*dapple+.21*ndl)+vec3(.098,.019,.055);
    }
  }else if(style==14.){
     vec3 ad=texture2D(ads,st).rgb;
     float line=.97+.03*sin(st.y*1179.);
     c=ad*1.26*line+.043;
     c+=vec3(.04,.28,.42)*bar(fract(st.y-clock*.133333333)-.5,.001,.006);
  }else if(style==15.){
    c=texture2D(letters,st).rgb*base*(Neon?1.61:1.34);
  }else if(style==16.){
    c+=.44*base*pow(abs(dot(n,v)),3.)+.16*base;
  }else if(style==18.){
    c=base*(1.06+.14*sin(5.864306*clock+p.y*18.))+vec3(.77,.24,.09)*st.y;
  }else if(style==19.){
    vec2 wall=st*vec2(.34,.48);
    vec2 gv=fract(wall);
    float i=hash21(floor(wall));
    c=base*(.68+.43*i)*(.4+.71*smoothstep(.02,.105,min(gv.x,gv.y)));
    c+=lamp*.77*step(.84,i)*bar(gv.y-.84,.024,.016);
    c+=vec3(.13,.16,.36)*bar(gv.x-.17,.025,.032);
  }else if(style==20.) c=base*(.86+.43*ndl+.18*noise.g);
  else if(style==22.)c=base*(2.7+1.2*cos(clock*5.864306+p.x));
  if(any(isnan(c))||any(isinf(c)))c=base*.67;
  gl_FragColor=vec4(aerial(linearRGB(clamp(c,.0,5.)),p),1.);
 }`;
export const horizonVertex = `
 varying vec3 ray;
 void main(){
   ray=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
   gl_Position=vec4(position.xy,1.,1.);
 }`;
export const horizonFragment =
  lighting +
  `
 varying vec3 ray;
 void main(){
  gl_FragColor=vec4(dawn(normalize(ray)),1.);
 }`;
