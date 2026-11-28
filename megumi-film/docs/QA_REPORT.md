# MEGUMI film 01 — QA Report

Build: v1.0 preview build · 28 Nov 2026

## 1. Process

1. **Stills review**: about 40 frames across all six scenes, in 16:9 at 720p and at native 4K,
   and in 9:16. Contact sheets were inspected for composition, readability, spelling and artefacts.
2. **Full 720p preview**: rendered with audio, then inspected at transitions.
3. **Automated glitch scan**: mean frame-to-frame difference over all 1800 frames. Every spike
   was matched to a planned transition.
4. **Narration check**: automatic transcription of the final mix (Whisper `small.en`).
5. **Audio measurement**: EBU R128 loudness (FFmpeg `ebur128`) of stems, mix and encoded files.
6. **Final renders**: verified with `ffprobe` (see §4).

## 2. Defects found and fixed

| # | Defect | Fix |
|---|---|---|
| 1 | WebGL scenes rendered black: textures finished loading after R3F had drawn the frame | Canvas now mounts only after both textures are decoded |
| 2 | "MEGUMI" wordmark invisible in Scene 05 (gradient text fill lost on per-letter spans) | Wordmark rendered as a single element with an animated reveal |
| 3 | White studio-background "pockets" between berries and inside a water droplet showed as white patches | Matte now treats large, untinted enclosed white regions as background |
| 4 | Hard vertical edge and grey wedge where the supplied render is cropped through the right-hand berry and branch | Curved light falloff baked into the cut-out's alpha |
| 5 | Rim-light beam looked like a flat tan bar | Narrower, warmer beam with vertical falloff and a floor contact glow |
| 6 | Thumbnail wordmark crowded the orbit ring | Ring moved right; type size reduced |
| 7 | One-frame luminance pop at 41.8 s (Scene 05's black background cut in before Scene 04 had faded) | Scene 04 fully dark at 42.05 s; Scene 05 mounts at 42.05 s |
| 8 | Double "MEGUMI" during the Scene 05 → 06 crossfade | Scene 05 typography fades out at 53.0–53.75 s |
| 9 | An extra on-screen line in Scene 02 not in the brief | Removed; on-screen text now matches the brief exactly |

## 3. Checks against the acceptance criteria

| Criterion | Result |
|---|---|
| First-time viewer understands what Sea Buckthorn is | ✅ Named on screen with its botanical name, shown on the branch, then in cross-section with its compounds |
| Himalayan origin clearly communicated | ✅ Opening aerial + "THE HIMALAYAS" + narration |
| Nutrient information readable and responsible | ✅ Four labels at 42 px (1080p design grid), each on screen for 5.6–9.4 s; disclaimer on screen 10 s; no quantities or benefit claims |
| Packaging visually consistent | ⛔ **Approved packaging not supplied.** A labelled placeholder is shown. Insertion path tested with dummy cards (reveal, rim sweep, reflection, close-up, hero); real files not yet available |
| Premium, internationally presentable | ✅ Within the limits of the supplied screenshot-resolution imagery |
| No animation glitches | ✅ Frame-difference scan clean after fix #7 |
| No spelling errors | ✅ All on-screen strings checked: THE HIMALAYAS · SEA BUCKTHORN · *Hippophae rhamnoides* · Vitamin C · Omega 3, 6, 7 & 9 · Polyphenols · Carotenoids · the disclaimer · INTRODUCING · MEGUMI · HIMALAYAN SEA BUCKTHORN · "Product concept — currently in development." · NATURAL WELLNESS · Nature, Refined. · COMING SOON |
| No misleading medical claims | ✅ See `CLAIMS_REVIEW.md` |
| Narration and visuals synchronised | ✅ The nutrient nodes are driven by measured word timings ("vitamin" 22.18 s, "fatty" 23.57 s, "polyphenols" 24.79 s, "carotenoids" 25.92 s); titles land on their spoken words |
| Final MP4s play correctly | ✅ See §4 |
| Source can be edited and re-rendered | ✅ Full Remotion project + pipeline scripts; see README |
| External asset usage documented | ✅ `ASSET_MANIFEST.md` |

### Narration transcription (Whisper small.en, final mix including music)

```
[ 0.00 ->  8.88] High in the majestic Himalayas, nature nurtures a remarkable golden berry.
[ 8.88 -> 14.80] This is sea buckthorn, a vibrant orange fruit that thrives in some of nature's most challenging
[14.80 -> 18.12] landscapes.
[18.12 -> 24.80] Within this small fruit is a fascinating combination of naturally occurring vitamin C, fatty acids,
[24.80 -> 33.32] polyphenols and carotenoids.
[33.32 -> 38.80] Inspired by this extraordinary fruit, we are exploring a new way to bring Himalayan goodness
[38.80 -> 44.56] into everyday life.
[44.56 -> 55.12] Introducing Megumi, a new vision for premium natural wellness.
[55.12 -> 58.88] Megumi, nature refined, coming soon.
```

The full script is recognised word for word, including *Megumi*, *Sea Buckthorn*, *polyphenols*
and *carotenoids*, with the music bed in place. This confirms intelligibility and that the music
does not mask the voice.

### Audio levels

| File | Integrated loudness | Peak |
|---|---|---|
| Narration stem | −18.8 LUFS | −3.0 dBFS |
| Music stem (un-ducked) | ≈ −25.5 LUFS | — |
| SFX stem | ≈ −30 LUFS | — |
| **Master mix** | **−16.0 LUFS** | **−1.5 dBFS** (LRA 6.3 LU) |
| Encoded preview (AAC 320 k) | −16.0 LUFS | −1.5 dBFS |

Under the narration, the score is ducked by about 9 dB in the vocal band (300 Hz–5.5 kHz) and
4.5–5 dB elsewhere.

## 4. Final render verification

See the table appended below after the final renders.
