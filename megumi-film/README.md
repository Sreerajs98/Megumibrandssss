# MEGUMI — "Nature, Refined." · Pre-launch campaign film 01

A 60-second cinematic educational brand film for **MEGUMI**, a premium natural-wellness brand
built around Himalayan Sea Buckthorn. It is presented as a pre-launch, product-in-development
campaign. Everything here is an editable, re-renderable **Remotion** (React + TypeScript)
project, with Three.js shaders, an original synthesised score and AI narration.

| | |
|---|---|
| Duration | 60 s · 30 fps · 1800 frames |
| Master | 3840×2160 (16:9) · H.264 · AAC 320 kbps · `MegumiFilm4K` |
| Social | 1080×1920 (9:16), **recomposed** per scene (not cropped) · `MegumiFilmVertical` |
| Review | 1280×720 · `MegumiFilmPreview` |
| Silent picture | 3840×2160, no audio, for re-dubbing · `MegumiFilm4KSilent` |
| Thumbnail | 3840×2160 PNG · `Thumbnail` (+ 1080×1920 `ThumbnailVertical`) |
| Subtitles | English SRT (`tools/make_srt.py`) |
| Loudness | −16 LUFS integrated, −1.5 dBTP |

> **Also in this project: Teaser 01**, an 8-second vertical Instagram Reel (sunrise Himalayas →
> cloud dive → dew-covered leaves → forest green). Fully original 3D/CGI. See `docs/TEASER_01.md`;
> files are in `deliverables/teaser-01/`.

## 1. What's in each scene

| # | Time | Scene | How it is built | Source imagery |
|---|---|---|---|---|
| 01 | 00:00–00:08 | The Himalayan Origin | Fade up from black; aerial 2.5D dolly over the river valley (depth-map parallax shader), drifting mist, sun glow; "THE HIMALAYAS" | Supplied aerial photo, **animated still** |
| 02 | 00:08–00:16 | Discover the Golden Berry | Warm light-wash transition; macro push-in on a berry cluster with focus pull; "SEA BUCKTHORN / *Hippophae rhamnoides*" | Supplied juice photo (branch crop), **animated still** |
| 03 | 00:16–00:32 | The Science Inside | Navy environment; berry render with cross-section; golden orbit ring draws on; four nutrient nodes (icon + label + connector) appear **in sync with the spoken words**; disclaimer | Supplied 3D render (cut out) + original vector graphics |
| 04 | 00:32–00:42 | Nature Meets Refinement | Slow dolly and truck across the glass with real depth parallax; light sweep across the glass; warm glow | Supplied juice photo, **animated still** |
| 05 | 00:42–00:54 | Introducing MEGUMI | Dip to darkness; golden rim-light beam; navy studio with glossy floor; "INTRODUCING MEGUMI / HIMALAYAN SEA BUCKTHORN"; "Product concept — currently in development." | **Approved packaging not supplied, so a clearly labelled placeholder slot is shown** |
| 06 | 00:54–01:00 | Signature Ending | Gold wordmark with light sweep, "NATURAL WELLNESS", "Nature, Refined.", "COMING SOON", fade to black | **Original logo not supplied, so a typographic stand-in is used** |

No generative image or video model was used, and no product, facility or scenery was invented.
See `docs/ASSET_MANIFEST.md` for full provenance and licensing.

## 2. Repository layout

```
megumi-film/
├── src/
│   ├── Root.tsx               compositions (4K, preview, vertical, silent, thumbnails)
│   ├── Film.tsx               assembles the six scenes + grain + fade + audio
│   ├── Thumbnail.tsx
│   ├── config/brand.ts        colours, PACKAGING and LOGO asset slots  ← edit here
│   ├── data/timeline.json     scene timings + narration placement (single source of truth)
│   ├── data/vo.json           narration clip durations + word timings (generated)
│   ├── components/DepthPhoto.tsx   WebGL 2.5D depth-parallax / mist / grade shader
│   ├── components/Overlays.tsx     grain, text reveals, gold rule, disclaimer
│   └── scenes/                PhotoScenes (01, 02, 04), Science (03), Reveal (05), Ending (06)
├── public/
│   ├── images/                processed images, depth maps, grain tiles
│   ├── audio/                 master-mix.wav, stems/{narration,music,sfx}.wav, vo/*.wav
│   ├── fonts/                 Cormorant Garamond + Montserrat (OFL)
│   └── brand/                 ← put the approved packaging + logo files here
├── tools/                     Python/Node production pipeline (see §3)
├── source-assets/             supplied references (original screenshots + clean crops)
├── docs/                      ASSET_MANIFEST.md, CLAIMS_REVIEW.md, QA_REPORT.md
└── remotion.config.ts
```

## 3. Rebuilding everything

Requirements: Node 18+, Python 3.10+, FFmpeg, and a Chromium. `remotion.config.ts` points to
Chromium in a Playwright install; set `REMOTION_BROWSER=/path/to/chrome-headless-shell`
to override. No GPU is needed (WebGL runs through SwiftShader).

```bash
npm install
pip install numpy scipy pillow onnxruntime soundfile kokoro-onnx

# models (downloaded once, from Hugging Face) -> $MEGUMI_MODELS (default /tmp/claude-0/models)
#   onnx-community/Kokoro-82M-v1.0-ONNX-timestamped  onnx/model.onnx      -> kokoro-ts.onnx
#   onnx-community/Kokoro-82M-v1.0-ONNX              voices/af_heart.bin  -> voice_af_heart.bin
#   imgdesignart/realesrgan-x4-onnx                  onnx/model.onnx      -> realesrgan-x4.onnx
#   onnx-community/depth-anything-v2-small           onnx/model.onnx      -> depth-small.onnx

# 1) images: upscale, depth, cut-out, grain
for f in himalaya juice berry-render; do python3 -I tools/upscale.py esrgan source-assets/cropped/$f.png /tmp/up/$f-x4.png; done
python3 -I tools/depth.py source-assets/cropped/himalaya.png public/images/himalaya-depth.png 5
python3 -I tools/depth.py source-assets/cropped/juice.png    public/images/juice-depth.png 4
python3 -I tools/prepare_images.py /tmp/up

# 2) narration -> public/audio/vo/*.wav + src/data/vo.json   (voice, speed are optional)
python3 -I tools/tts.py af_heart 0.92

# 3) score, SFX, stems, mix, then loudness-normalise to -16 LUFS / -1.5 dBTP
python3 -I tools/audio.py
#    (two-pass ffmpeg loudnorm: master-mix-prenorm.wav -> master-mix.wav; see docs/QA_REPORT.md)

# 4) subtitles
python3 -I tools/make_srt.py out/megumi-film-en.srt

# 5) render
npx remotion render MegumiFilmPreview  out/megumi-preview-720p.mp4
npx remotion render MegumiFilm4K       out/megumi-film-4k-master.mp4 --crf=17
npx remotion render MegumiFilmVertical out/megumi-film-vertical-1080x1920.mp4 --crf=17
npx remotion still  Thumbnail          out/megumi-thumbnail-4k.png

# 6) delivery encodes (yuv420p / TV range / BT.709 / faststart) -> deliverables/
bash tools/deliver.sh
```

Live editing: `npx remotion studio`.

To change narration timing, edit `src/data/timeline.json`, then re-run steps 3–5. The nutrient
animation reads its word timings from `vo.json` automatically. To use a different voice, run
`python3 -I tools/tts.py bm_george 0.92` (or `bf_emma`, `am_michael`, …), then steps 3–5. To use
a professional voice-over instead, record each line as `public/audio/vo/<clip>.wav` (clip names
are in `tools/tts.py`), update the durations in `vo.json`, then run steps 3–5.

## 4. Inserting the approved packaging and the original logo (required before release)

The brief asks for the **original** bottle and carton, unchanged, and the **original** logo.
Neither file was supplied, so the film currently shows labelled placeholders.

1. **Packaging:** take the bottle and the carton from the approved packaging image without
   redrawing them, remove the background, and save them as transparent PNGs:
   - `public/brand/packaging-bottle.png`
   - `public/brand/packaging-carton.png`

   If they cannot be separated, save the whole image as `public/brand/packaging-hero.png`.
2. **Logo:** save the original logo (transparent PNG) as `public/brand/megumi-logo.png`.
3. In `src/config/brand.ts` set:
   - `PACKAGING.mode` to `"layers"` (or `"single"`), and enter `bottleAspect`, `cartonAspect`
     (width ÷ height of each PNG)
   - `PACKAGING.closeUpFocus` to the centre of the circular nutrient illustration on the bottle
     (0–1, y measured downwards)
   - `LOGO.mode` to `"image"` and `LOGO.aspect`
4. Re-render (§3, step 5).

In `"layers"` mode Scene 05 reveals the carton and bottle from darkness with a golden rim-light
sweep confined to each product's silhouette. It adds a glossy floor reflection, pushes in to the
nutrient ring at 47–50 s, and pulls back to a bottle-and-carton hero at 50–54 s. The artwork's
pixels are never altered beyond exposure; there is no warping, redrawing or re-lettering.

## 5. Notes & limitations

- The supplied images are phone screenshots (about 1200 px wide). They were enlarged 4× with
  AI super-resolution. The Scene 02 macro is a tight crop and looks soft at 4K. Licensing the
  original high-resolution files fixes this; see `docs/ASSET_MANIFEST.md`.
- The narration is AI-generated (Kokoro-82M, Apache-2.0). It is presented as usable, but a
  professional voice artist is recommended for the international master.
- Remotion is free for individuals and companies of up to 3 people; larger companies need a
  Remotion Company License.
- Claims and regulatory review: `docs/CLAIMS_REVIEW.md`.
