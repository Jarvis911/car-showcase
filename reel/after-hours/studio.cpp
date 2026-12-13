#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <algorithm>
using namespace std;
using byte8=unsigned char;
const int W=1080,H=1920;
struct V{
 float x,y,z;
 V operator+(V q) const{return {x+q.x,y+q.y,z+q.z};}
 V operator-(V q) const{return {x-q.x,y-q.y,z-q.z};}
 V operator*(float k)const{return {x*k,y*k,z*k};}
 V operator*(V q)const{return {x*q.x,y*q.y,z*q.z};}
 float dot(V q)const{return x*q.x+y*q.y+z*q.z;}
 V cross(V q)const{return {y*q.z-z*q.y,z*q.x-x*q.z,x*q.y-y*q.x};}
};
V gray(float x){return{x,x,x};}
float sq(float x){return x*x;}
float sat(float k){return min(1.f,max(0.f,k));}
float smooth(float k){k=sat(k);return k*k*(3-2*k);}
float bell(float x){return 1.f/sq(1.f+x*x);}
float rect(float x,float y,float w,float h,float r){
 float a=abs(x)-w+r,b=abs(y)-h+r;
 return min(0.f,max(a,b))+sqrtf(sq(max(0.f,a))+sq(max(0.f,b)))-r;
}
template<typename T>T lerp(T a,T b,float k){return a+(b-a)*k;}
struct pixel {byte8 r,g,b,a;V v()const{return {float(r),float(g),float(b)};}};
template<int X,int Y>struct Surface{
 pixel pixels[Y][X];
 void load(const char*s){auto p=fopen(s,"rb");if(!p||fread(this,1,sizeof(*this),p)!=sizeof(*this))abort();fclose(p);}
 V fetch(float x,float y)const{
 x=clamp(x,0.f,X-1.001f);y=clamp(y,0.f,Y-1.001f);
 int u=x,v=y;
 return lerp(lerp(pixels[v][u].v(),pixels[v][u+1].v(),x-u),lerp(pixels[v+1][u].v(),pixels[v+1][u+1].v(),x-u),y-v);}
};
Surface<1080,675> display;
Surface<3200,1280> letters;
Surface<1000,1200> art;
float keymap[6][1500][2];
V base[H*W],levels[6][H*W/4],average;
float depth[H*W];
byte8 out[H][W][3];
const V amber{1,.448f,.146f},blue{.49f,.695f,1},rose{1,.126f,.052f};
uint32_t randInt(uint32_t &s){s^=s<<13;s^=s>>17;s^=s<<5;return s;}
float hash2(int x,int y){unsigned a=uint32_t(x)*1327217885u+uint32_t(y)*377321273u;randInt(a);a*=170989423u;return ((randInt(a)&65535)/65535.f)-.5f;}
float noise(float x,float y){
 int u=floorf(x),v=floorf(y);
 return lerp(lerp(hash2(u,v),hash2(u+1,v),x-u),lerp(hash2(u,v+1),hash2(u+1,v+1),x-u),y-v);
}
float grid(float x){return x-nearbyintf(x);}
struct Pose {float frame,yaw,elev,dist,offset,roll,pan;};
// Physical lens moves. Discontinuous keys cut on kick transients.
Pose path[]={
 {-19,-33,14,488,790,-4,-14},
 {0,-23,18,542,788,-3,0},
 {15,-9,21,551,799,-1,4},
 {22,-3,22,517,806,0,7},
 {34,9,25,411,846,2,12},
 {49,16,21,430,831,2.7,10},
 {65,9,15,500,786,1.2,5},
 {78,1,13,511,770,-.7,-3},
 {93,-18,24,561,780,-3.6,0},
 {98,-22,28,553,816,-4.1,0},
 {99,24,18,562,800,2.7,2},
 {111,14,23,535,804,1.8,1},
 {112,-18,27,572,781,-2,0},
 {124,-6,21,544,796,-.5,3},
 {125,6,12,550,792,.9,3},
 {146,21,23,560,810,2.8,0},
 {162,18,30,492,863,2.2,5},
 {178,6,28,437,911,.5,2},
 {200,-16,16,389,937,-3,0},
 {211,-25,13,440,884,-3.6,7},
 {220,-23,15,511,812,-2.3,3},
 {236,-11,21,584,787,-1.2,0},
 {252,2,26,504,831,.3,-5},
 {267,14,20,463,858,1.8,-5},
 {276,17,17,433,878,2.6,-4},
 {285,9,18,329,927,1.7,-3},
 {308,1,17,286,933,-.4,-1},
 {322,-5,16,326,923,-1.2,0},
 {329,-9,19,416,870,-2,0},
 {342,9,25,504,813,2,-6},
 {356,22,25,546,769,2.8,-5},
 {370,26,20,544,780,3.2,-4},
 {380,28,16,508,826,3.4,-7},
 {381,-33,14,488,790,-4,-14},
 {400,-23,18,542,788,-3,0},
 {415,-9,21,522,799,-1,4}
};
Pose camera(float f){
 int i=1;while(path[i+1].frame<=f)i++;
 auto a=path[i-1],b=path[i],c=path[i+1],d=path[i+2];
 float len=c.frame-b.frame,t=(f-b.frame)/len;
 Pose p;
 auto interp=[&](float Pose::*k){
  float m=b.frame-a.frame<=1?(c.*k-b.*k):(c.*k-a.*k)*len/(c.frame-a.frame);
  float n=d.frame-c.frame<=1?(c.*k-b.*k):(d.*k-b.*k)*len/(d.frame-b.frame);
  return lerp(b.*k,c.*k,smooth(t))+t*(1-t)*(m*(1-t)-n*t);};
 p.yaw=interp(&Pose::yaw);p.elev=interp(&Pose::elev);p.dist=interp(&Pose::dist);
 p.offset=interp(&Pose::offset);p.roll=interp(&Pose::roll);p.pan=interp(&Pose::pan);
 return p;
}
const float deg=.01745329252f;
struct Lens{
 V origin,look,across,up;
 float focal=1660,focus,offset;
 Lens(float f){
  Pose p=camera(f);
  float a=f*.01570796327f;
  float heading=deg*(p.yaw+.082f*sinf(11*a));
  float theta=deg*(p.elev+.175f*sinf(6*a+1));
  float r=deg*(p.roll+.085f*sinf(13*a));
  V n{sin(heading)*cos(theta),sin(theta),cos(heading)*cos(theta)},h{cos(heading),0,-sin(heading)};
  V v=n.cross(h);
  across=h*cos(r)+v*sin(r);up=v*cos(r)-h*sin(r);
  focus=p.dist;origin=V{p.pan+.46f*sinf(19*a),110,-34}+n*focus;
  look=n*(-focal);
  offset=p.offset+2.4f*sinf(9*a+.65f)+1.05f*sinf(37*a);
 }
};
V lid(V p,float y,V ray,float f){
 const float x=p.x;
 float d=rect(x,y-112,170,112,8);
 float dx=(x+164)*1080/328.f,dy=(218-y)*675/205.f;
 V col{4,4,5};
 if(dx>=0&&dx<1080&&dy>=0&&dy<675){
  V c=display.fetch(dx,dy);
  float screen=1.f-.045f*sq((y-114)/105)-.032f*sq(x/165);
  // A luminous display, with boosted exposure in the darker parts of the car.
  col=c*V{1.06,1.08,1.11}*screen+V{1.4f,2,3.5};
  col=col+V{2,2,3}*sat(1-(c.x+c.y+c.z)/125);
  float gate=1-.085f*bell((y-13)*1.7f)-.06f*bell((218-y)*1.7f);
  col=col*gate;
 }
 float refl=ray.x+.2f*ray.y;
 float window=bell((refl+.46f)*11.f)*(.5f+.5f*sat(y/190));
 col=col+blue*(window*20)+amber*(9*bell((refl-.65f)*7))*sat(y/170)+gray(2.5f*bell((x-y*.35f+82+365*refl)*.032f));
 if(d>-.98f)col=gray(19)+blue*(38*sat(x*.01f))+amber*(91*bell((x+134)/97.f));
 if(d>-.51f)col=col*.52f+gray(8);
 if(d>=-1.76f&&d<-.98f)col=gray(2.8);
 if(abs(x)<2.7f&&y>218){
  float r=sq(x)+sq(y-220.4f);
  if(r<1.42f)col=V{15,15,24};
  if(r<.53f)col=V{3,5,8};
  if(sq(x+.4f)+sq(y-220.8f)<.055f)col=gray(58);
 }
 if(y<9)col=col*(.57f+.43f*smooth(y/6));
 return col;
}
V surface(V p,V dir,float dist){
 const float x=p.x,z=p.z;
 float t=hash2(int(x*6),int(z*6)),h=rect(x,z-119,170,119,12);
 float hot=bell((x+152+dir.x*65)/62)*(.61f+.39f*bell((z-34)/75));
 float side=bell((x-176+dir.x*79)/55);
 float light=bell((z-53)/196);
 V col=V{34,34,38}+amber*(63*hot)+blue*(30*side)+average*(.29f*light)+gray(t*7);
 col=col*(.6f+.4f*sat(z*.028f));
 if(z<8&&abs(x)<140)col=gray(7+4*bell(z-6));
 if(h>-1.2f)col=col*(1.04f+1.6f*bell((h+.6f)*4));
 if(z>=128){
  float d=rect(x,z-180.7f,79,48,5);
  if(d<0)col=col*1.036f+blue*2;
  if(abs(d)<.6f)col=col*(d<-.3f?1.21f:.29f);
  if(abs(x)<33&&z>234+sq(x)*.0028f)col=col*.38f;
 }
 if(abs(x)>147&&abs(x)<164&&z>=16&&z<128){
  float v=z*1.17f,u=(x+170)*1.13f+((int)roundf(v)%2)*.5f;
  col=col*(.66f-.35f*sat(1-(sq(grid(u))+sq(grid(v)))*6.5f));
 }
 if(z<131&&abs(x)<146){
  float d=rect(x,z-71.5f,143.9f,57.6f,4.1f);
  if(d<0){
   col=gray(7)+average*.022f;
   float kx=(x+142.5f)/19,kz=(z-14.5f)/19;
   int row=int(floor(kz));
   if(row>=0&&row<6&&kx>=0&&kx<15){
    auto o=keymap[row][int(kx*100)];
    float u=kx-o[0],v=kz-row-.5f,w=o[1]*.5f;
    float edge=rect(u,v,w-.065f,.438f,.105f)*19;
    col=col+blue*(26*bell((edge-.12f)*2.8f));
    if(edge<0){
     V key=V{10,10,12}+gray(t*2.8f)+amber*(11*hot)+blue*(9*side)+average*(.104f*light);
     key=key+V{7.2,6.5,5.2}*(1-sat(z*.0063f));
     float spec=bell((edge+.57f)*2.9f);
     key=key+gray(19*spec*sat(.25f-v*1.63f))+blue*(spec*9*sat(.45f-u));
     if(edge>-.45f)key=key*(.58f-.5f*v);
     auto lum=letters.fetch((o[0]+u)*200,kz*200).x/255;
     col=lerp(key,V{178,187,209},lum*1.01f);
    }
   }
  }else if(d<.67f)col=col*(.62f+.46f*d);
 }
 return col;
}
V world(V o,V dir,float& depth){
 // Amber rice paper lamp, mounted print, and a dark walnut desktop.
 float line=(-442-o.z)/dir.z;
 V q=o+dir*line;depth=line;
 float X=q.x,Y=q.y;
 float lx=X+326,ly=Y-210;
 float r2=sq(lx/278)+sq(ly/281);
 float blade=5*sat(.45f+6*grid((X-.43f*Y)/48))*bell((X-472)/208);
 V color=V{13,13,17}+V{43,17,6}*(1/(.75f+r2))+blue*(blade+18*bell((X-425)/197))+rose*(24*bell((X-151)/238)*bell((Y-32)/135));
 auto ax=X-205,ay=Y-251;
 if(abs(ax)<172&&abs(ay)<205){
  color=V{9,8,8};
  if(abs(ax)<164&&abs(ay)<197)color=V{68,56,46}*(1.1f-ax*.0018f);
  if(abs(ax)<152&&abs(ay)<183)color=art.fetch((ax+152)*3.29f,(183-ay)*3.28f)*V{.47,.37,.31}+V{4,3,2};
  color=color+amber*(8+9*bell((ax+ay-10)*.03f));
 }
 if(X<-532||X>433){
  int gx=int(floor(X/28)),gy=int(floor(Y/53));
  float b=hash2(gx,gy);
  color=V{6,10,15}+(b>.1?amber:blue)*((b>.26||b<-.38)?114.f:9.f)*sat(3.f-6.8f*abs(grid(X/28)))*sat(3.3f-7.7f*abs(grid(Y/53)));
  if(abs(grid(X/177))<.047)color=gray(7);
 }
 if(dir.y<-.001f){
  float dist=(-14-o.y)/dir.y;
  if(dist<line){
   depth=dist;q=o+dir*dist;
   float x=q.x,z=q.z;
   float strip=noise(x*.005f,z*.068f)+noise(x*.016f,z*.52f)*.32f+noise(x*.043f,z*1.62f)*.29f;
   float glint=bell((x+295+dir.x*131)/178)*bell((z-34)/412);
   float ao=.42f+.58f*sat(rect(x,z-119,172,121,10)*.022f);
   color=(V{28,20,17}+amber*(76*glint)+blue*(16*bell((x-226)/142)))*(ao*(.94f+strip*.29f));
  }
 }
 V l{-258,199,-190},p=l-o;
 float t=p.dot(dir)/dir.dot(dir);
 V norm=dir*t-p;
 float d2=norm.dot(norm),rn=82;
 if(d2<rn*rn){
   float ht=t-sqrtf((rn*rn-d2)/dir.dot(dir));
   if(ht<depth){
    depth=ht;
    float y=dir.y*ht-p.y;
    color=V{374,161,38}*((1.20f-.45f*sq(y/rn))*(1-.23f*bell(grid(y/8)*9)));
   }
 }else{
   auto lt=(-190-o.z)/dir.z;V loc=o+dir*lt;
   if(abs(loc.x+258)<4&&loc.y<175&&lt<depth)color=V{20,13,7};
 }
 color=color+amber*(52*bell(sqrt(d2)/154.f));
 return color;
}
V trace(V org,V dir,float &depth,float f){
 constexpr float co=.9582449f,si=.285952f;
 V n{0,si,co};
 float k=-org.dot(n)/dir.dot(n);
 V p=org+dir*k;
 float y=p.y*co-p.z*si;
 if(k>0&&y>0&&rect(p.x,y-112,170,112,8)<=0){
  depth=k;return lid(p,y,dir,f);
 }
 if(dir.y<-.001){
  float d=-org.y/dir.y;V l=org+dir*d;
  if(rect(l.x,l.z-119,170,119,12)<=0){
   depth=d;return surface(l,dir,d);
  }
  float e=(-13.f-org.y)/dir.y;
  if(rect(org.x+dir.x*e,org.z+dir.z*e-119,170,119,12)<0){
   depth=e;return gray(21)+amber*(26*bell((l.x+125)*.021f));
  }
 }
 return world(org,dir,depth);
}
void pyramid(){
 V*src=base;
 for(int k=0;k<5;k++){
  int w=W>>(k+1),h=H>>(k+1),pw=W>>k;
  V* dst=levels[k];
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){
   auto p=src+(y*2)*pw+x*2;
   dst[y*w+x]=(p[0]+p[1]+p[pw]+p[pw+1])*.25f;
  }
  src=dst;
 }
}
V sample(int l,float x,float y){
 int w=W>>l,h=H>>l;
 V* src=l==0?base:levels[l-1];
 float u=clamp((x+.5f)/(1<<l)-.5f,0.f,w-1.01f),v=clamp((y+.5f)/(1<<l)-.5f,0.f,h-1.01f);
 int a=int(u),b=int(v);
 V*q=src+b*w+a;
 return lerp(lerp(q[0],q[1],u-a),lerp(q[w],q[w+1],u-a),v-b);
}
V lensBlur(float x,float y,float r){
 if(r<=.3f)return base[int(y)*W+int(x)];
 float level=clamp(log2f(r+1.f)*1.07f-.32f,0.f,4.99f);int k=int(level);
 return lerp(sample(k,x,y),sample(k+1,x,y),level-k);
}
void render(int f){
 char s[128];sprintf(s,"/tmp/cinema/%d.rgba",f);display.load(s);
 average={};
 for(int y=65;y<620;y+=10)for(int x=40;x<1040;x+=10)average=average+display.pixels[y][x].v()*(1.f/5600);
 Lens cam(f);
 const int spp=getenv("FAST")?1:5;
 Lens shots[5]={cam,cam,cam,cam,cam};
 for(int n=0;n<spp;n++){
   float dt=(n-spp/2)*.121f;
   if((dt>0&&(f==98||f==111||f==124||f==380))||(dt<0&&(f==99||f==112||f==125||f==381)))dt*= -1;
   shots[n]=Lens(f+dt<0?400+f+dt:f+dt);
 }
 #pragma omp parallel for schedule(dynamic,12)
 for(int j=0;j<H;j++){
  for(int i=0;i<W;i++){
   V sum{};
   for(int m=0;m<spp;m++){
    auto &c=shots[m];
    float a=i+.5f-W*.5f+(m-2)*.167f,b=c.offset-j-.5f+(((m*2+3)%5)-2)*.171f;
    float barrel=1.f+.012f*(sq(a*.001f)+sq(b*.001f));
    V dir=(c.look+(c.across*a+c.up*b)*barrel)*(1/c.focal);
    float dist;
    V col=trace(c.origin,dir,dist,f);
    sum=sum+col;
    if(m==spp/2)depth[j*W+i]=dist;
   }
   base[j*W+i]=sum*(1.f/spp);
  }
 }
 pyramid();
 #pragma omp parallel for schedule(dynamic,12)
 for(int j=0;j<H;j++){
  uint32_t state=65383199u*(j+1)+484161*f;
  for(int i=0;i<W;i++){
   float dist=depth[j*W+i];
   float blur=abs(1-cam.focus/dist)*21.f;
   if(dist<cam.focus)blur*=.83f;
   float radius=max(.25f,blur-.73f);
   V c=lensBlur(i,j,radius);
   V glow=sample(5,i,j);
   c=c+V{max(0.f,glow.x-82),max(0.f,glow.y-78),max(0.f,glow.z-81)}*.165f;
   float vign=1-.26f*sq((i-540)/960.f)-.23f*sq((j-884)/1035.f);
   c=c*vign;
   float grain=((int(randInt(state)&255)+int(randInt(state)&255))-255)*.0138f;
   float rgb[]={c.x,c.y,c.z};
   for(int ch=0;ch<3;ch++){
    float v=rgb[ch];
    if(v>212)v=212+43*(v-212)/(v-169);
    out[j][i][ch]=byte8(clamp(v+grain+.5f,0.f,255.f));
   }
  }
 }
}
int main(int argc,char**argv){
 letters.load("keyboard.raw");art.load("poster.raw");
 auto fp=fopen("keys.bin","rb");if(!fp||fread(keymap,1,sizeof(keymap),fp)!=sizeof(keymap))return 2;fclose(fp);
 for(int f=argc>1?atoi(argv[1]):0;f<(argc>2?atoi(argv[2]):400);f++){
  render(f);fwrite(out,1,sizeof(out),stdout);if(f%30==0)fprintf(stderr,"frame %d\n",f);
 }
}
