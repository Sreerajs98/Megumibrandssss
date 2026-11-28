"""Monocular depth maps for 2.5D parallax (Depth-Anything-V2-Small, Apache-2.0, ONNX).

Usage:
    python3 -I tools/depth.py <input.png> <output-depth.png> [blur_px]

Output is an 8-bit grayscale PNG at the input resolution, 255 = nearest.
The map is edge-aware smoothed so the parallax shader does not tear at contours.
"""
import os
import sys

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter

MODELS = os.environ.get("MEGUMI_MODELS", "/tmp/claude-0/models")


def main():
    src, dst = sys.argv[1:3]
    blur = float(sys.argv[3]) if len(sys.argv) > 3 else 6
    im = Image.open(src).convert("RGB")
    W, H = im.size
    # keep aspect, long side ~ 770, multiple of 14
    scale = 770 / max(W, H)
    w = int(round(W * scale / 14)) * 14
    h = int(round(H * scale / 14)) * 14
    x = np.asarray(im.resize((w, h), Image.BICUBIC)).astype(np.float32) / 255.0
    x = (x - np.array([0.485, 0.456, 0.406])) / np.array([0.229, 0.224, 0.225])
    x = x.transpose(2, 0, 1)[None].astype(np.float32)
    sess = ort.InferenceSession(f"{MODELS}/depth-small.onnx", providers=["CPUExecutionProvider"])
    d = sess.run(None, {"pixel_values": x})[0][0]
    lo, hi = np.percentile(d, 1), np.percentile(d, 99.5)
    d = np.clip((d - lo) / (hi - lo), 0, 1)
    dm = Image.fromarray((d * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
    # edge-aware-ish smoothing: median then gaussian
    dm = dm.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(blur))
    dm.save(dst)
    print("wrote", dst, dm.size)


if __name__ == "__main__":
    main()
