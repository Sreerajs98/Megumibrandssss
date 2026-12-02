"""Narration for MEGUMI teaser 01 (Kokoro-82M, Apache-2.0, via onnxruntime; same voice as film 01).

Usage:  python3 -I tools/teaser_tts.py [voice] [speed]       (defaults: af_heart 0.88)
Writes: public/teaser/audio/vo.wav (24 kHz mono) and public/teaser/audio/vo.json
"""
import json
import os
import sys

import numpy as np
import onnxruntime as ort
import soundfile as sf
from kokoro_onnx.tokenizer import Tokenizer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = os.environ.get("MEGUMI_MODELS", "/tmp/claude-0/models")
SR = 24000
TEXT = "Some of nature's most beautiful secrets are yet to be discovered."


def main():
    voice = sys.argv[1] if len(sys.argv) > 1 else "af_heart"
    speed = float(sys.argv[2]) if len(sys.argv) > 2 else 0.88
    lang = "en-gb" if voice.startswith("b") else "en-us"
    tok = Tokenizer()
    sess = ort.InferenceSession(f"{MODELS}/kokoro-ts.onnx", providers=["CPUExecutionProvider"])
    voices = np.fromfile(f"{MODELS}/voice_{voice}.bin", dtype=np.float32).reshape(-1, 1, 256)
    ph = tok.known(tok.phonemize(TEXT, lang))
    ids = tok.tokenize(ph)
    wav, dur = sess.run(None, {
        "input_ids": np.array([[0, *ids, 0]], dtype=np.int64),
        "style": voices[len(ids)].astype(np.float32),
        "speed": np.array([speed], dtype=np.float32),
    })
    wav = wav[0].astype(np.float32)
    env = np.abs(wav)
    nz = np.where(env > 0.01 * env.max())[0]
    wav = wav[max(nz[0] - int(0.03 * SR), 0):min(nz[-1] + int(0.15 * SR), len(wav))]
    wav = wav / (np.abs(wav).max() + 1e-9) * 0.89
    f = int(0.008 * SR)
    wav[:f] *= np.linspace(0, 1, f)
    wav[-f:] *= np.linspace(1, 0, f)
    out = os.path.join(ROOT, "public", "teaser", "audio")
    os.makedirs(out, exist_ok=True)
    sf.write(os.path.join(out, "vo.wav"), wav, SR, subtype="PCM_16")
    meta = {"voice": voice, "speed": speed, "text": TEXT, "phonemes": ph, "duration": round(len(wav) / SR, 3),
            "engine": "Kokoro-82M v1.0 (ONNX, Apache-2.0)"}
    with open(os.path.join(out, "vo.json"), "w") as fh:
        json.dump(meta, fh, indent=2, ensure_ascii=False)
    print(meta)


if __name__ == "__main__":
    main()
