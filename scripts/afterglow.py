"""Synthesize the 96 BPM film score. No samples or network downloads.

Run with Python, NumPy, SciPy and FFmpeg to regenerate the 15s AAC stem.
Pass --long FILE.wav for the 30s cut with a variation at the halfway mark.
"""

import sys
from pathlib import Path
import subprocess

import numpy as np
from scipy import signal
from scipy.io import wavfile

rng = np.random.default_rng(2511)
rate = 48000
tempo = 96
beat = 60 / tempo
bars = 12 if "--long" in sys.argv else 6
N = round(rate * beat * bars * 4)
tau = 2 * np.pi
dry, room, drums = [np.zeros((N, 2)) for _ in range(3)]
duck = np.ones(N)


def times(seconds):
    return np.arange(round(rate * seconds)) / rate


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def env(t, attack=0.002, release=0.026):
    return np.minimum(t / attack, 1) * np.minimum((t[-1] - t) / release, 1)


def filtered(samples, cutoff, kind="lowpass", order=2):
    return signal.sosfilt(
        signal.butter(order, cutoff, kind, fs=rate, output="sos"), samples, axis=0
    )


def lay(track, step, samples, gain=1.0, pan=0.0):
    offset = round(step * beat * rate)
    stereo = (
        (samples if samples.ndim > 1 else samples[:, None])
        * gain
        * np.sqrt([1 - pan, 1 + pan])
    )
    if offset < 0:
        stereo = stereo[-offset:]
        offset = 0
    if offset >= N:
        return
    n = min(len(stereo), N - offset)
    track[offset : offset + n] += stereo[:n]
    if n < len(stereo):
        track[: len(stereo) - n] += stereo[n:]


def bell(step, key, volume, decay=0.24):
    # Detuned rectangular oscillators and a pitched metal impact.
    t = times(1.5)
    f = hz(key)
    a = tau * (f * t + 0.076 * (1 - np.exp(-t * 95)))
    sustain = 0.91 * np.sin(a) + 0.48 * np.sin(1.497 * a) + 0.26 * np.sin(2.76 * a)
    clang = 0.42 * np.sin(3.09 * a) + 0.36 * np.sin(a * 2.022 + 0.84 * np.sin(24 * t))
    tone = np.tanh(2.17 * sustain) + clang * np.exp(-16 * t)
    tone *= env(t, 0.0009, 0.087) * np.exp(-t / decay)
    tone = filtered(tone, 3910)
    lay(dry, step, tone, volume, 0.095 * np.sin(step * 7))
    lay(room, step, tone, volume * 0.78)
    lay(room, step + 0.75, tone, volume * 0.29, -0.74)
    lay(room, step + 1.50, tone, volume * 0.19, 0.76)


def bass(step, key, beats, glide=0):
    t = times(beats * beat)
    pitch = hz(key) * np.exp(0.69 * np.exp(-t / 0.012))
    pitch *= 2 ** (glide * np.clip((t - t[-1] + 0.117) / 0.109, 0, 1) / 12)
    phase = np.cumsum(tau / rate * pitch)
    thump = np.sin(phase + 0.12 * np.sin(phase * 2)) + 0.37 * np.sin(phase * 2 + 0.03)
    fuzz = filtered(np.tanh(thump * 3.9), 760)
    x = np.tanh(thump * 1.32) * 0.61 + fuzz * 0.38 + 0.11 * np.cos(phase * 4)
    lay(dry, step, x * env(t, 0.007, 0.021) * np.exp(-0.36 * t), 0.38)


def kick(step, power=1):
    t = times(0.46)
    p = 48 * t + 2.17 * (1 - np.exp(-t / 0.015)) + 1.34 * (1 - np.exp(-t / 0.082))
    click = filtered(rng.normal(size=len(t)), 6200) * 0.23 * np.exp(-310 * t)
    y = np.tanh(1.87 * np.sin(tau * p)) * np.exp(-11.5 * t)
    lay(drums, step, (y + click) * env(t, 0.0004, 0.023), power * 0.83)
    i = round(rate * step * beat)
    n = min(len(t), N - i)
    duck[i : i + n] *= 1 - 0.75 * power * np.exp(-t[:n] * 14)


def snare(step):
    t = times(0.38)
    thump = np.sin(tau * 187 * t + 2.6 * (1 - np.exp(-t * 25))) * np.exp(-t * 25)
    lay(drums, step, thump * env(t, 0.0008), 0.267)
    for n, pan in enumerate([-0.24, 0.41, -0.33, 0.24]):
        noise = rng.normal(size=len(t))
        burst = filtered(noise, [912, 9500], "bandpass")
        burst += 0.56 * filtered(noise, [1230, 2020], "bandpass")
        hit = burst * np.exp(-t * (11 if n == 3 else 78)) * env(t, 0.00067)
        lay(drums, step + 0.011 * n, hit, 0.233, pan)
        lay(room, step + 0.011 * n, hit, 0.27, pan)


def hat(step, loud=0.063, decay=60, pan=0):
    t = times(0.38)
    noise = rng.normal(size=len(t))
    metal = np.sign(np.sin(tau * t * 4371) * np.cos(tau * t * 3190))
    hat = filtered(noise + 0.26 * metal, [6810, 14520], "bandpass")
    lay(drums, step, hat * env(t, 0.0004) * np.exp(-decay * t), loud, pan)


def pad(step, chord):
    t = times(4.8 * beat)
    for i, k in enumerate(chord):
        f = hz(k)
        phase = tau * t * f + 0.049 * np.sin(t * tau * 4.5)
        tone = (
            np.sin(phase)
            + 0.3 * np.sin(2 * phase)
            + 0.31 * np.sin(phase * 1.009)
            + 0.3 * np.sin(phase * 0.997)
        )
        tone = tone * env(t, 0.37, 0.89)
        lay(dry, step, tone, 0.039, 0.7 * np.cos(i * 2.014))
        lay(room, step, tone, 0.062)


def swell(step):
    t = times(1.1)
    shape = env(t, 1.06, 0.012) ** 3
    noise = filtered(rng.normal(size=(len(t), 2)), [480, 6200], "bandpass")
    lay(room, step - 1.76, noise * shape[:, None], 0.18)
    lay(dry, step - 1.76, noise * shape[:, None], 0.085)
    t = times(2.03)
    crash = filtered(rng.normal(size=len(t)), [5780, 12800], "bandpass") * np.exp(
        -t * 3
    )
    lay(drums, step, crash * env(t, 0.005), 0.123, -0.26)


# F minor, with a descending bass and passing chromatic notes.
pads = [
    [53, 60, 68, 72],
    [49, 56, 65, 68],
    [51, 58, 63, 67],
    [48, 55, 64, 70],
    [49, 56, 65, 68],
    [48, 55, 64, 67],
]
patterns = [
    [(0, 65), (0.75, 68), (1.5, 72), (2.5, 70), (3.25, 68), (3.75, 65)],
    [(0, 61), (0.75, 65), (1.5, 68), (2.25, 65), (3, 72), (3.5, 70)],
    [(0, 63), (0.75, 67), (1.5, 70), (2, 75), (2.5, 72), (3.25, 70)],
    [(0, 60), (0.75, 64), (1.5, 67), (2.5, 68), (3, 67), (3.5, 64)],
    [(0, 65), (0.75, 68), (1.5, 72), (2, 77), (2.75, 75), (3.5, 72)],
    [(0, 67), (0.75, 68), (1.5, 67), (2, 64), (2.75, 60), (3.5, 64)],
]
for j in range(bars):
    b = j * 4
    ix = j % 6
    root = [29, 25, 27, 24, 25, 24][ix]
    pad(b, pads[ix])
    mellow = j in (6, 7)
    for n, (u, key) in enumerate(patterns[ix]):
        if mellow and n % 2 == 1:
            continue
        bell(
            b + u,
            key,
            0.157 * (0.7 if mellow else 1) * (0.72 if n % 2 else 0.99),
            0.326 if mellow else 0.217,
        )
        if n % 3 == 0:
            bell(b + u, key - 12, 0.094, 0.324)
        if j >= 9 and n % 2:
            bell(b + u, key + 12, 0.047, 0.123)
    kicks = (
        [0, 1.5, 2.75, 3.25]
        if j % 3 == 0
        else ([0, 1.75, 2.5, 3.5] if j % 3 == 1 else [0, 1.5, 2.75])
    )
    if j in (5, 11):
        kicks = [0, 1.5, 2.5, 3.5]
    if mellow:
        kicks = [0, 2.75]
    for k in kicks:
        kick(b + k, 0.93 if k == 0 else 0.74)
    bass(b, root, 1.47)
    bass(b + 1.5, root, 1.17, 7 if j % 2 else 0)
    bass(b + 2.75, root + (7 if j % 2 == 0 else 0), 0.67)
    bass(b + 3.5, root, 0.47, ([29, 25, 27, 24, 25, 24][(ix + 1) % 6] - root))
    snare(b + 1)
    snare(b + 3)
    for k in range(8):
        delay = 0.018 if k % 2 else 0
        hat(
            b + k * 0.5 + delay,
            (0.067 if k % 2 else 0.099) * rng.uniform(0.83, 1),
            rng.uniform(34, 87),
            rng.uniform(-0.54, 0.54),
        )
        if k in (1, 4):
            hat(b + k * 0.5 + 0.267, 0.054, 87, 0.32)
    hat(b + 2.5, 0.099, 11, -0.39)
    if j % 3 == 2:
        for k in range(5):
            hat(b + 3.5 + k / 10, 0.081 - k * 0.008, 76, 0.66 - k * 0.22)
    if j % 3 == 0:
        swell(b)

# Decorrelate the early reflections on each side, then damp the tail.
wet = np.zeros_like(room)
for d in [0.061, 0.079, 0.143, 0.232, 0.307, 0.47, 0.626, 0.726, 0.851, 1.21]:
    n = round(rate * d)
    wet += np.roll(room[:, ::-1], n, axis=0) * np.exp(-3 * d) * 0.27
ir = rng.normal(size=(rate * 2, 2)) * np.exp(-times(2)[:, None] * 4.66)
ir = filtered(ir, [322, 4600], "bandpass")
tail = signal.fftconvolve(room, ir, mode="full", axes=0) * 0.0043
wet += tail[:N]
wet[: len(tail) - N] += tail[N:]
mix = drums + (dry + 0.63 * filtered(wet, 4900)) * duck[:, None]
mix = filtered(mix, 24, "highpass")
mix = np.tanh(1.6 * mix) * 0.633
mix *= env(times(N / rate), 0.002, 0.026)[:, None]
if "--long" in sys.argv:
    wavfile.write(sys.argv[sys.argv.index("--long") + 1], rate, mix.astype("float32"))
else:
    out = Path(__file__).resolve().parents[1] / "public/tour/afterglow.m4a"
    subprocess.run(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(rate),
            "-ac",
            "2",
            "-i",
            "pipe:0",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            "-metadata",
            "title=Afterglow",
            str(out),
        ],
        input=mix.astype("<f4").tobytes(),
        check=True,
    )
