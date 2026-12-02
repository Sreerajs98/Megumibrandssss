"""Original score, nature sound design and mix for MEGUMI teaser 01 (8 s).

All music and effects are synthesised here (reusing the instruments in tools/audio.py), so there
is no third-party audio. Narration: public/teaser/audio/vo.wav (tools/teaser_tts.py).

Usage:  python3 -I tools/teaser_audio.py
Writes (48 kHz stereo, 24-bit) to public/teaser/audio/:
  stems/narration.wav  stems/music.wav  stems/sfx.wav  teaser-mix-prenorm.wav
Then loudness-normalise (two-pass ffmpeg loudnorm, -14 LUFS / -1 dBTP) -> teaser-mix.wav
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy import signal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audio as A  # noqa: E402  (shared synth instruments)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "teaser", "audio")
SR = A.SR
DUR = 8.0
N = int(SR * DUR)
A.N = N            # make the shared Bus / reverb use the teaser length
A.DUR = DUR
rng = np.random.default_rng(11)
VO_START = 1.45


def fade_tail(x, start, end):
    t = np.arange(x.shape[-1]) / SR
    g = np.cos(0.5 * np.pi * np.clip((t - start) / (end - start), 0, 1)) ** 2
    return x * g


def music():
    pads, keys = A.Bus(), A.Bus()
    # D major colour: Dmaj9 -> Bm(add11) -> Gmaj9 (lift into the leaves)
    pads.add(0.0, A.pad(3.4, [50, 57, 64, 66, 73], attack=1.6, release=1.6, bright=5, vib=0.4), 0.9)
    pads.add(3.0, A.pad(2.3, [47, 54, 62, 64, 69], attack=0.9, release=1.4, bright=5, vib=0.4), 0.85)
    pads.add(4.95, A.pad(3.2, [43, 50, 59, 66, 69, 74], attack=0.7, release=1.5, bright=6, vib=0.5), 0.95)
    # low cello-like root under the cloud dive
    pads.add(3.6, A.pad(1.8, [38], attack=1.0, release=1.0, bright=3, detune=3), 0.5)
    # felt piano motif
    for t0, m, v in [(0.55, 74, 0.45), (1.9, 69, 0.4), (3.05, 78, 0.38), (4.2, 76, 0.36),
                     (5.05, 71, 0.5), (5.08, 74, 0.42), (5.9, 81, 0.32), (6.7, 78, 0.3)]:
        keys.add(t0, A.piano(m, v, 3.5), 1.0, pan=rng.uniform(-0.35, 0.35))
    # glass shimmer on the dew glints
    for t0, m in [(5.85, 93), (6.55, 90), (7.1, 98)]:
        keys.add(t0, A.glass_ting(m, 2.5), 0.22, pan=rng.uniform(-0.6, 0.6))
    ir = A.make_ir(3.6, 3.0, 1.1)
    mix = A.reverb(pads.x, ir, 0.35) * 0.9 + A.reverb(keys.x, ir, 0.55)
    # soft sub swell as we break through the cloud
    sw = A.Bus()
    sw.add(4.85, A.boom(3.2, 52, 38, 1.4), 0.35)
    mix += A.reverb(sw.x, ir, 0.2)
    return fade_tail(mix, 7.2, 8.0)


def chirp(f0, f1, length, trill=0.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = f0 + (f1 - f0) * (t / length) ** 0.7 + trill * np.sin(2 * np.pi * 38 * t) * f0 * 0.03
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.18 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    env = np.sin(np.pi * t / length) ** 1.5
    return s * env


def bird_phrase(base):
    parts, t = [], 0.0
    out = np.zeros(int(1.2 * SR))
    for k in range(rng.integers(3, 6)):
        L = rng.uniform(0.05, 0.11)
        c = chirp(base * rng.uniform(1.0, 1.25), base * rng.uniform(0.7, 0.9), L, trill=rng.uniform(0, 1))
        i = int(t * SR)
        out[i:i + len(c)] += c[:len(out) - i]
        t += L + rng.uniform(0.03, 0.09)
    return out


def drip(f0=1300, length=0.35):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = f0 * (1 + 1.4 * (1 - np.exp(-t / 0.03)))          # rising bubble resonance
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.05)
    return s * np.clip(t / 0.001, 0, 1)


def sfx():
    bus = A.Bus()
    # mountain wind: strong at altitude, settling to a light breeze among the leaves
    w = A.wind(DUR + 0.5)[:, :N]
    t = np.arange(N) / SR
    wenv = (0.25 + 0.75 * np.clip(t / 1.2, 0, 1)) * (1 - 0.65 * np.clip((t - 5.0) / 1.0, 0, 1))
    bus.x += w * wenv * A.db(-17)
    # whoosh as the camera dives into the cloud sea, released on the break-through
    wh = A.swept_noise(1.6, 350, 2600, width_oct=1.1, curve=lambda p: np.sin(np.pi * p * 0.5) ** 2)
    wh *= np.sin(np.pi * np.clip(np.arange(len(wh)) / len(wh), 0, 1)) ** 2
    bus.add(3.85, wh, A.db(-21), pan=-0.1)
    bus.add(3.9, wh[::-1].copy(), A.db(-27), pan=0.2)
    # distant birdsong and a single dew drop in the leaf shot
    birds = A.Bus()
    for t0, base, pan in [(5.45, 3600, -0.5), (6.25, 4300, 0.55), (6.95, 3300, -0.2), (7.35, 4800, 0.4)]:
        birds.add(t0, bird_phrase(base), A.db(-30), pan=pan)
    ir = A.make_ir(2.8, 2.2, 0.9)
    lp = signal.butter(2, 6500, "lowpass", fs=SR, output="sos")
    b = signal.sosfilt(lp, birds.x, axis=1)
    bus.x += A.reverb(b, ir, 0.6)
    bus.add(6.32, drip(), A.db(-25), pan=0.15)
    bus.x = A.reverb(bus.x, ir, 0.12)
    return fade_tail(bus.x, 7.2, 8.0)


def narration():
    vo, sr = sf.read(os.path.join(OUT, "vo.wav"))
    vo = signal.resample_poly(vo, SR, sr)
    # gentle presence EQ + light room
    hp = signal.butter(2, 80, "highpass", fs=SR, output="sos")
    vo = signal.sosfilt(hp, vo)
    bus = A.Bus()
    bus.add(VO_START, vo, 1.0)
    ir = A.make_ir(1.6, 1.0, 0.5)
    return A.reverb(bus.x, ir, 0.07), len(vo) / SR


def duck(narr, depth_db=-7.0):
    env = np.abs(narr).max(axis=0)
    win = int(0.12 * SR)
    env = np.convolve(env, np.ones(win) / win, mode="same")
    env = signal.sosfiltfilt(signal.butter(1, 3, "lowpass", fs=SR, output="sos"), env)
    g = np.clip(env / (env.max() * 0.25 + 1e-9), 0, 1)
    return A.db(depth_db * g)


def main():
    os.makedirs(os.path.join(OUT, "stems"), exist_ok=True)
    m = music()
    s = sfx()
    v, vlen = narration()
    m = m / (np.abs(m).max() + 1e-9) * A.db(-9)
    s = s / (np.abs(s).max() + 1e-9) * A.db(-14)
    v = v / (np.abs(v).max() + 1e-9) * A.db(-3)
    d = duck(v)
    mix = v + (m + s) * d
    mix = mix / (np.abs(mix).max() + 1e-9) * A.db(-1.5)
    for name, x in [("narration", v), ("music", m), ("sfx", s)]:
        sf.write(os.path.join(OUT, "stems", f"{name}.wav"), x.T, SR, subtype="PCM_24")
    sf.write(os.path.join(OUT, "teaser-mix-prenorm.wav"), mix.T, SR, subtype="PCM_24")
    with open(os.path.join(OUT, "vo.json")) as fh:
        meta = json.load(fh)
    meta["start"] = VO_START
    meta["end"] = round(VO_START + vlen, 3)
    with open(os.path.join(OUT, "vo.json"), "w") as fh:
        json.dump(meta, fh, indent=2, ensure_ascii=False)
    print("narration", VO_START, "->", meta["end"])


if __name__ == "__main__":
    main()
