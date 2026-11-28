"""Build the English SRT subtitle file from the shared timeline and narration timings.

Usage:
    python3 -I tools/make_srt.py [output.srt]

Cue times come from src/data/timeline.json (clip start) + src/data/vo.json (clip duration and,
for the long science line, the measured start of the word "vitamin"). Lines are wrapped to
<= 42 characters, max two lines, per common broadcast/streaming guidelines.
"""
import json
import os
import sys
import textwrap

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def ts(sec):
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def wrap(text):
    lines = textwrap.wrap(text, 42)
    if len(lines) > 2:
        # rebalance into two lines
        words = text.split()
        best = None
        for i in range(1, len(words)):
            a, b = " ".join(words[:i]), " ".join(words[i:])
            score = max(len(a), len(b))
            if best is None or score < best[0]:
                best = (score, [a, b])
        lines = best[1]
    return "\n".join(lines)


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "out", "megumi-film-en.srt")
    tl = json.load(open(os.path.join(ROOT, "src", "data", "timeline.json")))
    vo = json.load(open(os.path.join(ROOT, "src", "data", "vo.json")))
    starts = {v["clip"]: v["start"] for v in tl["vo"]}
    clips = vo["clips"]

    cues = []
    def add(a, b, text):
        cues.append((a, b, text))

    add(starts["s1_origin"], starts["s1_origin"] + clips["s1_origin"]["duration"], clips["s1_origin"]["text"])
    # "This is Sea Buckthorn." + "A vibrant orange fruit ..."
    add(starts["s2_a"], starts["s2_a"] + clips["s2_a"]["duration"] + 0.25, clips["s2_a"]["text"])
    add(starts["s2_b"], starts["s2_b"] + clips["s2_b"]["duration"], clips["s2_b"]["text"])
    # science line split at the measured start of "vitamin"
    s3 = starts["s3_science"]
    split = s3 + clips["s3_science"]["words"]["vitamin"]
    add(s3, split - 0.05, "Within this small fruit is a fascinating combination of naturally occurring")
    add(split, s3 + clips["s3_science"]["duration"], "vitamin C, fatty acids, polyphenols and carotenoids.")
    # refinement line split proportionally by characters at "we are exploring"
    s4 = starts["s4_refine"]
    d4 = clips["s4_refine"]["duration"]
    full = clips["s4_refine"]["text"]
    first = "Inspired by this extraordinary fruit,"
    k = len(first) / len(full)
    add(s4, s4 + d4 * k + 0.15, first)
    add(s4 + d4 * k + 0.2, s4 + d4, full[len(first):].strip())
    add(starts["s5_a"], starts["s5_a"] + clips["s5_a"]["duration"] + 0.3, clips["s5_a"]["text"])
    add(starts["s5_b"], starts["s5_b"] + clips["s5_b"]["duration"], clips["s5_b"]["text"])
    add(starts["s6_a"], starts["s6_c"] + clips["s6_c"]["duration"] + 0.4,
        f'{clips["s6_a"]["text"]} {clips["s6_b"]["text"]} {clips["s6_c"]["text"]}')

    # minimum display 1.2 s, no overlaps
    fixed = []
    for i, (a, b, text) in enumerate(cues):
        b = max(b, a + 1.2)
        if i + 1 < len(cues):
            b = min(b, cues[i + 1][0] - 0.04)
        fixed.append((a, b, text))

    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as fh:
        for i, (a, b, text) in enumerate(fixed, 1):
            fh.write(f"{i}\n{ts(a)} --> {ts(b)}\n{wrap(text)}\n\n")
    print("wrote", out, len(fixed), "cues")


if __name__ == "__main__":
    main()
