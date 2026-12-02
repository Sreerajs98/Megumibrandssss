# MEGUMI — "Nature, Refined." · Asset & Licensing Manifest

Pre-launch campaign film 01 · 60 s · version 1.0 (preview build)

This manifest lists every asset in the film, where it came from, how it was processed, and its
licensing status. **Items marked ⚠ must be cleared before public release.**

---

## 1. Visual assets by scene

| Scene | Visual | Source | Processing | Type on screen | Licence status |
|---|---|---|---|---|---|
| 01 Origin (0–8 s) | Aerial Himalayan river valley at sunrise | **Supplied by client** (`source-assets/supplied/ref-01-…`, phone screenshot, 1200×860 px image area) | Cropped from screenshot → 4× AI super-resolution (Real-ESRGAN) → monocular depth map (Depth-Anything-V2) → 2.5D camera move, procedural mist, sun glow, grade | **Animated still** (2.5D parallax), not video footage | ⚠ **Unknown.** Looks like third-party professional photography. The brief calls these images "visual references, not final assets". Licence or replace before release. |
| 02 Golden berry (8–16 s) | Sea Buckthorn branches and berries, macro framing | **Supplied by client** (`ref-03-…`, right-hand branch of the juice photograph) | Same pipeline; crop of the berry cluster, focus-pull and slow push-in | **Animated still** | ⚠ **Unknown.** Looks like a stock studio photograph. License or replace. |
| 03 Science (16–32 s) | Sea Buckthorn berries with botanical cross-section | **Supplied by client** (`ref-02-…`, 3D render on white) | 4× upscale → alpha matte from its white studio background (flood fill, no repainting) → curved light falloff on the cropped right edge | **Animated still** (fade, scale, gentle float) | ⚠ **Unknown.** Looks like a stock 3D illustration. License or replace. |
| 03 Science | Golden orbit ring, tick ring, connectors, four nutrient icons | **Original**, created in code (SVG) for this project | — | Motion graphics | ✅ Original, owned by the project |
| 04 Refinement (32–42 s) | Glass of Sea Buckthorn juice on slate with branches | **Supplied by client** (`ref-03-…`) | 4× upscale → depth map → 2.5D dolly and truck, light sweep across the glass, warm glow | **Animated still**. No liquid motion is simulated, and no facility is shown | ⚠ **Unknown.** License or replace. Not presented as a MEGUMI product. |
| 05 Reveal (42–54 s) | Approved MEGUMI 300 ml bottle + outer carton | **NOT SUPPLIED** | Placeholder slot, clearly labelled *"Approved packaging · Original bottle & carton — asset pending"* | — | ⛔ **Blocker.** The approved packaging image must be supplied (see README §4) |
| 05 Reveal | Studio set: navy cove, glossy floor, rim-light beam, light pool | **Original** (CSS/code) | — | Motion graphics | ✅ Original |
| 06 Ending (54–60 s) | MEGUMI logo | **NOT SUPPLIED** | **Typographic stand-in**: the word MEGUMI set in Cormorant Garamond with a gold metallic fill. The lotus mark in the concept screenshot was deliberately **not** used, because the brief says it is illustrative only | Typography | ⛔ **Replace with the original logo file** (README §4). The stand-in is not a logo design |
| All | Film grain, vignette, colour grade | **Original** (procedural) | — | Finishing | ✅ Original |
| Thumbnail | Berry render + ring + typography | Supplied render (⚠ as above) + original graphics | — | Still | ⚠ Follows the berry render's licence |

**No generative image or video model was used.** No scenery, fruit, product or facility was
invented. All photographic content comes from the three supplied images. Note that AI
super-resolution (Real-ESRGAN) reconstructs plausible fine texture when it enlarges an image; it
does not add or remove objects.

**Watermarks:** none are visible in the supplied images.

**Resolution note:** the supplied files are phone screenshots, so only about 1200 px of real
image width was available. After 4× super-resolution, Scenes 01, 03 and 04 hold up well at 4K.
The Scene 02 macro is a tight crop of a small area, so it is visibly soft at 4K (it reads as
shallow depth of field). It is fine at 1080p and in the vertical cut. Licensing the original
high-resolution files will improve every scene with no code changes: replace the files in
`source-assets/cropped/` and re-run the pipeline in the README.

## 2. Typography

| Font | Use | Source | Licence |
|---|---|---|---|
| Cormorant Garamond (400/500/600, italic 400/500) | Display serif, labels, tagline | `@fontsource/cormorant-garamond` 5.3.0, bundled in `public/fonts/` | ✅ SIL Open Font License 1.1 (free for commercial use; licence file included) |
| Montserrat (300/400/500) | Sans-serif captions, kickers | `@fontsource/montserrat` 5.3.0 | ✅ SIL Open Font License 1.1 |

## 3. Audio

| Asset | File | Source | Licence |
|---|---|---|---|
| English narration | `public/audio/stems/narration.wav`, clips in `public/audio/vo/` | **AI-generated** with **Kokoro-82M v1.0** (voice `af_heart`, speed 0.92), run locally (ONNX). Pronunciation set by hand for *MEGUMI* (meh-GOO-mee), *polyphenols* and *carotenoids* | ✅ Apache-2.0 model; commercial use permitted. Disclose that the voice is synthetic wherever platform or advertising rules require it. A professional voice artist can re-record the same script: the timing and subtitles are already set. |
| Original score | `public/audio/stems/music.wav` | **Original composition**, synthesised from scratch in code (`tools/audio.py`): additive strings and pads, felt piano, ambient plucks, orchestral build, resolution on D major | ✅ Original, owned by the project. No samples or loops |
| Sound design | `public/audio/stems/sfx.wav` | **Original**, synthesised (wind, transition whooshes, glass "tings" synced to the nutrients, low swells, shimmer) | ✅ Original |
| Final mix | `public/audio/master-mix.wav` | Narration + ducked score + SFX; −16 LUFS integrated, −1.5 dBTP | ✅ Original |

No copyrighted commercial music is used.

## 4. Software & models used in production

| Tool | Version | Role | Licence |
|---|---|---|---|
| Remotion | 4.0.540 | Video composition and rendering | ⚠ **Remotion License**: free for individuals and for companies of up to 3 people; larger companies need a paid Company License. Confirm MEGUMI's status before commercial use |
| React / React-DOM | 18.3.1 | UI runtime | MIT |
| three.js / @react-three/fiber / @remotion/three | 0.169.0 / 8.17.10 / 4.0.540 | WebGL 2.5D depth shader | MIT |
| FFmpeg | 6.1.1 | Encoding, loudness normalisation | LGPL/GPL (tool only) |
| Real-ESRGAN x4 (ONNX: `imgdesignart/realesrgan-x4-onnx`) | — | 4× super-resolution | Upstream Real-ESRGAN is BSD-3-Clause; the ONNX conversion repository states no licence (tool only; not distributed) |
| Depth-Anything-V2-Small (ONNX: `onnx-community/depth-anything-v2-small`) | — | Depth maps for parallax | Apache-2.0 |
| Kokoro-82M v1.0 (ONNX: `onnx-community/Kokoro-82M-v1.0-ONNX-timestamped`) | — | Narration | Apache-2.0 |
| kokoro-onnx / phonemizer / espeak-ng | 0.6.1 / 3.6.0 | Text-to-phoneme | MIT / GPL-3.0 (tools only; not distributed) |
| NumPy / SciPy / Pillow / onnxruntime | — | Audio synthesis, image processing, inference | BSD / MIT-style |

No paid services, subscriptions or external generation APIs were used.

## 5. Release checklist

- [ ] License (or replace) the three supplied photographs and the render. Obtain the original high-resolution files.
- [ ] Supply the approved packaging image and isolate the bottle and carton layers (README §4).
- [ ] Supply the original MEGUMI logo file (README §4).
- [ ] Confirm Remotion licence eligibility.
- [ ] Decide whether to keep the AI narration or record a professional voice artist, and add an AI-voice disclosure where required.
- [ ] Complete the claims review actions in `docs/CLAIMS_REVIEW.md`.

---

## Teaser 01 (8 s vertical Reel)

Every picture and sound element of Teaser 01 is original: procedural 3D terrain, clouds, leaves
and dew, synthesised music and nature sounds, and Kokoro-82M narration (Apache-2.0). No third-party
imagery or audio is used, so nothing needs clearing. The supplied style reference
(`source-assets/supplied/teaser-01-style-reference.png`) guided the look only and does not appear in the
teaser. Full table: `docs/TEASER_01.md` §3.
