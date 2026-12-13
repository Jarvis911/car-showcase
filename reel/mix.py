import numpy as np, scipy.signal as sig
from scipy.io import wavfile
R=48000
N=640000
beat=R*60/144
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
for f in [22,49,77,99,112,125,146,171,236,266,293]:click(f)
def lock(f,lo,vol):
 t=tspan(.27)
 for j in range(3):
  v=(.41*bp(noise(t),1000,9000)+.31*wave(t,lo*(3+j*.14))+.12*wave(t,lo*6.81))*np.exp(-t*62)
  add(sfx,f+.66*j,v,vol*[.26,.15,.39][j],j*.17-.2)
 v=(.52*wave(t,lo*.42)+bp(noise(t),240,680)*.78)*np.exp(-t*24)
 add(sfx,f+.7,v,vol*.55)
for f in [23,46,65,87,96,148,220,237,256,358]:lock(f,rng.uniform(220,310),.8 if f in [23,87,96,220,237,358] else .48)
def swoop(f,d,v,reverse=0):
 t=tspan(d)
 for ch in [-1,1]:
  z=bp(noise(t),380,3200)
  w=bp(noise(t),50,570)
  p=(t/d if not reverse else 1-t/d)
  e=(p**2*(1-p))**1.6*21
  y=(w*.9+z*(.2+.5*p)+np.sin(2*pi*(p*32+44*p**2))*.058)*e
  add(sfx,f-d*30*(.66 if not reverse else .34),y,v,ch*.79)
for f,d,v,r in [(34,.68,.18,0),(57,.52,.15,1),(90,.61,.25,0),(134,.65,.13,1),(164,.75,.18,1),(189,.66,.16,0),(214,.6,.22,0),(249,.48,.18,1),(282,.82,.31,0),(329,.68,.31,1),(362,.6,.12,0)]:swoop(f,d,v,r)
# wheel air impact, latches
for start,step,length in [(23,.46,11),(84,.47,9)]:
 for j in range(length):
  t=tspan(.046)
  y=(bp(noise(t),340,4030)+.22*wave(t,587+j*13))*np.exp(-t*156)
  add(sfx,start+j*step,y,.24*(1-.43*j/length),.15)
for i,f in enumerate([99,112,125]):
 t=tspan(.18);h=pitch([86,89,93][i])
 add(sfx,f,.68*wave(t,h)*np.exp(-t*47)*gate(t,.18,.002),.129,-.19+i*.19)
# High revving flat six, three combustion pulses per crank revolution
for side in [-1,1]:
 t=tspan(2.37)
 f=279+t*30
 rise=np.clip((f-293)/17,0,1);fall=np.clip((f-310)/21,0,1)
 sc=lambda x:x*x*(3-2*x)
 rpm=932+7950*np.sin(pi*.5*(sc(rise)-sc(fall)))
 rpm+=19*np.sin(57*t)+10*np.sin(113*t)
 phi=np.cumsum(rpm/(R*60))*2*pi
 phase=phi+side*.067+.023*wave(t,23)
 env=gate(t,2.37,.29,.73)*(.19+.81*np.clip((f-291)/8,0,1))*(1-.58*fall)
 car=0
 for n,a in [(1,.12),(1.5,.39),(2,.21),(3,.97),(4.5,.23),(6,.48),(7.5,.11),(9,.33),(12,.21),(15,.11),(18,.065)]:
  car+=np.sin(phase*n+np.cos(n*7.42))*a
 intake=bp(noise(t),340,2470)*(.85+.45*np.sin(3*phase))
 rev=np.tanh(.96*car+intake*.69)+bp(car,620,1740)*.43
 add(sfx,279,rev*env,.155,side*.86)
# spinning fans
t=tspan(1.83)
add(sfx,164,(bp(noise(t),310,1510)*.8+.12*wave(t,172))*gate(t,1.83,.7,.42),.067)
# dark plucked bell response
def bell(k,p,v,octave=False):
 t=tspan(1.35);h=pitch(k)
 z=2*pi*h*t
 ring=np.sin(z+1.52*np.sin(2.003*z)*np.exp(-11*t)+.46*np.sin(3.43*z)*np.exp(-16*t))
 ring+=.58*np.sin(z*1.496+.98*np.sin(2*z)*np.exp(-20*t))+.27*np.sin(z*2.01)+.13*np.sin(z*3.99)
 ring=np.tanh(ring*1.59)*np.exp(-8.7*t)*gate(t,1.35,.0016)
 echo(music,p,ring,v,.19*np.sin(k))
 if octave:echo(music,p+.13,wave(t,h*2.004)*np.exp(-7.35*t)*gate(t,1.35),v*.32,-.28)
# two-bar call and response, cut the drums for the interior
motif=[(0,77,1),(3,72,.65),(6,76,.83),(7,77,.67),(10,80,1),(12,79,.65),(14,76,.7),(16,77,1),(19,72,.77),(22,68,.8),(24,70,.8),(26,72,.85),(29,76,.75),(30,72,.63)]
for b in range(4):
 for idx,(step,k,gain) in enumerate(motif):
  F=100*b+step*3.125
  if 270<F<324 or 181<F<198 or 65<F<75:continue
  if b==1 and step<11:k+=12 if step in [0,6,10] else 0
  if b==3 and step>=22:k={22:77,24:79,26:80,29:79,30:76}[step]
  bell(k,F,.143*gain,idx%3==0)
for F,keys in [(0,[53,60,68,72]),(100,[49,56,65,68]),(200,[50+1,58,67,70]),(300,[48,55,64,70])]:
 for idx,k in enumerate(keys):
  t=tspan(4.14)
  h=pitch(k);pan=[-.56,.56,-.23,.21][idx]
  a=sum([wave(t,h*i*.997)/i**1.23+wave(t,h*i*1.004)/i**1.23 for i in range(1,7)])
  add(air,F-2,a*gate(t,4.14,.38,.96),.026,pan)
def bass(F,k,d):
 t=tspan(d/30);hz=pitch(k)
 p=2*pi*(t*hz+.58*(1-np.exp(-99*t)))
 a=np.sin(p)+.21*np.sin(2*p)+.18*np.sin(3*p)+.12*np.sin(5*p)
 a=.48*np.sin(p)+.65*np.tanh(2.1*a)
 add(music,F,a*gate(t,d/30,.003,.051),.32)
def kick(F,g=1):
 t=tspan(.39);p=2*pi*(49*t+1.66*(1-np.exp(-66*t))+.29*(1-np.exp(-550*t)))
 a=1.1*np.sin(p)*np.exp(-10*t)+bp(noise(t),2200,9000)*np.exp(-t*540)*.36
 add(kit,F,np.tanh(1.65*a)*gate(t,.39,.00032),g*.685)
def clap(F,v):
 t=tspan(.21)
 a=bp(noise(t),980,9300)
 e=sum(np.exp(-np.maximum(t-i,0)*235)*(t>i) for i in [0,.008,.017,.029])+.45*np.exp(-t*19)
 add(kit,F,(a*e+wave(t,190)*np.exp(-t*32)*.36),.49*v)
for bar,k in enumerate([29,29,25,25,27,27,24,24]):
 for j in [0,6,10,12] if bar%2==0 else [0,3,8,12,14]:
  F=bar*50+j*3.125
  if 265<F<325 or 175<F<200 or 63<F<75:continue
  kick(F,1 if j in [0,8,12] else .68)
  n= k if j<10 else (k+7 if j==10 else k)
  bass(F,n,10.7 if j in (0,8,12) else 5.6)
 for j in [4,12]:
  if not 265<bar*50+j*3.125<325:clap(bar*50+j*3.125,1)
 for j in range(16):
  F=bar*50+j*3.125
  if 277<F<325 or 183<F<192:continue
  if j%2==1 and j not in (3,11,15):continue
  t=tspan(.15)
  hat=bp(noise(t),6600,14400)*np.exp(-t*(28 if j in [2,10] else 114))
  add(kit,F+(.32 if j%2 else 0),hat,.153 if j%2==0 else .078,.43*np.sin(j*18))
for F in [50,100,200,325]:
 t=tspan(1.55)
 add(kit,F,bp(noise(t),4700,11100)*np.exp(-5.8*t),.12,.2)
# Loop-compatible short room reflection and ducking
def space(a):
 for i in range(13):
  shift=rng.integers(960,12000)
  a+=np.roll(a[:,::-1],shift,axis=0)*(.056*np.exp(-shift/6700))
space(sfx);space(music)
pos=np.arange(N)/1600
pump=1-.5*np.exp(-(pos%12.5)*.49)
duck=1-.45*np.clip((pos-283)/10,0,1)*np.clip((335-pos)/16,0,1)
beatmix=(kit+(music+air)*pump[:,None])*duck[:,None]
def write(name,y):
 a=filt(y.T[0],31,'highpass');b=filt(y.T[1],31,'highpass')
 res=np.tanh(np.array([a,b]).T*1.31)*.9
 res[:160]*=np.linspace(0,1,160)[:,None];res[-160:]*=np.linspace(1,0,160)[:,None]
 wavfile.write(name+'.wav',R,(res*32767).astype('int16'))
write('original',beatmix+sfx*1.19)
write('mechanical',sfx*1.61)
