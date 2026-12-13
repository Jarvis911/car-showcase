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
Image<941,1672,rgb> room;
Image<1080,675,rgba> display;
rgb frame[1920][1080];
struct Ray{V bg;float x,y,coverage,light,texture,falloff;};
Ray ray[1920][1080];
float soft(float x){float t=sat(x);return t*t*(3-2*t);}
void prepare(){
 for(int j=0;j<1920;j++)for(int i=0;i<1080;i++){
  auto &a=ray[j][i];
  float x=(i+.5f)*941/1080-.5f,y=(j+.5f)*1672/1920-.5f;
  float t=(y-449)/557.f;
  float u=(x-(24.87f+7.96f*t))/(892.66f-15.38f*t);
  float v=(y-449.25f+2.1f*u)/(556.25f+3.f*u);
  // Match the slight keystone of the display and the phone lens.
  u+=.0005f*(.5f-u)*(1-sq(v*2-1));
  v-=.0168f*v*(1-v);
  a.x=u*1080-.5f;a.y=v*675-.5f;
  a.coverage=soft(.57f+min({u*893,(1-u)*893,v*554,(1-v)*554})*.93f);
  a.bg=room.fetch(x,y);
  float key=sat((y-1031)*.025f)*bell((y-1110)/311)*bell((x-470)/626);
  a.light=key*(.67f+.33f*sat((a.bg.g-4)/30));
  float reflect=bell((u+.046f)*7)*bell((v-.36f)*1.72f);
  float vign=1-.044f*sq(2*u-1)-.039f*sq(2*v-1);
  a.falloff=vign;
  float luma=sin(6.28318f*(u*11.f+v*3+v*v*13))*.29f+sin(6.28318f*(v*273.6f+u*4))*.27f;
  a.texture=luma;
  if(a.coverage>.001f)a.bg=(a.bg-V{34,38,47})*.51f+V{7,8.5,10}+V{13,6.4,1.7}*reflect;
 }
}
uint32_t rng(uint32_t &s){s^=s<<13;s^=s>>17;s^=s<<5;return s;}
V metered{64,64,69}; float expState=1,white=1;
void render(int n){
 char path[160];sprintf(path,"/tmp/phone/ui/%d.rgba",n);display.load(path);
 V current{};
 for(int y=15;y<665;y+=10)for(int x=20;x<1060;x+=10)current=current+display.p[y][x].v()*(1.f/(104*65));
 if(n==0)metered=current;
 metered=mix(metered,current,.192f);
 V surroundings=mix(metered,current,.72f);
 float luma=(metered.r+metered.g*2+metered.b)*.25f;
 expState=.953f+.083f*sat((95-luma)/60);
 V spill=(surroundings-V{30,29,30})*V{.142f,.146f,.17f};
 float phase=n*6.2831853/900;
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
    col=col+spill*a.light;
   }
   col=col*exposure;
   float rand=((rng(s)&255)+(rng(s)&255))*1.f-255;
   float iso=rand*(.0108f+.0031f*sat((66-col.g)/41));
   auto enc=[&](float c){
    if(c>235)c=235+20*(c-235)/(20+(c-235));
    return uint8_t(clamp(c+.5f+iso,0.f,255.f));};
   frame[j][i]={enc(col.r),enc(col.g),enc(col.b)};
  }
 }
}
int main(int argc,char**argv){
 room.load("room.rgb");prepare();
 int f=argc>1?atoi(argv[1]):0,end=argc>2?atoi(argv[2]):900;
 for(;f<end;f++){
  char file[128];sprintf(file,"/tmp/phone/ui/%d.rgba",f);struct stat info;for(int m=0;m<1900;m++){if(stat(file,&info)==0&&info.st_size==1080*675*4)break;usleep(200000);}
  render(f);fwrite(frame,1,sizeof frame,stdout);
  if(f%100==0)fprintf(stderr,"Composited frame %d\n",f);
 }
}
