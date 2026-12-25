"""Prepare a single mono sample bank per engine from private stereo takes.
Run with the directory containing <id>.wav as the first argument.
"""
import json
from pathlib import Path
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly, correlate

root = Path(__file__).resolve().parents[1]
# Starter, low, mid, high and overrun windows in the original Sound effects.
cues = {
    'porsche': [(.83,2.54),(3.55,5.44),(7.89,8.94),(10.68,11.91),(12,13.84)],
    'supra': [(.14,1.79),(2.60,5.38),(7.38,8.87),(10.77,11.76),(12.18,13.81)],
    'centenario': [(.91,2.91),(3.85,5.32),(7.24,8.65),(10.51,11.91),(12.04,13.82)],
    'p1': [(.53,2.25),(2.63,5.34),(7.21,8.50),(9.8,11.96),(12.07,13.77)],
    'laferrari': [(.51,2.01),(2.16,5.27),(7.54,8.34),(10.54,11.5),(12.15,13.73)]
}
rate=32000
def sustain(x):
    # Match phase at the join, then overlap adjacent cycles with a cosine taper.
    n=int(rate*.105)
    ref=x[:n]
    end=x[-n-int(.123*rate):]
    score=correlate(end,ref,mode='valid')/np.sqrt(np.maximum(1.e-9,correlate(end*end,np.ones(n),mode='valid')))
    j=len(x)-len(end)+np.argmax(score)
    w=.5-.5*np.cos(np.linspace(0,np.pi,n))
    return np.r_[x[n:j],x[j:j+n]*(1-w)+ref*w]

def bank(name,segments):
    fs,y=wavfile.read(Path(sys.argv[1])/(name+'.wav'))
    x=resample_poly(y.mean(axis=1)/32768.,rate,fs)
    x=sosfilt(butter(2,31,'highpass',fs=rate,output='sos'),x)
    result=[]; ranges=[]
    for i,(a,b) in enumerate(segments):
        clip=x[round(a*rate):round(b*rate)].copy()
        if 0<i<4:
            clip=sustain(clip)
        else:
            clip[:512]*=np.linspace(0,1,512)
            clip[-5500:]*=np.linspace(1,0,5500)
        gain=min(.165/max(1.e-7,clip.std()),.96/np.max(abs(clip)))
        clip*=gain
        start=sum(len(c) for c in result)
        ranges.append([start/rate,(start+len(clip))/rate])
        result.extend((clip,np.zeros(256)))
        assert np.all(np.isfinite(clip)) and clip.std()>.05
    wavfile.write(root/'public/tour'/('stand-'+name+'.wav'),rate,(32767*np.concatenate(result)).astype('<i2'))
    return ranges
ranges={name:bank(name,segments) for name,segments in cues.items()}
(root/'src/workshop/samples.json').write_text(json.dumps(ranges,indent=2)+'\n')
