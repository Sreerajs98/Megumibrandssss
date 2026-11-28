/**
 * MEGUMI brand configuration.
 *
 * ASSET SLOTS — the approved packaging image and the original MEGUMI logo were not
 * supplied with the brief. Until they are, the film renders clearly-marked placeholders.
 *
 * To insert the approved assets:
 *   1. Isolate the bottle and the carton from the approved packaging image as transparent
 *      PNGs (do not redraw them) and save them as:
 *        public/brand/packaging-bottle.png
 *        public/brand/packaging-carton.png
 *      — or, if they cannot be separated, save the full image as public/brand/packaging-hero.png
 *   2. Save the original logo (transparent PNG or SVG) as public/brand/megumi-logo.png (or .svg)
 *   3. Change the `mode` values below and re-render.
 */

export const COLORS = {
  navy: "#091729",
  navyDeep: "#050d19",
  navyLift: "#13294a",
  gold: "#D7B677",
  goldDeep: "#a8834a",
  goldLight: "#f1dfb2",
  ivory: "#F5EDDD",
  orange: "#E88B22",
} as const;

export type PackagingMode = "pending" | "layers" | "single";

export const PACKAGING: {
  mode: PackagingMode;
  bottle: string;
  carton: string;
  hero: string;
  /** Aspect ratios (width / height) of the isolated PNGs, used for layout. */
  bottleAspect: number;
  cartonAspect: number;
  heroAspect: number;
  /**
   * Point on the bottle image (0-1, y down) the camera pushes into for the close-up of the
   * circular nutrient illustration. Adjust once the real artwork is in place.
   */
  closeUpFocus: { x: number; y: number };
} = {
  mode: "pending",
  bottle: "brand/packaging-bottle.png",
  carton: "brand/packaging-carton.png",
  hero: "brand/packaging-hero.png",
  bottleAspect: 0.36,
  cartonAspect: 0.42,
  heroAspect: 1.5,
  closeUpFocus: { x: 0.5, y: 0.6 },
};

export type LogoMode = "wordmark-placeholder" | "image";

export const LOGO: { mode: LogoMode; src: string; aspect: number } = {
  mode: "wordmark-placeholder",
  src: "brand/megumi-logo.png",
  aspect: 3.2,
};
