#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <unistd.h>
#include <sys/stat.h>
using namespace std;
struct V{
 float r,g,b;
 V operator+(V x)const{return{r+x.r,g+x.g,b+x.b};}
 V operator-(V x)const{return{r-x.r,g-x.g,b-x.b};}
 V operator*(float x)const{return{r*x,g*x,b*x};}
 V operator*(V x)const{return{r*x.r,g*x.g,b*x.b};}
};
V gray(float k){return {k,k,k};}
V mix(V p,V q,float t){return p+(q-p)*t;}
float sat(float x){return clamp(x,0.f,1.f);}
float sq(float a){return a*a;}
float bell(float a){return 1.f/sq(1+a*a);}
struct rgb{uint8_t r,g,b;V v()const{return {float(r),float(g),float(b)};}};
struct rgba{uint8_t r,g,b,a;V v()const{return {float(r),float(g),float(b)};}};
template<int W,int H,class T>struct Image{
 T p[H][W];
 void load(const char*n){FILE*fp=fopen(n,"rb");if(!fp||fread(this,1,sizeof *this,fp)!=sizeof *this){fprintf(stderr,"missing %s\n",n);exit(1);}fclose(fp);}
 V fetch(float x,float y){
 x=clamp(x,0.f,W-1.01f);y=clamp(y,0.f,H-1.01f);
 int a=x,b=y;
 return mix(mix(p[b][a].v(),p[b][a+1].v(),x-a),mix(p[b+1][a].v(),p[b+1][a+1].v(),x-a),y-b);}
};
Image<4000,6000,rgb> mac;
Image<941,1672,rgb> upper;
Image<1080,675,rgba> display;
rgb frame[1920][1080];
struct Ray{V bg;float x,y,coverage,light,texture,falloff,beacon,wall;};
Ray ray[1920][1080];
float soft(float x){float t=sat(x);return t*t*(3-2*t);}
void prepare(){
 int mode=getenv("MODE")?atoi(getenv("MODE")):1;
 #pragma omp parallel for schedule(static)
 for(int j=0;j<1920;j++)for(int i=0;i<1080;i++){
  auto &a=ray[j][i];
  float X=(i-540)/1080.f,Y=(j-960)/1080.f;
  float lens=1+.0065f*(X*X+Y*Y);
  float px=X*1080*lens+540,py=Y*1080*lens+960;
  // Camera alignment with the four illuminated corners
  float k=mode==3?1.061f:1.038f;
  float u=.5f,v=0;
  for(int c=0;c<6;c++){
   v=(py-(733+34*u))/(k*(673-20*u));
   u=(px-(-4+4*v)-540)/(k*(1080-35*v))+.5f;
  }
  float quad=u+.039f*u*(1-u);
  a.x=quad*1080-.5f;a.y=(v-.032f*v*(1-v))*675-.5f;
  a.coverage=soft(.5f+min({u*1060,(1-u)*1060,v*660,(1-v)*660})*.79f);
  // Turn the deck and the display independently around the common hinge.
  float hinge=1.069f-.005f*u, depth=max(0.f,v-hinge);
  float vd=min(hinge,v)+depth*.704f/(1+depth*.36f);
  float ud=u+(-.47f-(u-.5f)*.72f)*(vd-min(v,hinge));
  float sx=1401+1894*ud-(202+37*ud)*vd;
  float sy=1450+287*ud+(1263+95*ud)*vd;
  float blur=.66f+soft(depth*1.5f)*1.85f;
  V body{};
  for(int c=-1;c<=1;c++)for(int r=-1;r<=1;r++){
    body=body+mac.fetch(sx+blur*c,sy+blur*r)*((c?1.f:2.f)*(r?1.f:2.f)/16.f);
  }
  float vign=1-.075f*sq(2*u-1)-.042f*sq(2*v-1);
  a.falloff=vign;
  a.texture=sin(6.28318f*(quad*12.f+v*3+v*v*12))*.46f+sin(6.28318f*(v*269.f+u*4))*.5f;
  float roomfactor=soft((-v-.055f)*60.f);
  float key=soft((v-hinge+.003f)*38)*bell((depth-.09f)*1.4f);
  float rim=bell((u-.02f)*2.2f);
  float mat=sat((body.g-10)/89);
  V color=body*V{.55f,.45f,.37f}+V{6,7,8};
  if(v>1.006f){
    float lum=body.g*.76f+body.r*.24f;
    V foil=(V{.33f,.36f,.44f}+V{.47f,.21f,.04f}*rim)*lum;
    V keys=V{.69f,.715f,.75f}*lum+V{1,2,3};
    color=mix(foil,keys,soft((lum-123)/58)*soft((v-1.11f)*80));
    color=color*(1.f-.21f*soft(depth*1.6f))+V{1,1,2};
    color=color+V{13,6,2}*key*rim*mat;
    color=color+V{16,22,28}*mat*key*bell((u-.62f)*1.46f);
    color=color+V{11,13,16}*mat*bell((v-1.047f)*39);
    if(v>1.08f)color=color+V{7,7,10}*soft((lum-11)/27);
  }
  if(v<-.039f){
   V room=upper.fetch(i*.849f+10+py*.012f,py*1.19f+6-20*u);
   room=room*V{.88,.82,.79}+V{3,4,6};
   float wall=sat((body.g-40)/157);
   if(mode==2)room=(V{29,24,23}+V{92,42,15}*bell((u+.22f)*1.54f)*bell((v+.3f)*1.8f)+V{3,10,19}*bell((u-1.1f)*2.1f))*wall;
   float matte=soft((body.g-33)/81);
   color=mix(color,room,matte);
  }
  a.wall=roomfactor*.16f;
  a.light=key*(.09f+1.38f*mat)*(1-.67f*soft((body.g-165)/54));
  a.beacon=bell((i-1045)/10.f)*bell((j-542)/9.f);
  color=color+V{26,13,5}*bell((u+.13f)*3.1f)*bell((v-.24f)*2.2f);
  color=color+V{6,8,12}*bell((u-.5f)*7.1f)*bell((v+.047f)*86.f);
  a.bg=color*(1.f-.13f*(X*X+Y*Y));
  if(a.coverage>0){
    float glow=bell((u+.04f)*4.3f)*bell((v-.24f)*1.9f);
    float window=soft((.17f-u-.06f*v)*20)*bell((v-.18f)*2.f);
    a.bg=V{7.5f,9,11.5f}+V{27,14,4}*glow+V{5,2,1}*window;
    // shallow flaring from the lamp, low contrast marks on the glass
    float edge=bell((v-.06f+.68f*u)*2)*bell((u-.07f)*4);
    float spot=bell((u-.53f)*25)*bell((v-.027f)*48)+.67*bell((u-.49f)*52)*bell((v-.017f)*73);
    a.bg=a.bg+V{11,5,1.9f}*edge+gray(4.7f*spot);
    a.texture+=.75f*sin(6.283185f*(v*29+quad*6+v*v*17+quad*quad*8));
  }
 }
}
uint32_t rng(uint32_t &s){s^=s<<13;s^=s>>17;s^=s<<5;return s;}
V metered{64,64,69}; float expState=1,white=1;
void render(int n){
 char path[160];sprintf(path,"/tmp/phone/ui/%d.rgba",n);display.load(path);
 V current{},zones[6]={};
 for(int y=15;y<665;y+=10)for(int x=20;x<1060;x+=10){
   V pixel=display.p[y][x].v();
   current=current+pixel*(1.f/(104*65));
   int k=x/180;
   zones[k]=zones[k]+pixel*(.50f+y/670.f)*(1.f/(18*65));
 }
 if(n==0||metered.r==64)metered=current;
 metered=mix(metered,current,.192f);
 V surroundings=mix(metered,current,.72f);
 float luma=(metered.r+metered.g*2+metered.b)*.25f;
 expState=.953f+.083f*sat((95-luma)/60);
 V spill=(surroundings-V{30,29,30})*V{.142f,.146f,.17f};
 V wash[1080];
 for(int i=0;i<1080;i++){
   V local{};float sum=0;
   for(int z=0;z<6;z++){
    float factor=bell((z*180+90-i)/350.f);
    sum+=factor;local=local+zones[z]*factor;
   }
   wash[i]=spill*.80f+(local*(1/sum)-V{30,29,30})*V{.102f,.115f,.127f};
 }
 float phase=n*6.2831853/900;
 float beaconDim=soft(.95f-2.f*cos(phase*18));
 float exposure=expState*(1+.0019f*sin(phase*11)+.0011f*sin(phase*33));
 #pragma omp parallel for schedule(static)
 for(int j=0;j<1920;j++){
  uint32_t s=0x5149251u*(j+21)+1581367u*(n+1);
  const float line=sin(phase*36+j*.014f)*.0022f;
  for(int i=0;i<1080;i++){
   auto &a=ray[j][i];
   V col=a.bg;
   if(a.coverage>.001f){
    float x=a.x,y=a.y;
    V c=display.fetch(x,y);
    V blur=(display.fetch(x-.81f,y)+display.fetch(x+.81f,y)+display.fetch(x,y+.81f)+display.fetch(x,y-.81f))*.25f;
    c=mix(c,blur,.385f);
    V displayLight=c*V{1.044f,1.087f,1.131f}*(a.falloff+line)+a.bg;
    displayLight=displayLight+gray(a.texture*(.47f+c.g*.010f));
    col=mix(V{4,4,5},displayLight,a.coverage);
   }else{
    col=col+wash[i]*(1.69f*a.light)+spill*(.26f*a.wall);
    col=col-V{47.f,8.f,9.f}*(a.beacon*beaconDim);
   }
   col=col*exposure;
   float rand=((rng(s)&255)+(rng(s)&255))*1.f-255;
   float iso=rand*(.0147f+.0063f*sat((66-col.g)/41));
   auto enc=[&](float c){
    if(c>235)c=235+20*(c-235)/(20+(c-235));
    return uint8_t(clamp(c+.5f+iso,0.f,255.f));};
   frame[j][i]={enc(col.r),enc(col.g),enc(col.b)};
  }
 }
}
int main(int argc,char**argv){
 mac.load("mac.rgb");upper.load("upper.rgb");prepare();
 int f=argc>1?atoi(argv[1]):0,end=argc>2?atoi(argv[2]):900;
 for(;f<end;f++){
  char file[128];sprintf(file,"/tmp/phone/ui/%d.rgba",f);struct stat info;for(int m=0;m<1900;m++){if(stat(file,&info)==0&&info.st_size==1080*675*4)break;usleep(200000);}
  render(f);fwrite(frame,1,sizeof frame,stdout);
  if(f%100==0)fprintf(stderr,"Composited frame %d\n",f);
 }
}
