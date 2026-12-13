#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
using namespace std;
using u8=unsigned char;
struct rgb{float r,g,b;
 rgb operator+(rgb v)const{return {r+v.r,g+v.g,b+v.b};}
 rgb operator*(float k)const{return {r*k,g*k,b*k};}
};
struct pixel{u8 r,g,b,a;rgb col()const{return {(float)r,(float)g,(float)b};}};
template<typename T>T mix(T a,T b,float k){return a*(1-k)+b*k;}
float sm(float x){x=clamp(x,0.f,1.f);return x*x*(3-2*x);}
template<int W,int H>struct tex{
 pixel src[H][W];
 void open(const char* s){auto file=fopen(s,"rb");if(!file||fread(src,1,sizeof src,file)!=sizeof src){fprintf(stderr,"input missing %s",s);exit(1);}fclose(file);}
 rgb sample(float x,float y)const{
 x=clamp(x,0.f,W-1.01f);y=clamp(y,0.f,H-1.01f);
 int i=x,j=y;float u=x-i,v=y-j;
 return mix(mix(src[j][i].col(),src[j][i+1].col(),u),mix(src[j+1][i].col(),src[j+1][i+1].col(),u),v);}
};
tex<941,1672> set;
tex<1080,675> display;
tex<1080,138> hook,link;
u8 out[1920][1080][3];
float controls[400][3];
float tap(int f,int i){return controls[(f+400)%400][i];}
float handTop(float x){
 const static float p[][2]={{510,1720},{536,1620},{541,1575},{547,1550},{558,1540},{573,1534},{586,1533},{591,1511},{609,1477},{625,1460},{678,1426},{694,1415},{706,1409},{731,1407},{759,1416},{803,1394},{819,1392},{849,1397},{892,1411},{941,1448}};
 int i=1;while(i<17&&x>p[i][0])i++;
 return mix(p[i-1][1],p[i][1],(x-p[i-1][0])/(p[i][0]-p[i-1][0]));
}
int main(int argc,char**argv){
 set.open("laptop.raw");hook.open("hook.raw");link.open("link.raw");
 auto a=fopen("control.txt","r");if(!a)return 2;
 for(auto &v:controls)fscanf(a,"%f%f%f",&v[0],&v[1],&v[2]);
 int start=argc>1?atoi(argv[1]):0,finish=argc>2?atoi(argv[2]):400;
 for(int f=start;f<finish;f++){
 char name[100];sprintf(name,"/tmp/screens/%d.rgba",f);display.open(name);
 const float rad=f*.01570796327f;
 auto wave=[rad](float n,float phase=0){return sinf(rad*n+phase);};
 auto ease=[f](int a,int b){return sm(float(f-a)/(b-a));};
 float push=.034f*(ease(22,55)-ease(76,94))+.046f*(ease(146,194)-ease(204,224))+.043f*(ease(267,291)-ease(316,347));
 float tx=9*wave(3)+3*wave(7,.5)+1.2f*wave(18,2)+.68f*wave(57,1);
 float ty=11*wave(2,2)+4*wave(5,.3)+2*wave(11)+1.25f*wave(21,2)+.42f*wave(61);
 float yaw=.009*wave(3,.4)+.002*wave(7,2);
 float roll=.007*wave(2,2)+.0032*wave(6,.9)+.001*wave(22);
 float pitch=-.008+.006*wave(3,1.3)+.0007*wave(14);
 float focal=1410,zoom=1.222f+.006f*wave(4)+.006f*wave(1)+push;
 float dx=-76+(tap(f,0)-540)*.137+4*wave(4)+2.3*wave(13);
 float dy=-78+(tap(f,1)-460)*.109+3*wave(3,2)+tap(f,2)*6;
 float end=ease(340,348)-ease(389,397);
 float alpha=1-ease(336,342)+ease(393,400);
 rgb spill{0,0,0};
 for(int j=105;j<654;j+=10)for(int i=100;i<980;i+=10)spill=spill+display.src[j][i].col()*(1.f/4840);
 float exposure=.99+.008*wave(6)+.003*wave(17);
 for(int j=0;j<1920;j++){
 float yf=(j-777-ty)/(zoom*1.025f);
 float cinematic=1-.018f*powf((j-865)/1030.f,2);
 int caption=j-1170;
 uint32_t state=993883*(j+1)+231367*f;
 for(int i=0;i<1080;i++){
 float xf=(i-540-tx)/zoom;
 float rayX=xf+yf*roll,rayY=yf-xf*roll;
 float rz=1.f+(yaw*rayX+pitch*rayY)/focal;
 float u=rayX/rz,v=rayY/rz;
 float x=u+470,y=v+799.5;
 float d=y-1117;
 if(d>0){y=1117+d/(1+.00026f*d);x-=d*.00018f*tx;}
 if(y<488){x+=tx*sm((488-y)/150)*.31f;}
 rgb col;
 if(y>=516.35&&y<1082.3&&x>=22.4&&x<=918.5){
 float s=(x-22.4f)*(1080.f/896.1f)-.5f,t=(y-516.35f)*(675.f/565.95f)-.5f;
 col=display.sample(s,t);
 float vig=1-.055f*((s-540)*(s-540)/291600+(t-337)*(t-337)/114000);
 float glow=max(0.f,1.f-(x*.0018f+y*.0006f));
 col=rgb{7,9,13}+rgb{col.r*.947f,col.g*.952f,col.b*.952f}*vig+rgb{18,11,4}*(glow*glow);
 }else{
 col=set.sample(x,y);
 if(y>1118){
 if(y>1300&&x>297){
 // Foreground and contact shadow over the trackpad.
 float hx=540+(x-dx-540)/1.30f,hy=1395+(y-dy-1395)/1.30f;
 float edge=hy-handTop(hx);
 float mask=sm((edge+6)*.08333f)*sm((hx-533)/16);
 float under=sm((y-handTop(x)+28)*.03f)*sm((x-500)/30);
 float bright=(y-1330)*.042;
 rgb deck=rgb{57,53,52}+rgb{1.0,1.0,.92}*(-bright);
 col=mix(col,deck,under);
 col=col*(1-.47f*sm((edge+68)/76)*sm((hx-491)/69));
 col=mix(col,set.sample(hx,hy),mask);
 }
 float k=sm((y-1118)/42)*(.8f-.00059f*(y-1180));
 col=col+rgb{spill.r*.066f,spill.g*.072f,spill.b*.09f}*k;
 }
 }
 state^=state<<13;state^=state>>17;state^=state<<5;
 float noise=((float)(state&255)+(float)((state>>14)&255)-255)*.0125f;
 col=col*(cinematic*exposure)+rgb{noise,noise,noise};
 if(caption>=0&&caption<138){
 pixel e=hook.src[caption][i],l=link.src[caption][i];
 col=mix(col,e.col(),alpha*(e.a/255.f));col=mix(col,l.col(),end*(l.a/255.f));}
 out[j][i][0]=clamp(col.r+.5f,0.f,255.f);out[j][i][1]=clamp(col.g+.5f,0.f,255.f);out[j][i][2]=clamp(col.b+.5f,0.f,255.f);
 }
 }
 fwrite(out,1,sizeof out,stdout);if(f%50==0)fprintf(stderr,"Frame %d\n",f);
 }
}
