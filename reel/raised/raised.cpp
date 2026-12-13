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
Image<941,1672,rgb> room,upper;
Image<1080,675,rgba> display;
rgb frame[1920][1080];
struct Ray{V bg;float x,y,coverage,light,texture,falloff,beacon,wall;};
Ray ray[1920][1080];
float soft(float x){float t=sat(x);return t*t*(3-2*t);}
void prepare(){
 for(int j=0;j<1920;j++)for(int i=0;i<1080;i++){
  auto &a=ray[j][i];
  float x=(i+.5f)*941/1080-.5f,y=(j+.5f)*1672/1920-.5f;
  // Locked phone view. Retain the original display plane and project the
  // horizontal keyboard deck separately about its hinge.
  const float hinge=1039.f, rise=280.f;
  y-=rise;
  float depth=max(y-hinge,0.f);
  y=hinge+min(0.f,y-hinge)+depth*.580f;
  float t=(y-449)/557.f;
  float u=(x-(24.87f+7.96f*t))/(892.66f-15.38f*t);
  float v=(y-449.25f+2.1f*u)/(556.25f+3.f*u);
  // Match the slight keystone of the display and the phone lens.
  u+=.0005f*(.5f-u)*(1-sq(v*2-1));
  v-=.0168f*v*(1-v);
  a.x=u*1080-.5f;a.y=v*675-.5f;
  a.coverage=soft(.57f+min({u*893,(1-u)*893,v*554,(1-v)*554})*.93f);
  a.bg=room.fetch(x,y);
  a.beacon=bell((x-906.f)/9.f)*bell((y-189.3f)/9.f);
  a.wall=bell((x-450)/516)*bell((y-379)/250)*soft((423-y)/51);
  if (y<446){
   // Match the upper plate at the dark bezel above the display.
   float aX=(x-10.5f)*.995f+11.5f;
   float aY=y+445.1f;
   V wall=upper.fetch(aX,aY);
   float weight=soft((445-y)/17);
   wall=wall*(1.f-.135f*soft((388-y)/226));
   a.bg=mix(a.bg,wall,weight);
   float dist=hypotf(x-471.65f,y-435.4f);
   a.bg=mix(a.bg,V{18,17,17},soft(4.6f-dist));
   a.bg=mix(a.bg,V{5,6,9},soft(3.6f-dist));
   a.bg=a.bg+V{11,10,14}*bell(dist/1.6f)+V{19,23,32}*bell((x-470.7f)/.85f)*bell((y-434.6f)/.8f);
  }
  if(depth>0){
    // Slightly shallower focus towards the foreground keys.
    float blur=.36f+1.60f*soft(depth/361);
    V sum{};float w=0;
    for(int b=-3;b<=3;b++)for(int c=-3;c<=3;c++){
     float k=expf(-.36f*(b*b+c*c));
     sum=sum+room.fetch(x+c*blur*.84f,y+b*blur*.52f)*k;
     w+=k;
    }
    a.bg=sum*(1/w);
    a.bg=a.bg*V{.92f,.92f,.94f}*(1-.14f*soft(depth/360));
  }
  float key=sat((y-1031)*.025f)*bell((y-1110)/311)*bell((x-470)/626);
  a.light=key*(.67f+.33f*sat((a.bg.g-4)/30));
  float reflect=bell((u+.046f)*7)*bell((v-.36f)*1.72f);
  float vign=1-.044f*sq(2*u-1)-.039f*sq(2*v-1);
  a.falloff=vign;
  float luma=sin(6.28318f*(u*11.f+v*3+v*v*13))*.29f+sin(6.28318f*(v*273.6f+u*4))*.27f;
  a.texture=luma;
  // Warm off-axis light scattered into the left edge of the cover glass.
  float stray=bell((u+.064f)*5.2f)*bell((v-.20f)*1.96f);
  a.bg=a.bg+V{13,5.6,1.9}*stray*sat(a.coverage);
  if(a.coverage>.001f)a.bg=(a.bg-V{34,38,47})*.51f+V{7,8.5,10}+V{13,6.4,1.7}*reflect;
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
    c=mix(c,blur,.276f);
    V displayLight=c*V{1.057f,1.084f,1.095f}*(a.falloff+line)+a.bg;
    displayLight=displayLight+gray(a.texture*(.23f+c.g*.006f));
    col=mix(V{4,4,5},displayLight,a.coverage);
   }else{
    col=col+wash[i]*a.light+spill*(.26f*a.wall);
    col=col-V{83.f,13.f,16.f}*(a.beacon*beaconDim);
   }
   col=col*exposure;
   float rand=((rng(s)&255)+(rng(s)&255))*1.f-255;
   float iso=rand*(.0117f+.0046f*sat((66-col.g)/41));
   auto enc=[&](float c){
    if(c>235)c=235+20*(c-235)/(20+(c-235));
    return uint8_t(clamp(c+.5f+iso,0.f,255.f));};
   frame[j][i]={enc(col.r),enc(col.g),enc(col.b)};
  }
 }
}
int main(int argc,char**argv){
 room.load("room.rgb");upper.load("upper.rgb");prepare();
 int f=argc>1?atoi(argv[1]):0,end=argc>2?atoi(argv[2]):900;
 for(;f<end;f++){
  char file[128];sprintf(file,"/tmp/phone/ui/%d.rgba",f);struct stat info;for(int m=0;m<1900;m++){if(stat(file,&info)==0&&info.st_size==1080*675*4)break;usleep(200000);}
  render(f);fwrite(frame,1,sizeof frame,stdout);
  if(f%100==0)fprintf(stderr,"Composited frame %d\n",f);
 }
}
