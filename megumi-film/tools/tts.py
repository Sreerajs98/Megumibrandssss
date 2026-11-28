"""Generate the MEGUMI English narration with Kokoro-82M (Apache-2.0) via onnxruntime.

Usage:
    python3 -I tools/tts.py [voice] [speed]
      voice : af_heart (default) | bf_emma | bm_george | am_michael | bm_fable | af_bella
      speed : 0.92 (default)

Outputs (relative to the project root):
    public/audio/vo/<clip>.wav        24 kHz mono clips, one per line
    src/data/vo.json                  clip durations + word timings (used by the Remotion scenes
                                      and by tools/mix.py)

Model files are expected in $MEGUMI_MODELS (default /tmp/claude-0/models):
    kokoro-ts.onnx       onnx-community/Kokoro-82M-v1.0-ONNX-timestamped  onnx/model.onnx
    voice_<name>.bin     onnx-community/Kokoro-82M-v1.0-ONNX              voices/<name>.bin
"""
import json
import os
import sys

import numpy as np
import onnxruntime as ort
import soundfile as sf
from kokoro_onnx.config import DEFAULT_VOCAB
from kokoro_onnx.tokenizer import Tokenizer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = os.environ.get("MEGUMI_MODELS", "/tmp/claude-0/models")
SR = 24000

# Final approved English voice-over script, split into individually placed clips.
CLIPS = [
    ("s1_origin", "High in the majestic Himalayas, nature nurtures a remarkable golden berry."),
    ("s2_a", "This is Sea Buckthorn."),
    ("s2_b", "A vibrant orange fruit that thrives in some of nature's most challenging landscapes."),
    ("s3_science", "Within this small fruit is a fascinating combination of naturally occurring "
                   "vitamin C, fatty acids, polyphenols and carotenoids."),
    ("s4_refine", "Inspired by this extraordinary fruit, we are exploring a new way to bring "
                  "Himalayan goodness into everyday life."),
    ("s5_a", "Introducing MEGUMI."),
    ("s5_b", "A new vision for premium natural wellness."),
    ("s6_a", "MEGUMI."),
    ("s6_b", "Nature, Refined."),
    ("s6_c", "Coming soon."),
]

# Pronunciation overrides (espeak defaults are wrong for these words).
OVERRIDES = {
    "en-us": {
        "mˈɛɡjuːmi": "mɛɡˈuːmi",             # MEGUMI -> meh-GOO-mee
        "kˈæɹoʊtnˌɔɪdz": "kəɹˈɑːtənˌɔɪdz",     # carotenoids -> kuh-RAH-tuh-noyds
        "pˌɑːlɪfˈɛnɑːlz": "pˌɑːlifˈiːnɑːlz",   # polyphenols -> pah-lee-FEE-nawls
    },
    "en-gb": {
        "mˈɛɡjuːmi": "mɛɡˈuːmi",
        "kˈaɹəʊtnˌɔɪdz": "kəɹˈɒtɪnˌɔɪdz",
        "pˌɒlɪfˈɛnɒlz": "pˌɒlifˈiːnɒlz",
    },
}

# Words in s3 whose start times drive the nutrient-ring animation.
CUE_WORDS = {"s3_science": ["vitamin", "fatty", "polyphenols", "carotenoids"],
             "s1_origin": ["Himalayas", "golden"],
             "s2_a": ["Sea"]}


def main():
    voice = sys.argv[1] if len(sys.argv) > 1 else "af_heart"
    speed = float(sys.argv[2]) if len(sys.argv) > 2 else 0.92
    lang = "en-gb" if voice.startswith("b") else "en-us"

    tok = Tokenizer()
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = os.cpu_count() or 4
    sess = ort.InferenceSession(f"{MODELS}/kokoro-ts.onnx", opts, providers=["CPUExecutionProvider"])
    voices = np.fromfile(f"{MODELS}/voice_{voice}.bin", dtype=np.float32).reshape(-1, 1, 256)

    out_dir = os.path.join(ROOT, "public", "audio", "vo")
    os.makedirs(out_dir, exist_ok=True)
    meta = {"voice": voice, "speed": speed, "sampleRate": SR, "engine": "Kokoro-82M v1.0 (ONNX, Apache-2.0)",
            "clips": {}}

    for cid, text in CLIPS:
        ph = tok.phonemize(text, lang)
        for a, b in OVERRIDES[lang].items():
            ph = ph.replace(a, b)
        ph = tok.known(ph)
        ids = tok.tokenize(ph)
        assert len(ids) == len(ph)
        style = voices[len(ids)]
        wav, dur = sess.run(None, {
            "input_ids": np.array([[0, *ids, 0]], dtype=np.int64),
            "style": style.astype(np.float32),
            "speed": np.array([speed], dtype=np.float32),
        })
        wav = wav[0].astype(np.float32)
        dur = dur[0].astype(np.float64)
        # durations are in predictor frames; scale so they sum to the waveform length
        sec_per_unit = (len(wav) / SR) / dur.sum()

        # trim leading/trailing near-silence but keep a little air
        env = np.abs(wav)
        thr = 0.01 * env.max()
        nz = np.where(env > thr)[0]
        lead = max(nz[0] - int(0.03 * SR), 0)
        tail = min(nz[-1] + int(0.12 * SR), len(wav))
        wav = wav[lead:tail]
        wav = wav / (np.abs(wav).max() + 1e-9) * 0.89
        # 8 ms fades to avoid clicks
        f = int(0.008 * SR)
        wav[:f] *= np.linspace(0, 1, f)
        wav[-f:] *= np.linspace(1, 0, f)
        sf.write(os.path.join(out_dir, f"{cid}.wav"), wav, SR, subtype="PCM_16")

        # word start times (seconds, relative to trimmed clip start)
        words = {}
        if cid in CUE_WORDS:
            cum = np.concatenate([[0], np.cumsum(dur)]) * sec_per_unit - lead / SR
            raw_words = text.replace(",", "").replace(".", "").split()
            ph_words = ph.split(" ")
            # character offset of each phoneme word (+1 for the leading pad token)
            offs, o = [], 0
            for w in ph_words:
                offs.append(o)
                o += len(w) + 1
            if len(ph_words) == len(raw_words):
                for target in CUE_WORDS[cid]:
                    i = raw_words.index(target)
                    words[target] = round(float(cum[offs[i] + 1]), 3)
            else:
                print("  ! word/phoneme count mismatch for", cid, len(ph_words), len(raw_words))
        meta["clips"][cid] = {"text": text, "phonemes": ph, "duration": round(len(wav) / SR, 3),
                              "words": words}
        print(f"{cid:12s} {len(wav)/SR:5.2f}s  {words}")

    with open(os.path.join(ROOT, "src", "data", "vo.json"), "w") as fh:
        json.dump(meta, fh, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    main()
