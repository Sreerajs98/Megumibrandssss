"""Original score, sound design and final mix for the MEGUMI film.

Everything here is synthesised from scratch (additive synthesis, filtered noise,
convolution reverb with a synthetic impulse response), so the music and SFX are
100 % original and carry no third-party licence.

Usage:
    python3 -I tools/audio.py

Reads:
    src/data/timeline.json, src/data/vo.json, public/audio/vo/*.wav
Writes (48 kHz, stereo, 24-bit):
    public/audio/stems/music.wav       score only (un-ducked)
    public/audio/stems/sfx.wav         sound design only
    public/audio/stems/narration.wav   narration placed on the 60 s timeline
    public/audio/master-mix.wav        ducked mix (loudness-normalised afterwards by ffmpeg)
"""
import json
import os

import numpy as np
import soundfile as sf
from scipy import signal

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
DUR = 60.0
N = int(SR * DUR)
rng = np.random.default_rng(7)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def db(x):
    return 10 ** (x / 20)


def env_asr(n, attack, release, sustain_end):
    """Attack-sustain-release envelope (equal-power curves). Times in seconds."""
    t = np.arange(n) / SR
    e = np.ones(n)
    a = t < attack
    e[a] = np.sin(0.5 * np.pi * t[a] / max(attack, 1e-4)) ** 2
    r = t > sustain_end
    e[r] = np.cos(0.5 * np.pi * np.clip((t[r] - sustain_end) / max(release, 1e-4), 0, 1)) ** 2
    return e


class Bus:
    def __init__(self):
        self.x = np.zeros((2, N))

    def add(self, t0, mono_or_stereo, gain=1.0, pan=0.0):
        s = mono_or_stereo
        if s.ndim == 1:
            l = np.cos((pan + 1) * np.pi / 4)
            r = np.sin((pan + 1) * np.pi / 4)
            s = np.vstack([s * l, s * r]) * np.sqrt(2)
        i0 = int(round(t0 * SR))
        if i0 < 0:
            s = s[:, -i0:]
            i0 = 0
        n = min(s.shape[1], N - i0)
        if n > 0:
            self.x[:, i0:i0 + n] += s[:, :n] * gain


# ---------------------------------------------------------------- instruments

def pad(dur, midis, attack=2.0, release=2.5, bright=7, detune=6.0, vib=0.0, spread=0.6):
    """Warm string/synth pad: detuned additive saw voices. Returns stereo."""
    n = int((dur + release) * SR)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for idx, m in enumerate(midis):
        f0 = mtof(m)
        for j, d in enumerate((-detune, 0.0, detune)):
            f = f0 * 2 ** (d / 1200)
            ph0 = rng.random() * 2 * np.pi
            vibr = vib * np.sin(2 * np.pi * (5.1 + 0.4 * rng.random()) * t + rng.random() * 6) * \
                np.clip(t / 1.5, 0, 1)
            phase = 2 * np.pi * f * t + 2 * np.pi * f * np.cumsum(vibr) / SR * 0.006
            kmax = int(min(bright * 2, 16000 / f))
            s = np.zeros(n)
            for k in range(1, kmax + 1):
                a = (1.0 / k) * np.exp(-(k - 1) / bright)
                s += a * np.sin(k * phase + ph0 * k)
            pan = spread * (j - 1) * (0.6 + 0.4 * ((idx % 2) * 2 - 1))
            out[0] += s * np.cos((pan + 1) * np.pi / 4)
            out[1] += s * np.sin((pan + 1) * np.pi / 4)
    out *= env_asr(n, attack, release, dur) / (len(midis) * 3)
    return out


def piano(midi, vel=0.7, length=6.0):
    """Soft felt-piano note: inharmonic partials with two-stage decay."""
    f0 = mtof(midi)
    n = int(length * SR)
    t = np.arange(n) / SR
    B = 0.00035
    s = np.zeros(n)
    t0 = 4.5 * (261.6 / f0) ** 0.45
    for k in range(1, 13):
        fk = k * f0 * np.sqrt(1 + B * k * k)
        if fk > 15000:
            break
        a = (1 / k ** 1.35) * (0.55 + 0.45 * vel) ** (k - 1)
        tk = t0 / (1 + 0.55 * (k - 1))
        dec = 0.65 * np.exp(-t / (tk * 0.18)) + 0.35 * np.exp(-t / tk)
        for det in (-0.9, 0.9):
            s += 0.5 * a * dec * np.sin(2 * np.pi * fk * 2 ** (det / 1200) * t + rng.random() * 6)
    atk = np.clip(t / 0.004, 0, 1)
    hammer = signal.sosfilt(signal.butter(2, [400, 2500], "bandpass", fs=SR, output="sos"),
                            rng.standard_normal(n)) * np.exp(-t / 0.012) * 0.04
    s = (s * atk + hammer) * vel
    s *= np.cos(0.5 * np.pi * np.clip((t - (length - 0.6)) / 0.6, 0, 1)) ** 2
    return s * 0.35


def pluck(midi, length=1.4):
    f = mtof(midi)
    n = int(length * SR)
    t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t) * np.exp(-t / 0.12)
         + 0.08 * np.sin(6 * np.pi * f * t) * np.exp(-t / 0.06))
    return s * np.exp(-t / 0.32) * np.clip(t / 0.005, 0, 1) * 0.3


def glass_ting(midi, length=3.0):
    f = mtof(midi)
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for ratio, a, d in ((1.0, 1.0, 1.4), (2.0, 0.35, 0.7), (2.76, 0.22, 0.45), (5.4, 0.08, 0.2)):
        s += a * np.sin(2 * np.pi * f * ratio * t + rng.random() * 6) * np.exp(-t / d)
    return s * np.clip(t / 0.003, 0, 1) * 0.25


def boom(length=4.0, f_start=58, f_end=36, decay=1.6):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = f_end + (f_start - f_end) * np.exp(-t / 0.35)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / decay)
    thump = signal.sosfilt(signal.butter(2, 180, "lowpass", fs=SR, output="sos"),
                           rng.standard_normal(n)) * np.exp(-t / 0.05) * 0.6
    return (s + thump) * np.clip(t / 0.01, 0, 1)


def noise_band(n, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], "bandpass", fs=SR, output="sos")
    return signal.sosfilt(sos, rng.standard_normal(n))


def swept_noise(length, f_from, f_to, width_oct=0.9, curve=None):
    """Noise whose spectral band sweeps over time (STFT mask). Returns mono."""
    n = int(length * SR)
    x = rng.standard_normal(n)
    f, tt, Z = signal.stft(x, fs=SR, nperseg=2048)
    prog = np.clip(tt / length, 0, 1)
    if curve is not None:
        prog = curve(prog)
    fc = f_from * (f_to / f_from) ** prog
    lf = np.log2(np.maximum(f, 1))[:, None]
    mask = np.exp(-0.5 * ((lf - np.log2(fc)[None, :]) / (width_oct / 2)) ** 2)
    _, y = signal.istft(Z * mask, fs=SR, nperseg=2048)
    y = y[:n]
    return y / (np.abs(y).max() + 1e-9)


def wind(length):
    n = int(length * SR)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for ch in range(2):
        low = noise_band(n, 70, 380)
        air = noise_band(n, 700, 2600)
        m1 = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * t + ch * 1.7 + rng.random()) * \
            np.sin(2 * np.pi * 0.047 * t + rng.random() * 6)
        m2 = 0.5 + 0.5 * np.sin(2 * np.pi * 0.19 * t + ch * 0.9 + rng.random() * 6) ** 2
        out[ch] = low * m1 * 0.9 + air * m2 * 0.22
    return out / np.abs(out).max()


def ping_pong(x_mono, delay, fb=0.38, mix=0.5, taps=6):
    n = len(x_mono)
    d = int(delay * SR)
    out = np.zeros((2, n + d * taps))
    out[0, :n] += x_mono
    out[1, :n] += x_mono
    g = mix
    for k in range(1, taps + 1):
        ch = k % 2
        out[ch, k * d:k * d + n] += x_mono * g
        g *= fb
    return out


def make_ir(length=4.2, rt_low=3.6, rt_high=1.3, pre=0.018):
    """Synthetic stereo hall impulse response, frequency-dependent decay."""
    n = int(length * SR)
    irs = []
    for ch in range(2):
        x = rng.standard_normal(n)
        f, tt, Z = signal.stft(x, fs=SR, nperseg=1024)
        rt = rt_low + (rt_high - rt_low) * np.clip(np.log2(np.maximum(f, 100) / 200) / np.log2(10000 / 200), 0, 1)
        Z *= np.exp(-6.91 * tt[None, :] / rt[:, None])
        _, y = signal.istft(Z, fs=SR, nperseg=1024)
        y = y[:n]
        y *= np.clip(np.arange(n) / (0.04 * SR), 0, 1)  # soften onset
        y = np.concatenate([np.zeros(int(pre * SR)), y])[:n]
        for tap, g in ((0.011, 0.5), (0.019, 0.35), (0.027, 0.3), (0.041, 0.22)):
            y[int((tap + ch * 0.003) * SR)] += g * (1 if ch else -1)
        irs.append(y)
    ir = np.vstack(irs)
    return ir / np.sqrt((ir ** 2).sum(axis=1, keepdims=True))


def reverb(x, ir, wet):
    y = np.vstack([signal.fftconvolve(x[c], ir[c])[:N] for c in range(2)])
    return x * (1 - wet * 0.35) + y * wet


# ---------------------------------------------------------------- score

def build_music():
    pads = Bus()     # sustained harmony
    keys = Bus()     # piano & plucks (more reverb)

    # Scene 1 (0-8): low drone + high air, opening from silence
    pads.add(0.0, pad(8.6, [38, 45], attack=4.5, release=3.0, bright=4, detune=4), db(-3))
    pads.add(2.5, pad(6.2, [76, 78, 81], attack=4.0, release=3.0, bright=3, detune=9), db(-17))

    # Scene 2 (8-16): discovery - strings + felt piano
    pads.add(7.6, pad(4.6, [35, 47, 54, 57, 62, 73], attack=2.4, release=2.2, bright=6, vib=1.0), db(-4))
    pads.add(11.7, pad(4.6, [31, 43, 50, 54, 59, 69], attack=1.8, release=2.6, bright=6, vib=1.0), db(-4))
    for t0, m, v in ((8.55, 66, 0.55), (9.35, 69, 0.5), (10.15, 74, 0.6), (11.9, 71, 0.5),
                     (12.7, 74, 0.5), (13.5, 78, 0.55), (14.9, 76, 0.45)):
        keys.add(t0, piano(m, v), db(-2), pan=rng.uniform(-0.3, 0.3))

    # Scene 3 (16-32): refined ambient electronic - filtered pads + delayed plucks
    chords3 = [([38, 45, 54, 61, 64], [62, 69, 76, 78]),   # Dmaj9
               ([37, 45, 52, 57, 61], [61, 64, 69, 73]),   # A/C#
               ([35, 42, 50, 57, 62], [59, 62, 66, 69]),   # Bm7
               ([31, 38, 47, 54, 57], [62, 67, 69, 74])]   # Gmaj9
    for i, (ch, arp) in enumerate(chords3):
        t0 = 16 + i * 4
        pads.add(t0 - 0.4, pad(4.4, ch, attack=1.6, release=2.0, bright=4, detune=8), db(-3))
        eighth = 60 / 84 / 2
        seq = (arp + arp[::-1][1:3]) * 3
        for k in range(int(4 / eighth)):
            m = seq[k % len(seq)] + 12
            pl = pluck(m)
            keys.add(t0 + k * eighth, ping_pong(pl, eighth * 1.5, fb=0.33, mix=0.45),
                     db(-15 + (2 if k % 4 == 0 else 0)) * min(1, (t0 + k * eighth - 15.5) / 3))

    # Scene 4 (32-42): warm, rising
    pads.add(31.6, pad(3.9, [40, 47, 55, 62, 66], attack=1.4, release=2.0, bright=6, vib=1.2), db(-3))
    pads.add(35.3, pad(3.3, [31, 43, 50, 54, 59, 66], attack=1.2, release=1.8, bright=6, vib=1.2), db(-3))
    pads.add(38.4, pad(2.0, [33, 45, 52, 57, 62, 64], attack=1.0, release=1.2, bright=6, vib=1.2), db(-3))
    pads.add(40.3, pad(1.4, [33, 45, 52, 57, 61, 64], attack=0.8, release=1.5, bright=7, vib=1.2), db(-3))
    for t0, m, v in ((32.3, 64, 0.5), (32.32, 71, 0.45), (34.0, 74, 0.45), (35.6, 74, 0.5),
                     (36.3, 78, 0.5), (37.4, 76, 0.45), (38.6, 76, 0.5), (40.4, 73, 0.5)):
        keys.add(t0, piano(m, v), db(-3), pan=rng.uniform(-0.3, 0.3))

    # Scene 5 (42-54): product reveal - gentle orchestral build
    build = [(42.0, [38, 45, 50, 54, 57, 62]), (45.0, [35, 47, 50, 54, 59, 66]),
             (48.0, [31, 43, 50, 55, 59, 67]), (51.0, [33, 45, 52, 57, 61, 64, 69])]
    for i, (t0, ch) in enumerate(build):
        g = db(-7 + i * 1.8)
        pads.add(t0 - 0.3, pad(3.3, ch, attack=1.2 if i else 2.4, release=1.6, bright=6 + i, vib=1.3), g)
        # brass-like mid layer from the second chord on
        if i >= 1:
            pads.add(t0 - 0.2, pad(3.2, [c + 12 for c in ch[2:5]], attack=1.0, release=1.4,
                                   bright=9 + i, detune=5), db(-14 + i * 1.5))
    for t0, m, v in ((44.45, 74, 0.55), (46.45, 78, 0.5), (48.1, 79, 0.5), (49.6, 81, 0.5),
                     (51.1, 81, 0.55), (52.4, 85, 0.5)):
        keys.add(t0, piano(m, v), db(-5), pan=rng.uniform(-0.25, 0.25))

    # Scene 6 (54-60): resolution on D major (add9)
    pads.add(53.8, pad(4.6, [26, 38, 45, 50, 54, 57, 64, 66], attack=0.6, release=1.6,
                       bright=7, vib=1.0), db(-1.5))
    pads.add(53.9, pad(4.5, [62, 66, 69, 76], attack=1.2, release=1.6, bright=8, detune=5), db(-12))
    for t0, m, v in ((54.6, 74, 0.6), (54.62, 81, 0.5), (56.3, 78, 0.45), (57.9, 86, 0.45), (57.92, 74, 0.4)):
        keys.add(t0, piano(m, v, length=5.0), db(-3), pan=rng.uniform(-0.2, 0.2))

    ir = make_ir()
    music = reverb(pads.x, ir, 0.35) + reverb(keys.x, ir, 0.55)
    # gentle tilt EQ: tame mud, add air
    music = signal.sosfiltfilt(signal.butter(2, 32, "highpass", fs=SR, output="sos"), music, axis=1)
    # master music fade-in / fade-out
    t = np.arange(N) / SR
    music *= np.clip(t / 1.2, 0, 1) ** 2
    music *= np.cos(0.5 * np.pi * np.clip((t - 58.6) / 1.4, 0, 1)) ** 2
    return music / np.abs(music).max() * db(-6)


def build_sfx(vo_cues):
    sfx = Bus()
    t = np.arange(N) / SR
    # Mountain wind (scene 1, a breeze tail into scene 2)
    w = wind(13.0)
    we = np.ones(w.shape[1])
    tw = np.arange(w.shape[1]) / SR
    we *= np.clip(tw / 2.5, 0, 1) ** 2
    we *= np.where(tw > 7.0, np.clip(1 - (tw - 7.0) / 5.5, 0.0, 1) ** 1.5, 1)
    sfx.add(0.0, w * we, db(-14))

    # Soft whooshes into each scene
    def whoosh(t_peak, length=1.6, f_from=300, f_to=3000, g=-20):
        s = swept_noise(length, f_from, f_to, curve=lambda p: p ** 1.4)
        tt = np.arange(len(s)) / SR
        e = np.sin(np.pi * np.clip(tt / length, 0, 1)) ** 2
        sfx.add(t_peak - length * 0.62, ping_pong(s * e, 0.11, fb=0.25, mix=0.3), db(g))

    whoosh(8.0, 1.8, 250, 2200, -21)
    whoosh(16.0, 1.8, 2200, 300, -21)
    whoosh(32.0, 2.0, 300, 1800, -23)
    whoosh(53.95, 1.6, 400, 2600, -24)

    # Nutrient "glass tings" synced with the narration cue words
    for i, (word, tcue) in enumerate(vo_cues):
        sfx.add(tcue + 0.05, glass_ting([86, 88, 90, 93][i]), db(-17), pan=[-0.35, 0.35, -0.35, 0.35][i])

    # Reveal: low swell into darkness, then reverse shimmer into the light
    sfx.add(41.9, boom(4.0, 52, 34, 2.0), db(-11))
    rev = swept_noise(1.7, 1500, 9000, width_oct=2.0)
    tt = np.arange(len(rev)) / SR
    rev *= (np.clip(tt / 1.7, 0, 1) ** 3) * np.clip((1.7 - tt) / 0.03, 0, 1)
    sfx.add(42.7, rev, db(-25))
    # soft timpani-like swell into the logo
    n = int(3.6 * SR)
    tt = np.arange(n) / SR
    roll = signal.sosfilt(signal.butter(2, [45, 160], "bandpass", fs=SR, output="sos"), rng.standard_normal(n))
    roll *= (np.clip(tt / 3.4, 0, 1) ** 2.4) * np.clip((3.6 - tt) / 0.08, 0, 1)
    sfx.add(50.4, roll / np.abs(roll).max(), db(-17))
    # logo moment: low resolve + light-sweep shimmer
    sfx.add(54.0, boom(4.5, 46, 36, 1.9), db(-12))
    sh = swept_noise(1.6, 3000, 10000, width_oct=1.2)
    tt = np.arange(len(sh)) / SR
    sfx.add(54.5, sh * np.sin(np.pi * np.clip(tt / 1.6, 0, 1)) ** 2, db(-30), pan=0.2)

    ir = make_ir(3.0, 2.6, 1.0)
    out = reverb(sfx.x, ir, 0.3)
    out *= np.cos(0.5 * np.pi * np.clip((t - 58.8) / 1.2, 0, 1)) ** 2
    return out


def build_narration(timeline, vo):
    bus = Bus()
    for item in timeline["vo"]:
        x, sr = sf.read(os.path.join(ROOT, "public", "audio", "vo", item["clip"] + ".wav"), dtype="float64")
        x = signal.resample_poly(x, SR, sr)
        bus.add(item["start"], np.vstack([x, x]) / np.sqrt(2) * np.sqrt(2) * 0.5, 1.0)
    x = bus.x
    # voice EQ: high-pass, gentle presence lift
    x = signal.sosfiltfilt(signal.butter(2, 85, "highpass", fs=SR, output="sos"), x, axis=1)
    pres = signal.sosfiltfilt(signal.butter(2, [2800, 6000], "bandpass", fs=SR, output="sos"), x, axis=1)
    x = x + pres * 0.22
    # light compression (RMS follower, 3:1 above threshold)
    hop = 240
    frames = x[0, :N - N % hop].reshape(-1, hop)
    rms = np.sqrt((frames ** 2).mean(axis=1) + 1e-12)
    lvl = 20 * np.log10(rms)
    thr = -22.0
    gr = np.where(lvl > thr, (thr - lvl) * (1 - 1 / 3), 0.0)
    sm = np.zeros_like(gr)
    for i in range(1, len(gr)):
        a = 0.35 if gr[i] < sm[i - 1] else 0.06
        sm[i] = sm[i - 1] + a * (gr[i] - sm[i - 1])
    g = np.repeat(db(sm), hop)
    g = np.concatenate([g, np.full(N - len(g), g[-1])])
    x = x * g
    # small room for cohesion
    x = reverb(x, make_ir(1.2, 0.7, 0.35, pre=0.008), 0.07)
    return x / np.abs(x).max() * db(-3)


def duck_envelope(narr):
    hop = 480
    m = np.abs(narr).max(axis=0)
    m = m[:N - N % hop].reshape(-1, hop).max(axis=1)
    gate = (m > db(-36)).astype(float)
    sm = np.zeros_like(gate)
    for i in range(1, len(gate)):
        a = 0.25 if gate[i] > sm[i - 1] else 0.018   # ~40 ms attack, ~550 ms release
        sm[i] = sm[i - 1] + a * (gate[i] - sm[i - 1])
    # look-ahead: start ducking 120 ms before speech
    sm = np.maximum(sm, np.concatenate([sm[12:], np.zeros(12)]))
    e = np.interp(np.arange(N), np.arange(len(sm)) * hop + hop / 2, sm)
    return e


def write(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sf.write(path, x.T.astype(np.float32), SR, subtype="PCM_24")
    print("wrote", os.path.relpath(path, ROOT))


def main():
    timeline = json.load(open(os.path.join(ROOT, "src", "data", "timeline.json")))
    vo = json.load(open(os.path.join(ROOT, "src", "data", "vo.json")))
    s3_start = next(v["start"] for v in timeline["vo"] if v["clip"] == "s3_science")
    cues = [(w, s3_start + t) for w, t in vo["clips"]["s3_science"]["words"].items()]

    music = build_music()
    sfx = build_sfx(cues)
    narr = build_narration(timeline, vo)
    e = duck_envelope(narr)

    # band-split ducking: duck the music's vocal band harder than lows/highs
    low = signal.sosfiltfilt(signal.butter(2, 280, "lowpass", fs=SR, output="sos"), music, axis=1)
    high = signal.sosfiltfilt(signal.butter(2, 5500, "highpass", fs=SR, output="sos"), music, axis=1)
    mid = music - low - high
    music_d = low * db(-4.5 * e) + mid * db(-9.0 * e) + high * db(-5.0 * e)
    sfx_d = sfx * db(-3.5 * e)

    mix = narr * db(0) + music_d * db(-7.0) + sfx_d * db(-4.0)
    mix = mix / np.abs(mix).max() * db(-1.0)

    out = os.path.join(ROOT, "public", "audio")
    write(os.path.join(out, "stems", "music.wav"), music * db(-7.0))
    write(os.path.join(out, "stems", "sfx.wav"), sfx * db(-4.0))
    write(os.path.join(out, "stems", "narration.wav"), narr)
    write(os.path.join(out, "master-mix-prenorm.wav"), mix)


if __name__ == "__main__":
    main()
