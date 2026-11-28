"""Prepare the supplied reference images for the Remotion project.

Usage:
    python3 -I tools/prepare_images.py <upscaled_dir>

Inputs:
    <upscaled_dir>/himalaya-x4.png, juice-x4.png, berry-render-x4.png  (from tools/upscale.py)
Outputs (public/images/):
    himalaya.jpg, juice.jpg     high-quality JPEGs of the 4x upscales (no content changes)
    berry-cutout.png            berry render isolated from its white studio background
    grain-0..7.png              film-grain tiles
Nothing in the photographs is repainted or regenerated: only crop, scale and an alpha matte.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "images")


def cutout_white(im):
    """Alpha matte for an object shot on pure white.

    Background = near-white pixels connected to the image border (flood fill), so bright
    specular highlights *inside* the berries stay opaque. Edge pixels get a soft alpha
    from un-mixing against white, and their colour is de-contaminated.
    """
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
    whiteness = a.min(axis=2)
    near_white = whiteness > 0.93
    lab, _ = ndimage.label(near_white)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    border = border[border > 0]
    bg = np.isin(lab, border)
    # enclosed pockets of pure white studio background (gaps between berries and stem, and
    # background seen through transparent droplets) - large, untinted components only, so
    # small tinted specular highlights on the fruit stay opaque.
    ids = np.arange(1, lab.max() + 1)
    sizes = ndimage.sum(np.ones_like(whiteness), lab, ids)
    means = ndimage.mean(whiteness, lab, ids)
    sat = ndimage.mean(a.max(axis=2) - a.min(axis=2), lab, ids)
    pockets = ids[(sizes > 3000) & (means > 0.985) & (sat < 0.012)]
    bg |= np.isin(lab, pockets)
    # soft alpha in a band around the boundary
    dist_out = ndimage.distance_transform_edt(~bg)       # distance from background (inside object)
    # unmix: C = alpha*F + (1-alpha)*1  -> alpha >= (1 - C) / (1 - Fmin); use darkest channel
    soft = np.clip((1.0 - whiteness) / 0.35, 0, 1)
    alpha = np.where(bg, 0.0, 1.0)
    band = (~bg) & (dist_out <= 6)
    alpha[band] = np.maximum(soft[band], np.clip(dist_out[band] / 6.0, 0, 1) ** 2)
    # pixels in the background region that are slightly off-white (shadows / AA) keep a little alpha
    edge_bg = bg & (ndimage.distance_transform_edt(bg) <= 3)
    alpha[edge_bg] = soft[edge_bg] * 0.9
    alpha = ndimage.gaussian_filter(alpha, 0.8)
    # colour de-contamination against white
    al = np.clip(alpha, 1e-3, 1)[..., None]
    fg = np.clip((a - (1 - al)) / al, 0, 1)
    fg = np.where(alpha[..., None] > 0.98, a, fg)
    # The supplied render is cropped through the right-hand berry and branch. Fade the
    # alpha along a curved "light fall-off" so the cut edge never reads as a hard line.
    H, W = alpha.shape
    yy, xx = np.mgrid[0:H, 0:W]
    dist = np.sqrt(((xx / W - 0.35) / 0.65) ** 2 + ((yy / H - 0.5) / 1.1) ** 2)
    t = np.clip((dist - 0.70) / (0.99 - 0.70), 0, 1)
    alpha = alpha * (1 - t * t * (3 - 2 * t))
    rgba = np.dstack([fg, alpha])
    out = Image.fromarray((rgba * 255 + 0.5).astype(np.uint8), "RGBA")
    bbox = out.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    pad = 40
    bbox = (max(bbox[0] - pad, 0), max(bbox[1] - pad, 0), min(bbox[2] + pad, out.width), min(bbox[3] + pad, out.height))
    return out.crop(bbox)


def main():
    up = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    for name in ("himalaya", "juice"):
        im = Image.open(os.path.join(up, f"{name}-x4.png")).convert("RGB")
        im.save(os.path.join(OUT, f"{name}.jpg"), quality=94, subsampling=0, optimize=True)
        print(name, im.size)
    berry = Image.open(os.path.join(up, "berry-render-x4.png"))
    cut = cutout_white(berry)
    # 2600 px on the long side is ample for a ~1100 px tall element in 4K
    s = 2600 / max(cut.size)
    if s < 1:
        cut = cut.resize((round(cut.width * s), round(cut.height * s)), Image.LANCZOS)
    cut.save(os.path.join(OUT, "berry-cutout.png"), optimize=True)
    print("berry-cutout", cut.size)
    # preview of the matte on navy for QA
    bgc = Image.new("RGBA", cut.size, (9, 23, 41, 255))
    bgc.alpha_composite(cut)
    bgc.convert("RGB").resize((cut.width // 3, cut.height // 3)).save("/tmp/claude-0/up/berry_on_navy.jpg")

    rng = np.random.default_rng(3)
    for i in range(8):
        n = rng.normal(0.5, 0.17, (512, 512))
        n = ndimage.gaussian_filter(n, 0.6)
        n = (n - n.mean()) / n.std() * 0.17 + 0.5
        Image.fromarray((np.clip(n, 0, 1) * 255).astype(np.uint8), "L").save(os.path.join(OUT, f"grain-{i}.png"))
    print("grain tiles done")


if __name__ == "__main__":
    main()
