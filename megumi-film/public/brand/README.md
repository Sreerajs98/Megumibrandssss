# Brand asset slots (required before release)

Put the **approved, unaltered** MEGUMI files here, then switch the modes in `src/config/brand.ts`:

| File | What | Config |
|---|---|---|
| `packaging-bottle.png` | The approved 300 ml bottle, isolated from the approved packaging image, transparent background | `PACKAGING.mode = "layers"`, set `bottleAspect` |
| `packaging-carton.png` | The matching outer carton, isolated, transparent background | set `cartonAspect` |
| `packaging-hero.png` | *(alternative)* the full approved packaging image if bottle and carton cannot be separated | `PACKAGING.mode = "single"`, set `heroAspect` |
| `megumi-logo.png` | The original MEGUMI logo, transparent background | `LOGO.mode = "image"`, set `aspect` |

Do not redraw, regenerate or re-letter the artwork. The film only changes exposure and adds
a rim-light sweep, a floor reflection and camera movement.
