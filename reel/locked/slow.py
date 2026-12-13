import numpy as np, scipy.signal as sig
from scipy.io import wavfile
R=48000
N=1440000
beat=R*60/96
rng=np.random.default_rng(992)
sfx=np.zeros((N,2));music=sfx.copy();kit=sfx.copy();air=sfx.copy()
pi=np.pi
def tspan(seconds):return np.arange(round(R*seconds))/R
def wave(t,hz):return np.sin(2*pi*t*hz)
def noise(t):return rng.normal(0,1,len(t))
def pitch(k):return 440*2**((k-69)/12)
def unit(a):return a/max(.0000001,max(abs(a.min()),abs(a.max())))
def filt(a,band,kind='bandpass',order=2):return sig.sosfilt(sig.butter(order,band,btype=kind,output='sos',fs=R),a)
def bp(a,x,y):return unit(filt(a,[x,y]))
def gate(t,d,c=.006,release=.026):return np.minimum(1,t/c)*np.clip((d-t)/release,0,1)
def add(bus,F,a,amp,pan=0):
 pos=round(F*1600)%N
 v=np.asarray(a)[:,None]*np.sqrt([1-pan,1+pan])*amp
 n=min(len(a),N-pos);bus[pos:pos+n]+=v[:n]
 if n<len(a):bus[:len(a)-n]+=v[n:]
def echo(bus,F,a,amp,pan):
 add(bus,F,a,amp,pan)
 for k in range(1,5):add(bus,F+k*9.375,a,amp*.31**k,(-1)**k*.52)
# Trackpad switch and detent
def click(f):
 t=tspan(.068)
 a=bp(noise(t),1700,9200)
 b=wave(t,1340)+.4*wave(t,3520)+.55*wave(t,2160)
 v=unit((a+.29*b)*np.exp(-t*296)+wave(t,540)*np.exp(-t*170)*.21)
 add(sfx,f-.28,v,.39,-.125);add(sfx,f+1.55,v[::-1][::-1],.13,.135)
for f in [33,74,114,165,191,224,243,263,294,332,377,408,425,479,524,565,611,679,709,732,756,765,783,820,829]:click(f)
def lock(f,lo,vol):
 t=tspan(.27)
 for j in range(3):
  v=(.41*bp(noise(t),1000,9000)+.31*wave(t,lo*(3+j*.14))+.12*wave(t,lo*6.81))*np.exp(-t*62)
  add(sfx,f+.66*j,v,vol*[.26,.15,.39][j],j*.17-.2)
 v=(.52*wave(t,lo*.42)+bp(noise(t),240,680)*.78)*np.exp(-t*24)
 add(sfx,f+.7,v,vol*.55)
for f in [35,69,97,136,183,206,219,300,455,481,510,662,695,730,784,820,846]:lock(f,rng.uniform(220,310),.8 if f in [35,206,219,455,481,662,846] else .48)
def swoop(f,d,v,reverse=0):
 t=tspan(d)
 for ch in [-1,1]:
  z=bp(noise(t),380,3200)
  w=bp(noise(t),50,570)
  p=(t/d if not reverse else 1-t/d)
  e=(p**2*(1-p))**1.6*21
  y=(w*.9+z*(.2+.5*p)+np.sin(2*pi*(p*32+44*p**2))*.058)*e
  add(sfx,f-d*30*(.66 if not reverse else .34),y,v,ch*.79)
for f,d,v,r in [(52,.83,.13,0),(85,.71,.12,1),(131,.82,.16,0),(181,.75,.13,1),(208,.79,.14,0),(282,.9,.11,1),(320,.96,.18,1),(355,.82,.11,0),(392,.72,.1,0),(445,.79,.14,0),(498,.63,.15,1),(548,.84,.24,0),(618,.83,.24,1),(685,.61,.1,0),(726,.73,.13,0),(757,.44,.12,1),(788,.49,.1,0),(844,.66,.12,1)]:swoop(f,d,v,r)
# wheel air impact, latches
for start,step,length in [(35,.52,11),(201,.56,9)]:
 for j in range(length):
  t=tspan(.046)
  y=(bp(noise(t),340,4030)+.22*wave(t,587+j*13))*np.exp(-t*156)
  add(sfx,start+j*step,y,.24*(1-.43*j/length),.15)
for i,f in enumerate([224,243,263]):
 t=tspan(.18);h=pitch([86,89,93][i])
 add(sfx,f,.68*wave(t,h)*np.exp(-t*47)*gate(t,.18,.002),.129,-.19+i*.19)
# High revving flat six, three combustion pulses per crank revolution
for side in [-1,1]:
 t=tspan(3.56)
 f=279+t*20
 rise=np.clip((f-293)/17,0,1);fall=np.clip((f-310)/21,0,1)
 sc=lambda x:x*x*(3-2*x)
 rpm=932+7950*np.sin(pi*.5*(sc(rise)-sc(fall)))
 rpm+=19*np.sin(57*t)+10*np.sin(113*t)
 phi=np.cumsum(rpm/(R*60))*2*pi
 phase=phi+side*.067+.023*wave(t,23)
 env=gate(t,3.56,.47,.95)*(.19+.81*np.clip((f-291)/8,0,1))*(1-.58*fall)
 car=0
 for n,a in [(1,.12),(1.5,.39),(2,.21),(3,.97),(4.5,.23),(6,.48),(7.5,.11),(9,.33),(12,.21),(15,.11),(18,.065)]:
  car+=np.sin(phase*n+np.cos(n*7.42))*a
 intake=bp(noise(t),340,2470)*(.85+.45*np.sin(3*phase))
 rev=np.tanh(.96*car+intake*.69)+bp(car,620,1740)*.43
 add(sfx,544,rev*env,.155,side*.86)
# spinning fans
t=tspan(4.05)
add(sfx,332,(bp(noise(t),310,1510)*.8+.12*wave(t,172))*gate(t,4.05,.7,.42),.067)
# Idle and rotating crank under the cutaway.
t=tspan(2.24)
p=2*pi*np.cumsum(45.9+1.26*wave(t,1.65)+.34*wave(t,18))/R
idle=np.sin(p)+.49*np.sin(p*2)+.36*np.sin(3*p)+.27*np.sin(4*p)
add(sfx,765,(idle+.88*bp(noise(t),160,950))*gate(t,2.24,.15,.22),.095)
for i in range(36):
 t=tspan(.043)
 y=bp(noise(t),1000,4280)*np.exp(-t*105)
 add(sfx,765+i*1.69,y,.049,(-1)**i*.35)
import numpy as np
from scipy import signal as sig
from scipy.io import wavfile
sr=48000
N=1440000
shape=(N,2)
bells=np.zeros(shape);drums=np.zeros(shape);hats=np.zeros(shape);sub=np.zeros(shape);atmos=np.zeros(shape)
pi=np.pi
rng=np.random.default_rng(993)
def clock(sec):return np.arange(round(sec*sr))/sr
def hz(m):return 440*2**((m-69)/12)
def noise(t):return rng.standard_normal(len(t))
def norm(a):return a/np.max(abs(a))
def gate(t,atk,rel):return np.clip(t/atk,0,1)*np.clip((t[-1]-t)/rel,0,1)
def eq(a,cut,kind='bandpass',n=2):
 return sig.sosfilt(sig.butter(n,cut,fs=sr,btype=kind,output='sos'),a,axis=0)
def send(bus,at,v,g,p=0):
 start=round(at*30000)%N
 a=g*v[:,None]*np.sqrt([1-p,1+p])
 k=min(N-start,len(v))
 bus[start:start+k]+=a[:k]
 if k<len(v):bus[:len(v)-k]+=a[k:]
def space(bus,amt,tail):
 for side in range(2):
  t=clock(tail)
  ir=eq(noise(t),[280,5900])*np.exp(-t*6/tail)*np.clip((t-.009)/.02,0,1)
  ir/=np.sqrt(np.sum(ir*ir))
  wet=sig.fftconvolve(bus[:,side],ir)
  wet[:len(wet)-N]+=wet[N:]
  bus[:,side]+=wet[:N]*amt
def cow(at,k,vel=1,length=.47,pan=0):
 t=clock(length+.14);fr=hz(k);p=2*pi*(fr*t+.078*(1-np.exp(-200*t))+.01*np.sin(43*t))
 # Dual oscillator cowbell with bandpass resonator and overloaded tape.
 bright=.83*np.exp(-10*t)+.17
 a=np.tanh(5.6*np.sin(p))+.81*np.tanh(4.9*np.sin(p*1.485+.12))
 a=.64*eq(a,[fr*.93,fr*1.63],n=2)+.21*eq(a,5600,'lowpass')*bright
 a+=.12*np.sin(p*2.94)*np.exp(-t*36)+eq(noise(t),[1200,7400])*.34*np.exp(-t*180)
 a=np.tanh(a*2.7)*(.38*np.exp(-t*69)+.77*np.exp(-t*2.96/length))*gate(t,.001,.045)
 a=eq(a,[250,6200])
 send(bells,at,a,.193*vel,pan)
 send(bells,at+.75,a,.051*vel,.56)
 send(bells,at+1.5,a,.019*vel,-.6)
def boom(at,step,d,glide=None):
 t=clock(d*60/96)
 base=hz(step);inst=base*np.ones_like(t)
 if glide:inst+=(hz(glide)-base)*np.clip((t/t[-1]-.57)*3.6,0,1)**2
 p=2*pi*(np.cumsum(inst)/sr+.82*(1-np.exp(-t*46)))
 clean=np.sin(p)
 drive=np.tanh((clean+.39*np.sin(2*p-.12)+.12*np.sin(3*p-.4))*3.18)
 mid=eq(drive,[76,1140])
 a=.83*clean+.51*mid+.12*np.sin(2*p+.24)
 a=eq(a,27,'highpass')*gate(t,.003,.03)*np.exp(-t*.67)
 send(sub,at,a,.47)
def kick(at,vel=1):
 t=clock(.38)
 p=2*pi*(46.25*t+1.47*(1-np.exp(-68*t))+.29*(1-np.exp(-485*t)))
 a=np.sin(p)*1.61*np.exp(-t*13.2)+.44*eq(noise(t),[1200,8300])*np.exp(-t*530)
 a=np.tanh(a*1.56)*gate(t,.00038,.04)
 send(drums,at,a,.83*vel)
def snap(at,vel=1):
 t=clock(.23)
 p=2*pi*(192*t+.54*(1-np.exp(-106*t)))
 crack=eq(noise(t),[1200,9500])
 a=.62*np.sin(p)*np.exp(-t*39)+crack*.52*np.exp(-t*21)
 send(drums,at,np.tanh(a*1.64)*gate(t,.0004,.018),vel*.47)
 for s in [-1,1]:
  z=eq(noise(t),[950,6300])
  envelope=sum((t>p)*np.exp(-np.maximum(0,t-p)*156) for p in [0,.009,.018,.027])
  send(drums,at+.002*s,z*(envelope+.37*np.exp(-t*15)),.24*vel,.7*s)
def hat(at,vel,decay=66):
 t=clock(.33);metal=eq(noise(t),[6550,15200])
 a=metal+.15*np.sin(2*pi*10233*t)
 send(hats,at,a*np.exp(-t*decay)*gate(t,.00035,.01),.144*vel,rng.uniform(-.57,.57))
# Four linked phrases, in F sharp minor.
hook=[(0,78,1),(.75,73,.81),(1,78,.86),(1.5,79,.86),(1.75,78,.82),(2,73,1),(2.75,69,.72),(3,73,.88),(3.5,76,.7),
      (4,78,1),(4.75,81,.8),(5,78,.9),(5.5,76,.85),(6,73,.97),(6.5,69,.65),(6.75,68,.71),(7,66,.79),(7.5,73,.74)]
for i in range(6):
 for j,(s,n,g) in enumerate(hook):
  at=i*8+s
  if 28.75<at<33 or 40.5<at<43.5:continue
  if i in (0,2,4) and j in (3,7,10,15):continue
  if i in (1,5) and s>=4:n={4:81,4.75:80,5:78,5.5:76,6:75,6.5:73,6.75:72,7:73,7.5:76}[s]
  if i==2:n-=5
  if i==4 and s>=4:n-=12
  cow(at,n,g,.59 if s%1==0 else .38,.08*np.sin(j*2))
  if s in (0,2,4,6):cow(at,n-12,g*.51,.67,-.08)
for i in range(0,48,4):
 pattern=[0,1.5,2,3.5] if i%8==0 else [0,1,2.5,3]
 if i==28:pattern=[0,1]
 if i==40:pattern=[0,2.5]
 if i==32:pattern=[1,2,3]
 for j in pattern:kick(i+j,.76 if j%1 else .94)
 for j in [1,3]:
  if 29<i+j<33:continue
  snap(i+j,.79)
 for j in range(16):
  at=i+j*.25
  if 29.5<at<32.75:continue
  if j%4==2:hat(at,.88,23)
  elif j%2==0:hat(at,.54)
  elif j in (3,11,15):hat(at+.034,.38,88)
for a in [7.5,15.5,23.5,32.5,39.5,47.5]:
 for i in range(6):hat(a+i/12,.40+i*.076,98)
for a in range(0,48,8):
 for j,k,d,end in [(0,30,1.44,0),(1.5,30,.44,0),(2,30,.73,0),(2.75,30,1.2,37),(4,26,.91,0),(5,26,1.4,0),(6.5,28,.45,0),(7,25,.91,30)]:
  if 29<=a+j<33 or 40<a+j<43.5:continue
  if a==16:k+=-5;end=end-5 if end else 0
  boom(a+j,k,d,end)
 for start,keys in [(0,[54,61,69]),(4,[50,57,66]),(6,[52,59,68])]:
  t=clock(2.83 if start==0 else 1.51)
  for k in keys:
   for side in [-1,1]:
    p=2*pi*hz(k-(5 if a==16 else 0))*t*(1+side*.0034)+.094*np.sin(16*t)
    sound=sum(np.sin(h*p)/(h**1.06) for h in range(1,8))
    send(atmos,a+start-.16,sound*gate(t,.18,.45),.027,side*.76)
for at in [0,2,8,12,16,20,24,28,33,36,40,44]:
 t=clock(.95)
 send(atmos,at,eq(noise(t),[6000,11100])*np.exp(-6*t)*gate(t,.0005,.04),.097,.11)
 t=clock(.53)
 send(atmos,at-.84,eq(noise(t),[800,6800])*np.exp((t-.53)*8)*gate(t,.04,.011),.084,-.1)
space(bells,.27,1.32);space(drums,.084,.43);space(atmos,.33,1.86);space(sfx,.098,.36)
u=np.arange(N)/30000
duck=(1-.65*np.exp(-10*(u%1)))[:,None]
def pause(start,end):return np.clip((u-start)*1.65,0,1)*np.clip((end-u)*2,0,1)
pad=(1-.61*pause(29,33)-.44*pause(40,44))[:,None]
lead=np.tanh((bells+atmos)*1.68)*.79
lead=eq(lead,5700,'lowpass')
lead+=(pause(28,33)+pause(40,44))[:,None]*(eq(lead,900,'lowpass')-lead)
score=(drums+hats+(lead+sub)*duck)*pad
combined=eq(score+sfx*1.08,28,'highpass')
out=np.tanh(1.40*combined)*.88
out[:200]*=np.linspace(0,1,200)[:,None];out[-200:]*=np.linspace(1,0,200)[:,None]
wavfile.write('slow.wav',sr,(out*32767).astype('int16'))
