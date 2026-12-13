import numpy as np
from scipy import signal as sig
from scipy.io import wavfile
sr=48000
N=640000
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
 start=round(at*20000)%N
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
def cow(at,k,vel=1,length=.33,pan=0):
 t=clock(length+.14);fr=hz(k);p=2*pi*(fr*t+.078*(1-np.exp(-200*t))+.01*np.sin(43*t))
 # Dual oscillator cowbell with bandpass resonator and overloaded tape.
 bright=.83*np.exp(-10*t)+.17
 a=np.tanh(5.6*np.sin(p))+.81*np.tanh(4.9*np.sin(p*1.485+.12))
 a=.64*eq(a,[fr*.93,fr*1.63],n=2)+.21*eq(a,5600,'lowpass')*bright
 a+=.12*np.sin(p*2.94)*np.exp(-t*36)+eq(noise(t),[1200,7400])*.34*np.exp(-t*180)
 a=np.tanh(a*2.7)*(.38*np.exp(-t*69)+.77*np.exp(-t*2.96/length))*gate(t,.001,.045)
 a=eq(a,[250,6200])
 send(bells,at,a,.246*vel,pan)
 send(bells,at+.75,a,.059*vel,.56)
 send(bells,at+1.5,a,.023*vel,-.6)
def boom(at,step,d,glide=None):
 t=clock(d*60/144)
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
for i in range(4):
 for j,(s,n,g) in enumerate(hook):
  beat=i*8+s
  if 21.8<beat<26 or (i==0 and s==7.5):continue
  if i==1 and s>=4:n={4:81,4.75:80,5:78,5.5:76,6:75,6.5:73,6.75:72,7:73,7.5:76}[s]
  if i==2 and s>=4:n-=5
  if i==3 and s>=6:n={6:78,6.5:76,6.75:73,7:69,7.5:73}[s]
  cow(beat,n,g,.40 if s%1==0 else .235,.095*np.sin(j*2))
  if s in (0,2,4,6):cow(beat,n-12,g*.54,.52,-.09)
for i in [0,4,8,12,16,20,24,28]:
 pattern=[0,1,2,3] if i in (0,8,12,28) else [0,1,1.75,2.5,3]
 for j in pattern:
  if i==24 and j<2:continue
  if i==20 and j>1:continue
  kick(i+j,.78 if j%1 else 1)
 for j in [1,3]:
  if 21<i+j<26:continue
  snap(i+j,.92)
 for j in range(16):
  at=i+j*.25
  if 22<at<25.5:continue
  if j%4==2:hat(at,1.1,17)
  elif j%2==0:hat(at,.67)
  elif j in (3,11,13,15):hat(at+.023,.41,87)
for a in [3.5,7.5,15.5,21.5,25.5,29.5,31.5]:
 for i in range(6):hat(a+i/12,.41+i*.09,96)
for a in [0,8,16,24]:
 for j,k,d,end in [(0,30,1.38,0),(1.5,30,.41,0),(2,30,.73,0),(2.75,30,1.2,37),(4,26,.91,0),(5,26,.73,0),(5.75,28,.68,0),(6.5,28,.45,0),(7,25,.91,30)]:
  if 21.5<a+j<26:continue
  if a==24 and j>=4:k+=4 if j<6 else 0
  boom(a+j,k,d,end)
# Time-stretched, hazy background chords.
for at,keys in [(0,[54,61,69]),(4,[50,57,66]),(6,[52,59,68]),(8,[54,61,69]),(12,[50,57,66]),(14,[49,56,65]),(16,[54,61,69]),(20,[50,57,66]),(22,[52,59,68]),(24,[49,56,65]),(26,[54,61,69]),(28,[54,61,69]),(30,[49,56,65])]:
 t=clock(1.92 if at in (0,8,16) else 1.09)
 for k in keys:
  for side in [-1,1]:
   p=2*pi*hz(k)*t*(1+side*.0034)+.094*np.sin(16*t)
   s=sum(np.sin(h*p)/(h**1.06) for h in range(1,8))
   send(atmos,at-.16,s*gate(t,.18,.42),.023,side*.76)
for at in [0,2,8,12,16,19,26,30.5]:
 t=clock(.81)
 send(atmos,at,eq(noise(t),[6500,11300])*np.exp(-7*t)*gate(t,.0005,.04),.126,.11)
 t=clock(.38)
 send(atmos,at-.92,eq(noise(t),[800,6800])*np.exp((t-.38)*9)*gate(t,.04,.011),.089,-.1)
space(bells,.21,.96);space(drums,.09,.36);space(atmos,.3,1.64)
u=np.arange(N)/20000
duck=(1-.68*np.exp(-10*(u%1)))[:,None]
pad=(1-.59*np.clip((u-21.95)*2,0,1)*np.clip((26-u)*2,0,1))[:,None]
lead=np.tanh((bells+atmos)*1.61)*.81
f=eq(lead,1150,'lowpass')
tone=np.clip((u-21.9)*1.58,0,1)*np.clip((26.1-u)*2,0,1)
lead+=tone[:,None]*(f-lead)
score=(drums+hats+(lead+sub)*duck)*pad
_,raw=wavfile.read('mechanical.wav')
fx=raw.astype(float)/32768.
combined=eq(score+fx*.57,28,'highpass')
out=np.tanh(1.45*combined)*.91
out[:100]*=np.linspace(0,1,100)[:,None];out[-126:]*=np.linspace(1,0,126)[:,None]
wavfile.write('drift.wav',sr,(out*32767).astype('int16'))
