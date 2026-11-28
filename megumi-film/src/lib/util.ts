import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

export const smooth = Easing.bezier(0.45, 0, 0.2, 1);
export const gentle = Easing.bezier(0.33, 0, 0.25, 1);
export const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
export const inOutSine = Easing.inOut(Easing.sin);

/** Map t (seconds) from [a,b] to [0,1], clamped, with optional easing. */
export const ramp = (t: number, a: number, b: number, easing: (x: number) => number = smooth) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

/** Fade window: rises over [a, a+fi], holds, falls over [b-fo, b]. */
export const windowFade = (t: number, a: number, b: number, fi = 0.8, fo = 0.8) =>
  Math.min(ramp(t, a, a + fi), 1 - ramp(t, b - fo, b));

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Global time in seconds. */
export const useTime = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

/**
 * Layout units. Landscape compositions are designed on a 1920x1080 grid, vertical ones on
 * 1080x1920; `u` converts design pixels to output pixels (u = 2 at 4K).
 */
export const useLayout = () => {
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  const u = vertical ? width / 1080 : width / 1920;
  return { width, height, vertical, u, W: vertical ? 1080 : 1920, H: vertical ? 1920 : 1080 };
};

export const SERIF = "'Cormorant Garamond', 'Times New Roman', serif";
export const SANS = "'Montserrat', 'Helvetica Neue', Arial, sans-serif";
