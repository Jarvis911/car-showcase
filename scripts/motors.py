"""Sound design for the road films. Only procedural audio, no recordings.

python scripts/motors.py /tmp/stems [--install]
Requires NumPy, SciPy and FFmpeg. All stems are stereo float WAV at 48 kHz.
"""

import math
from pathlib import Path
import sys
import subprocess

import numpy as np
from scipy import signal
from scipy.io import wavfile
from scipy.interpolate import PchipInterpolator

rate = 48000
tau = 2 * math.pi
beat = 60 / 96
# Cycles, usable RPM range and resonances of the modeled exhaust systems
profiles = {
    "porsche": (6, 8400, 207, 470, 1204),
    "centenario": (12, 8480, 302, 694, 1548),
    "laferrari": (12, 9030, 265, 850, 2204),
    "supra": (6, 7280, 149, 331, 863),
}


def filt(x, cutoff, kind="lowpass", order=2):
    sections = signal.butter(order, cutoff, kind, fs=rate, output="sos")
    return signal.sosfilt(sections, x, axis=0)


def rms(x):
    return np.sqrt(np.mean(x * x))


def norm(x):
    return x / (rms(x) + 1e-10)


def ease(t):
    a = np.clip(t, 0, 1)
    return a * a * (3 - 2 * a)


def accelerate(name, duration, pitches, seed):
    """A four-stroke combustion sequence and resonant exhaust banks.

    Each bank has a small phase delay and its own modulation. Summing the
    banks produces the correct number of pulses per crank revolution.
    """
    rng = np.random.default_rng(seed)
    cylinders, redline, body, pipe, intake = profiles[name]
    n = int(round(rate * duration))
    t = np.arange(n) / rate

    def noise(hz, channels=1):
        shape = n if channels == 1 else (n, channels)
        return norm(
            filt(
                rng.normal(size=shape),
                hz,
                "bandpass" if isinstance(hz, list) else "lowpass",
            )
        )

    lane = np.asarray(pitches, dtype=float)
    speed = PchipInterpolator(lane[:, 0], lane[:, 1])(t / duration)
    gradient = np.gradient(speed) * rate
    load = 0.38 + 0.36 * np.tanh(gradient * 5) + 0.23 * ease(speed)
    rpm = speed * redline * (1 + 0.0023 * noise(31) + 0.0008 * noise(103))
    crank = np.cumsum(rpm * (tau / 60 / rate))
    # Rasp varies with throttle and is much quieter on the overrun.
    grit = noise([40, 1800]) * (0.16 + 0.051 * load)
    compression = 1.2 + 0.69 * load + 0.19 * np.sin(crank * 0.5)
    banks = []
    for s in [-1, 1]:
        phase = (
            crank * (cylinders / 4)
            + (s + 1) * math.pi * 0.5
            + s * (0.18 + 0.1 * np.sin(crank))
        )
        phase += 0.014 * noise(96) + 0.022 * np.sin(crank * 0.5)
        # A short attack wave followed by pressure release in a tuned tube.
        pulse = np.sin(phase) * 0.47 + np.sin(phase * 2 - 0.29)
        pulse += 0.26 * np.sin(phase * 3 + 1.4) + 0.19 * np.sin(phase * 4 + 0.7)
        pulse += 0.27 * np.sin(phase * 0.5 + 1.49 * s) + 0.12 * np.sin(phase * 7)
        burst = np.maximum(0.0, np.cos(phase)) ** 4
        gas = (
            np.tanh((pulse + grit) * compression * 0.9)
            + burst * noise([420, 4380]) * 0.58
        )
        gas *= (
            1
            + 0.11 * np.sin(crank)
            + 0.097 * np.sin(crank * 0.5 + s * 0.77)
            + 0.064 * noise(41)
        )
        banks.append(gas)
    motor = np.stack([banks[0] + banks[1] * 0.65, banks[1] + banks[0] * 0.65], axis=1)
    roar = 0.73 * norm(filt(motor, [body * 0.61, body * 1.62], "bandpass"))
    roar += 0.71 * norm(filt(motor, [pipe * 0.73, pipe * 1.38], "bandpass"))
    roar += (0.15 + 0.48 * load[:, None]) * norm(
        filt(motor, [intake * 0.58, intake * 1.4], "bandpass")
    )
    roar += norm(filt(motor, [1940, 4870], "bandpass")) * (
        0.024 + 0.109 * load[:, None]
    )
    surge = 0.59 * noise([84, 405], 2) + 0.26 * noise([630, 2287], 2)
    surge += 0.43 * noise([120, 710])[:, None]
    roar += (0.5 + 0.12 * load[:, None]) * surge
    roar += (0.29 * np.sin(crank) + 0.18 * np.sin(crank * 0.5 - 0.6))[:, None]
    roar = np.tanh(0.62 * roar) * (0.45 + 0.42 * load + 0.065 * noise(11))[:, None]
    # Pressure release, soft clutches and the Supra's compressor.
    lift = ease((-gradient - 0.35) / 1.58)
    gear = lift * (0.35 * noise([60, 190]) + 0.21 * noise([240, 1433]))
    roar += gear[:, None]
    if name == "supra":
        whistle = np.sin(np.cumsum(tau * (0.6 + speed) * 1940 / rate)) * (
            0.013 + 0.024 * load
        )
        breath = lift * (0.32 + 0.23 * np.sin(t * tau * 16)) * noise([4100, 7300])
        roar += (whistle + breath)[:, None]
    proximity = (
        0.31 * noise([47, 146], 2)
        + 0.15 * noise([370, 830], 2)
        + 0.079 * noise([2740, 9110], 2)
    )
    echo = np.zeros_like(roar)
    for dt, amount in [(0.029, 0.22), (0.071, 0.11), (0.112, 0.077), (0.176, 0.048)]:
        m = round(dt * rate)
        echo[m:] += amount * roar[:-m, ::-1]
    if name == "centenario":
        echo *= 1.55
    wide = roar + echo + proximity
    return norm(wide) * ease(t / 0.037)[:, None] * ease((t[-1] - t) / 0.11)[:, None]


def world():
    """The cut points are the same 96 BPM beats used by world-cut.js."""
    audio = np.zeros((30 * rate, 2))
    rng = np.random.default_rng(8911)
    accents = [
        (
            "porsche",
            0,
            5.7,
            0.038,
            [(0, 0.526), (0.48, 0.879), (0.535, 0.669), (0.93, 0.914), (1, 0.741)],
        ),
        (
            "centenario",
            12,
            6.1,
            0.032,
            [(0, 0.49), (0.468, 0.93), (0.504, 0.691), (0.82, 0.921), (1, 0.718)],
        ),
        (
            "laferrari",
            24,
            7.42,
            0.026,
            [
                (0, 0.5),
                (0.37, 0.84),
                (0.4, 0.641),
                (0.74, 0.894),
                (0.773, 0.69),
                (1, 0.83),
            ],
        ),
        (
            "supra",
            36,
            7.5,
            0.034,
            [
                (0, 0.45),
                (0.457, 0.847),
                (0.487, 0.586),
                (0.88, 0.946),
                (0.911, 0.581),
                (1, 0.548),
            ],
        ),
        ("porsche", 46, 2, 0.029, [(0, 0.41), (0.87, 0.646), (1, 0.527)]),
    ]
    for i, (name, first, beats, level, curve) in enumerate(accents):
        sample = accelerate(name, beats * beat, curve, 53 + i)
        start = round(rate * beat * first)
        audio[start : start + len(sample)] += sample * level
    # Air past the lens and reflections at the transitions. The pitch
    # descends through the cut and the noise travels across the stereo field.
    for i, step in enumerate([4, 9, 12, 18, 24, 31, 36, 43, 46]):
        t = np.arange(round(rate * 0.93)) / rate
        relative = t - 0.373
        sweep = np.exp(-(relative**2) / 0.029)
        pan = 0.64 * np.tanh(relative * 7) * (-1) ** i
        hiss = rng.normal(size=len(t))
        y = norm(filt(hiss, [110, 730], "bandpass")) + 0.36 * norm(
            filt(hiss, [650, 3380], "bandpass")
        )
        y += np.sin(np.cumsum(tau / rate * (147 - 68 * np.tanh(relative * 16))))
        start = round(rate * (beat * step - 0.373))
        audio[start : start + len(t)] += (
            np.stack([1 - pan, 1 + pan], axis=1) * (y * 0.029 * sweep)[:, None]
        )
    return filt(audio, 46, "highpass")


if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.mkdir(exist_ok=True, parents=True)
    fx = world()
    wavfile.write(out / "motors.wav", rate, fx.astype("float32"))
    print("Motor stem RMS", rms(fx), "peak", np.max(abs(fx)))
    source = Path(__file__).resolve().parent
    subprocess.run(
        [sys.executable, source / "afterglow.py", "--long", out / "score.wav"],
        check=True,
    )
    ffmpeg = ["ffmpeg", "-v", "error", "-y"]
    subprocess.run(
        [
            *ffmpeg,
            "-i",
            out / "score.wav",
            "-i",
            out / "motors.wav",
            "-filter_complex",
            "amix=inputs=2:weights='0.92 1.12':normalize=0,alimiter=limit=0.85:level=0:latency=1",
            "-c:a",
            "pcm_f32le",
            out / "tour.wav",
        ],
        check=True,
    )
    if "--install" in sys.argv:
        subprocess.run(
            [
                *ffmpeg,
                "-i",
                out / "tour.wav",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-movflags",
                "+faststart",
                "-metadata",
                "title=Afterglow (World Tour)",
                source.parent / "public/tour/afterglow-tour.m4a",
            ],
            check=True,
        )
