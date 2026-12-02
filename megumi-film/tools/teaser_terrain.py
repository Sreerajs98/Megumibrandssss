"""Procedural Himalayan terrain + cloud textures for MEGUMI teaser 01 (original, generated here).

Builds an eroded mountain heightfield (ridged multifractal + particle hydraulic erosion) and
tiling noise textures that the WebGL shaders in src/teaser/ ray-march. Nothing here is derived
from photographs or third-party assets.

Usage:  python3 -I tools/teaser_terrain.py            (writes public/teaser/*)
Outputs:
  public/teaser/height.f32     float32  N x N   terrain height in km (row-major, z rows, x cols)
  public/teaser/normal.rgba    uint8    N x N x 4  (normal.xyz*0.5+0.5, A = erosion/deposit mask)
  public/teaser/noise.rgba     uint8    512 x 512 x 4 tiling fbm (four scales)
  public/teaser/meta.json      sizes and scales
"""
import json
import os

import numpy as np
from numba import njit
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "teaser")
N = 2048
WORLD_KM = 24.0          # terrain square edge in km
rng = np.random.default_rng(1708)


def band(n, f, seed):
    """Isotropic band-limited noise (one octave centred on `f` cycles per tile), tiling, ~[-1,1]."""
    r = np.random.default_rng(seed).standard_normal((n, n))
    k = np.sqrt((np.fft.fftfreq(n)[:, None] * n) ** 2 + (np.fft.fftfreq(n)[None, :] * n) ** 2)
    w = np.exp(-0.5 * (np.log2(np.maximum(k, 1e-6) / f) / 0.5) ** 2)
    v = np.real(np.fft.ifft2(np.fft.fft2(r) * w))
    return np.tanh(v / (v.std() * 2.2))


def ridged(n, base, octaves, seed, gain=0.5):
    acc, w, amp, norm, f = np.zeros((n, n)), np.ones((n, n)), 1.0, 0.0, base
    for o in range(octaves):
        if f > n / 3:
            break
        s = 1 - np.abs(band(n, f, seed + o))
        s = s * s * w
        w = np.clip(s * 2.0, 0, 1)
        acc += s * amp
        norm += amp
        amp *= gain
        f *= 2
    return acc / norm


def smooth_fbm(n, freqs, seed):
    acc = np.zeros((n, n))
    for o, f in enumerate(freqs):
        acc += band(n, f, seed + o) * 0.5 ** o
    return (acc - acc.min()) / (acc.max() - acc.min())


def warp_sample(field, dx, dy):
    n = field.shape[0]
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float64)
    return ndimage.map_coordinates(field, [yy + dy, xx + dx], order=1, mode="wrap")


@njit(cache=True)
def erode(h, iters, seed):
    n = h.shape[0]
    np.random.seed(seed)
    inertia, cap_k, min_cap, dep, ero, evap, grav = 0.08, 5.0, 0.002, 0.25, 0.35, 0.012, 9.0
    radius = 2
    for it in range(iters):
        x = np.random.random() * (n - 3) + 1
        y = np.random.random() * (n - 3) + 1
        dx = 0.0
        dy = 0.0
        speed = 1.0
        water = 1.0
        sed = 0.0
        for step in range(80):
            ix = int(x)
            iy = int(y)
            fx = x - ix
            fy = y - iy
            h00 = h[iy, ix]; h10 = h[iy, ix + 1]; h01 = h[iy + 1, ix]; h11 = h[iy + 1, ix + 1]
            gx = (h10 - h00) * (1 - fy) + (h11 - h01) * fy
            gy = (h01 - h00) * (1 - fx) + (h11 - h10) * fx
            hc = h00 * (1 - fx) * (1 - fy) + h10 * fx * (1 - fy) + h01 * (1 - fx) * fy + h11 * fx * fy
            dx = dx * inertia - gx * (1 - inertia)
            dy = dy * inertia - gy * (1 - inertia)
            l = np.sqrt(dx * dx + dy * dy)
            if l < 1e-9:
                break
            dx /= l
            dy /= l
            nx = x + dx
            ny = y + dy
            if nx < 1 or nx >= n - 2 or ny < 1 or ny >= n - 2:
                break
            jx = int(nx); jy = int(ny); gfx = nx - jx; gfy = ny - jy
            hn = (h[jy, jx] * (1 - gfx) * (1 - gfy) + h[jy, jx + 1] * gfx * (1 - gfy)
                  + h[jy + 1, jx] * (1 - gfx) * gfy + h[jy + 1, jx + 1] * gfx * gfy)
            dh = hn - hc
            cap = max(-dh * speed * water * cap_k, min_cap)
            if sed > cap or dh > 0:
                amt = min(dh, sed) if dh > 0 else (sed - cap) * dep
                sed -= amt
                h[iy, ix] += amt * (1 - fx) * (1 - fy)
                h[iy, ix + 1] += amt * fx * (1 - fy)
                h[iy + 1, ix] += amt * (1 - fx) * fy
                h[iy + 1, ix + 1] += amt * fx * fy
            else:
                amt = min((cap - sed) * ero, -dh)
                wsum = 0.0
                for oy in range(-radius, radius + 1):
                    for ox in range(-radius, radius + 1):
                        d = np.sqrt(ox * ox + oy * oy)
                        if d <= radius:
                            wsum += radius - d
                for oy in range(-radius, radius + 1):
                    for ox in range(-radius, radius + 1):
                        d = np.sqrt(ox * ox + oy * oy)
                        if d <= radius:
                            px = ix + ox
                            py = iy + oy
                            if px >= 0 and px < n and py >= 0 and py < n:
                                h[py, px] -= amt * (radius - d) / wsum
                sed += amt
            speed = np.sqrt(max(speed * speed + dh * -grav, 0.0))
            water *= 1 - evap
            x = nx
            y = ny
    return h


def main():
    os.makedirs(OUT, exist_ok=True)
    print("base noise")
    big = smooth_fbm(N, [1.5, 3, 6], 50)
    yy, xx = (np.mgrid[0:N, 0:N] + 0.5) / N
    # a dominant massif in the camera's look direction (world z ~ +6 km, x ~ centre)
    massif = np.exp(-(((xx - 0.5) / 0.16) ** 2 + ((yy - 0.76) / 0.10) ** 2))
    big = np.clip(big * 0.8 + massif * 0.55, 0, None)
    big /= big.max()
    r = ridged(N, 5, 9, 5)
    r = warp_sample(r, band(N, 3, 77) * 25, band(N, 3, 78) * 25)
    h = big ** 1.6 * 0.72 + r * (0.12 + 0.62 * big)
    h = (h - h.min()) / (h.max() - h.min())
    # mirror-friendly edges: blend borders softly so mirrored repeats are seamless-ish
    print("erosion (particle hydraulic)")
    he = h.astype(np.float64) * 160.0           # erosion works in texel units
    he = erode(he, 900_000, 7)
    he = ndimage.gaussian_filter(he, 1.1)
    deposit = ndimage.gaussian_filter(np.clip(he - h * 160.0, 0, None), 2.0)
    h = he / 160.0
    h = (h - h.min()) / (h.max() - h.min())
    height_km = (h * 4.2).astype(np.float32)     # 4.2 km of relief
    height_km.tofile(os.path.join(OUT, "height.f32"))

    print("normals")
    texel = WORLD_KM / N
    gz, gx = np.gradient(height_km.astype(np.float64), texel)
    nrm = np.stack([-gx, np.ones_like(gx), -gz], -1)
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    dmask = np.clip(deposit / (deposit.max() * 0.25 + 1e-9), 0, 1)
    rgba = np.concatenate([nrm * 0.5 + 0.5, dmask[..., None]], -1)
    (np.clip(rgba, 0, 1) * 255 + 0.5).astype(np.uint8).tofile(os.path.join(OUT, "normal.rgba"))

    print("cloud / detail noise")
    M = 512
    chans = []
    for i, (base, octs) in enumerate([(4, 6), (8, 5), (16, 4), (6, 6)]):
        c = smooth_fbm(M, [base * 2 ** k for k in range(octs) if base * 2 ** k < M / 3], 900 + i * 31)
        c = (c - c.min()) / (c.max() - c.min())
        chans.append(c)
    noise = (np.stack(chans, -1) * 255 + 0.5).astype(np.uint8)
    noise.tofile(os.path.join(OUT, "noise.rgba"))

    meta = {"N": N, "worldKm": WORLD_KM, "reliefKm": 4.2, "noiseSize": M}
    with open(os.path.join(OUT, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)
    # quick look
    from PIL import Image
    shade = np.clip(nrm @ np.array([-0.6, 0.5, 0.3]) / np.linalg.norm([-0.6, 0.5, 0.3]), 0, 1)
    Image.fromarray((shade * 255).astype(np.uint8)).resize((1024, 1024)).save(format="PNG", fp=os.environ.get('PREVIEW', '/dev/null'))
    print("done", height_km.min(), height_km.max())


if __name__ == "__main__":
    main()
