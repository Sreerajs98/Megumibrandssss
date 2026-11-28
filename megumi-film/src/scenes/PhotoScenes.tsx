import React from "react";
import { AbsoluteFill } from "remotion";
import { DepthPhoto } from "../components/DepthPhoto";
import { GoldRule, RevealText, serifCaps } from "../components/Overlays";
import { COLORS } from "../config/brand";
import { SERIF, inOutSine, lerp, ramp, useLayout } from "../lib/util";

const HIMALAYA_ASPECT = 1200 / 860;
const JUICE_ASPECT = 1200 / 788;

/* ------------------------------------------------------------------ Scene 01 — 00:00–00:08 */
export const S1Origin: React.FC<{ t: number }> = ({ t }) => {
  const { width, height, vertical, u } = useLayout();
  if (t > 9.3) return null;
  const p = ramp(t, 0, 9.3, inOutSine);
  const cam = vertical
    ? { zoom: lerp(1.04, 1.2, p), cx: lerp(0.5, 0.54, p), cy: lerp(0.53, 0.47, p), dolly: lerp(0, 0.13, p), shiftX: lerp(-0.003, 0.004, p), shiftY: 0, focus: 0.15 }
    : { zoom: lerp(1.06, 1.3, p), cx: lerp(0.5, 0.53, p), cy: lerp(0.56, 0.47, p), dolly: lerp(0, 0.14, p), shiftX: lerp(-0.004, 0.006, p), shiftY: 0, focus: 0.15 };
  // dark cinematic fade-in, then a warm light-wash that carries us into the berries
  const exposure = lerp(0, 1, ramp(t, 0.15, 2.8, (x) => x * x * (3 - 2 * x)));
  const wash = ramp(t, 7.4, 8.9);
  const look = {
    exposure,
    contrast: 0.16,
    saturation: 1.06,
    warmth: 0.7,
    lift: [0.012, 0.017, 0.032] as [number, number, number],
    gain: [1.03, 1.0, 0.95] as [number, number, number],
    fog: 0.34 + wash * 0.25,
    fogColor: [0.98, 0.87, 0.7] as [number, number, number],
    fogScale: 2.2,
    fogDrift: [0.035, 0.006] as [number, number],
    sun: (vertical ? [0.1, 0.1] : [0.07, 0.12]) as [number, number],
    sunStrength: 0.17 + 0.03 * Math.sin(t * 0.9) + wash * 0.5,
    sunColor: [1, 0.86, 0.62] as [number, number, number],
    sunSize: vertical ? 0.22 : 0.3,
    vignette: 0.45,
  };
  const textTop = vertical ? 1180 : 690;
  return (
    <AbsoluteFill>
      <DepthPhoto src="images/himalaya.jpg" depthSrc="images/himalaya-depth.png" imgAspect={HIMALAYA_ASPECT}
        width={width} height={height} time={t} cam={cam} look={look} />
      {/* soft lower gradient for title legibility */}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 45%, rgba(5,13,25,${0.45 * exposure}) 100%)` }} />
      <AbsoluteFill style={{ alignItems: "center" }}>
        <div style={{ position: "absolute", top: textTop * u, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <RevealText text="THE HIMALAYAS" t={t} start={2.3} end={7.5} fadeOut={1.0} stagger={0.06} dur={1.1}
            tracking={[0.42, 0.5]}
            style={{ ...serifCaps(u, vertical ? 58 : 66), paddingLeft: "0.45em", textShadow: `0 0 ${30 * u}px rgba(0,0,0,0.5)` }} />
          <GoldRule t={t} start={3.2} end={7.5} width={vertical ? 200 : 240} style={{ marginTop: 26 * u }} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ Scene 02 — 00:08–00:16 */
export const S2Berry: React.FC<{ t: number }> = ({ t }) => {
  const { width, height, vertical, u } = useLayout();
  if (t < 7.6 || t > 17.0) return null;
  const p = ramp(t, 7.6, 17.0, inOutSine);
  const cam = vertical
    ? { zoom: lerp(1.9, 2.2, p), cx: lerp(0.862, 0.87, p), cy: lerp(0.37, 0.36, p), dolly: lerp(0, 0.08, p), shiftX: lerp(0.004, -0.004, p), shiftY: 0, focus: 0.55 }
    : { zoom: lerp(3.55, 4.05, p), cx: lerp(0.858, 0.872, p), cy: lerp(0.355, 0.37, p), dolly: lerp(0, 0.08, p), shiftX: lerp(0.004, -0.004, p), shiftY: 0, focus: 0.55 };
  const enter = ramp(t, 7.6, 8.9);
  const focusBlur = (1 - ramp(t, 7.9, 9.6, (x) => 1 - (1 - x) * (1 - x))) * 16 * u;
  // exit: darken into the navy science environment
  const exitDark = ramp(t, 15.3, 16.7);
  const look = {
    exposure: 1 - exitDark * 0.85,
    contrast: 0.14,
    saturation: 1.08,
    warmth: 0.5,
    lift: [0.008, 0.014, 0.03] as [number, number, number],
    gain: [1.03, 1.0, 0.96] as [number, number, number],
    sun: (vertical ? [0.15, 0.08] : [0.12, 0.1]) as [number, number],
    sunStrength: 0.12 * (1 - exitDark),
    sunColor: [1, 0.85, 0.6] as [number, number, number],
    sunSize: 0.35,
    vignette: 0.5,
  };
  const titleTop = vertical ? 1240 : 420;
  return (
    <AbsoluteFill style={{ opacity: enter }}>
      <DepthPhoto src="images/juice.jpg" depthSrc="images/juice-depth.png" imgAspect={JUICE_ASPECT}
        width={width} height={height} time={t} cam={cam} look={look}
        style={{ filter: focusBlur > 0.3 ? `blur(${focusBlur}px)` : undefined }} />
      {/* readability gradient on the title side */}
      <AbsoluteFill
        style={{
          background: vertical
            ? `linear-gradient(180deg, transparent 48%, rgba(5,13,25,0.62) 70%, rgba(5,13,25,0.72) 100%)`
            : `linear-gradient(90deg, rgba(5,13,25,0.78) 0%, rgba(5,13,25,0.5) 34%, transparent 58%)`,
          opacity: 1 - exitDark,
        }}
      />
      <AbsoluteFill style={{ alignItems: vertical ? "center" : "flex-start" }}>
        <div style={{ position: "absolute", top: titleTop * u, left: vertical ? undefined : 150 * u,
          display: "flex", flexDirection: "column", alignItems: vertical ? "center" : "flex-start" }}>
          <RevealText text="SEA BUCKTHORN" t={t} start={8.95} end={15.6} fadeOut={0.9} stagger={0.05} dur={1.0}
            tracking={[0.16, 0.2]}
            style={{ ...serifCaps(u, vertical ? 76 : 92), fontWeight: 600, textShadow: `0 0 ${24 * u}px rgba(0,0,0,0.45)` }} />
          <GoldRule t={t} start={9.6} end={15.6} width={vertical ? 220 : 260}
            style={{ marginTop: 22 * u, marginBottom: 20 * u, alignSelf: vertical ? "center" : "flex-start",
              background: vertical ? undefined : `linear-gradient(90deg, ${COLORS.gold}, transparent)` }} />
          <RevealText text="Hippophae rhamnoides" t={t} start={10.0} end={15.6} fadeOut={0.9} stagger={0.025} dur={0.9}
            style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: (vertical ? 40 : 42) * u,
              color: COLORS.gold, letterSpacing: "0.04em", textShadow: `0 0 ${18 * u}px rgba(0,0,0,0.5)` }} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ Scene 04 — 00:32–00:42 */
export const S4Refine: React.FC<{ t: number }> = ({ t }) => {
  const { width, height, vertical } = useLayout();
  if (t < 31.4 || t > 42.4) return null;
  const p = ramp(t, 31.4, 42.4, inOutSine);
  const cam = vertical
    ? { zoom: lerp(1.02, 1.14, p), cx: lerp(0.615, 0.62, p), cy: lerp(0.55, 0.58, p), dolly: lerp(0, 0.06, p), shiftX: lerp(-0.01, 0.01, p), shiftY: 0, focus: 0.82 }
    : { zoom: lerp(1.05, 1.22, p), cx: lerp(0.54, 0.585, p), cy: lerp(0.54, 0.585, p), dolly: lerp(0, 0.07, p), shiftX: lerp(-0.012, 0.012, p), shiftY: 0, focus: 0.82 };
  const enter = ramp(t, 31.5, 32.7);
  const exitDark = ramp(t, 41.1, 42.05);
  const look = {
    exposure: (0.25 + 0.75 * ramp(t, 31.5, 33.0)) * (1 - exitDark),
    contrast: 0.18,
    saturation: 1.06,
    warmth: 0.45,
    lift: [0.006, 0.012, 0.028] as [number, number, number],
    gain: [1.04, 1.0, 0.95] as [number, number, number],
    sweepRect: [0.5, 0.3, 0.74, 0.95] as [number, number, number, number],
    sweepPos: lerp(-0.25, 1.45, ramp(t, 35.0, 39.0, inOutSine)),
    sweepStrength: 0.38,
    glow: [0.62, 0.93, 0.12] as [number, number, number],
    glowStrength: 0.07 + 0.025 * Math.sin(t * 1.3),
    sun: [0.82, 0.12] as [number, number],
    sunStrength: 0.06,
    sunColor: [1, 0.8, 0.55] as [number, number, number],
    sunSize: 0.4,
    vignette: 0.55,
  };
  return (
    <AbsoluteFill style={{ opacity: enter }}>
      <DepthPhoto src="images/juice.jpg" depthSrc="images/juice-depth.png" imgAspect={JUICE_ASPECT}
        width={width} height={height} time={t} cam={cam} look={look} />
    </AbsoluteFill>
  );
};
