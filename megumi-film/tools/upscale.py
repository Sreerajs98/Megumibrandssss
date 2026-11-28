"""Tiled 4x super-resolution for the supplied reference images.

Usage:
    python3 -I tools/upscale.py <model: esrgan|swin> <input.png> <output.png>

Models (downloaded from Hugging Face, run locally with onnxruntime on CPU):
  esrgan : imgdesignart/realesrgan-x4-onnx  (Real-ESRGAN x4, fixed 64x64 tiles)
  swin   : Xenova/swin2SR-realworld-sr-x4-64-bsrgan-psnr (PSNR-oriented, more faithful)

Tiles overlap and are feather-blended so no seams are visible.
"""
import os
import sys

import numpy as np
import onnxruntime as ort
from PIL import Image

MODELS = os.environ.get("MEGUMI_MODELS", "/tmp/claude-0/models")


def feather(h, w, pad):
    """2D weight mask that ramps up over `pad` pixels at every edge."""
    def ramp(n):
        r = np.ones(n, np.float32)
        if pad > 0:
            k = np.linspace(0.05, 1, pad, dtype=np.float32)
            r[:pad] = k
            r[-pad:] = k[::-1]
        return r
    return np.outer(ramp(h), ramp(w))[None]


def run_tiled(sess, img, tile, overlap, scale, fixed):
    c, H, W = img.shape
    out = np.zeros((3, H * scale, W * scale), np.float32)
    wsum = np.zeros((1, H * scale, W * scale), np.float32)
    step = tile - overlap
    ys = list(range(0, max(H - tile, 0) + 1, step))
    xs = list(range(0, max(W - tile, 0) + 1, step))
    if ys[-1] + tile < H:
        ys.append(H - tile)
    if xs[-1] + tile < W:
        xs.append(W - tile)
    name = sess.get_inputs()[0].name
    total = len(ys) * len(xs)
    n = 0
    for y in ys:
        for x in xs:
            patch = img[:, y:y + tile, x:x + tile]
            ph, pw = patch.shape[1:]
            if fixed and (ph != tile or pw != tile):
                patch = np.pad(patch, ((0, 0), (0, tile - ph), (0, tile - pw)), mode="reflect")
            res = sess.run(None, {name: patch[None].astype(np.float32)})[0][0]
            res = res[:, :ph * scale, :pw * scale]
            m = feather(ph * scale, pw * scale, overlap * scale // 2)
            out[:, y * scale:(y + ph) * scale, x * scale:(x + pw) * scale] += res * m
            wsum[:, y * scale:(y + ph) * scale, x * scale:(x + pw) * scale] += m
            n += 1
            if n % 50 == 0:
                print(f"  tile {n}/{total}", flush=True)
    return out / np.maximum(wsum, 1e-6)


def main():
    model, src, dst = sys.argv[1:4]
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = os.cpu_count() or 4
    img = np.asarray(Image.open(src).convert("RGB")).astype(np.float32) / 255.0
    img = img.transpose(2, 0, 1)
    if model == "esrgan":
        sess = ort.InferenceSession(f"{MODELS}/realesrgan-x4.onnx", opts, providers=["CPUExecutionProvider"])
        out = run_tiled(sess, img, tile=64, overlap=16, scale=4, fixed=True)
    elif model == "swin":
        sess = ort.InferenceSession(f"{MODELS}/swin2sr-psnr.onnx", opts, providers=["CPUExecutionProvider"])
        out = run_tiled(sess, img, tile=128, overlap=24, scale=4, fixed=True)
    else:
        raise SystemExit("unknown model " + model)
    out = (np.clip(out, 0, 1).transpose(1, 2, 0) * 255.0 + 0.5).astype(np.uint8)
    Image.fromarray(out).save(dst)
    print("wrote", dst, out.shape)


if __name__ == "__main__":
    main()
