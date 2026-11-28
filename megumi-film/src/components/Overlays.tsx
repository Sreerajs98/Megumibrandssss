import React from "react";
import { AbsoluteFill, Img, random, staticFile, useCurrentFrame } from "remotion";
import { COLORS } from "../config/brand";
import { SANS, SERIF, ramp, useLayout } from "../lib/util";

/** Fine animated film grain - unifies photographic and graphic layers. */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.06 }) => {
  const frame = useCurrentFrame();
  const { u } = useLayout();
  const i = frame % 8;
  const ox = Math.floor(random(`gx${frame}`) * 512);
  const oy = Math.floor(random(`gy${frame}`) * 512);
  return (
    <>
      {/* hidden preloads so every grain tile is decoded before frames are captured */}
      <div style={{ position: "absolute", width: 1, height: 1, opacity: 0, overflow: "hidden" }}>
        {Array.from({ length: 8 }).map((_, k) => (
          <Img key={k} src={staticFile(`images/grain-${k}.png`)} style={{ width: 1, height: 1 }} />
        ))}
      </div>
      <AbsoluteFill
        style={{
          backgroundImage: `url(${staticFile(`images/grain-${i}.png`)})`,
          backgroundSize: `${384 * u}px ${384 * u}px`,
          backgroundPosition: `${ox}px ${oy}px`,
          mixBlendMode: "overlay",
          opacity,
          pointerEvents: "none",
        }}
      />
    </>
  );
};

/** Letter-by-letter reveal: opacity, de-blur and a slight rise, with a gentle tracking drift. */
export const RevealText: React.FC<{
  text: string;
  t: number;
  start: number;
  end?: number;
  fadeOut?: number;
  stagger?: number;
  dur?: number;
  style?: React.CSSProperties;
  tracking?: [number, number];
  rise?: number;
  blur?: number;
}> = ({ text, t, start, end = 1e9, fadeOut = 0.8, stagger = 0.045, dur = 0.9, style, tracking, rise = 10, blur = 8 }) => {
  const { u } = useLayout();
  const out = 1 - ramp(t, end - fadeOut, end);
  const trackP = ramp(t, start, end, (x) => x);
  const letterSpacing = tracking ? `${tracking[0] + (tracking[1] - tracking[0]) * trackP}em` : undefined;
  const chars = Array.from(text);
  return (
    <div style={{ whiteSpace: "pre", letterSpacing, ...style, opacity: out }}>
      {chars.map((c, i) => {
        const p = ramp(t, start + i * stagger, start + i * stagger + dur);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: p,
              filter: p < 1 ? `blur(${(1 - p) * blur * u}px)` : undefined,
              transform: `translateY(${(1 - p) * rise * u}px)`,
            }}
          >
            {c === " " ? " " : c}
          </span>
        );
      })}
    </div>
  );
};

/** Hairline gold rule that draws outward from its centre. */
export const GoldRule: React.FC<{ t: number; start: number; end?: number; width: number; style?: React.CSSProperties }> = ({
  t,
  start,
  end = 1e9,
  width,
  style,
}) => {
  const { u } = useLayout();
  const p = ramp(t, start, start + 1.2);
  const out = 1 - ramp(t, end - 0.8, end);
  return (
    <div
      style={{
        height: Math.max(1, 1.5 * u),
        width: width * u * p,
        background: `linear-gradient(90deg, transparent, ${COLORS.gold}, transparent)`,
        opacity: out,
        ...style,
      }}
    />
  );
};

/** Metallic gold text fill with a moving light sweep. */
export const goldFill = (sweep: number): React.CSSProperties => ({
  backgroundImage: `linear-gradient(100deg, #9c7a43 0%, #c9a463 ${18 + sweep * 0}%, #ecd8a4 ${
    30 + sweep * 50
  }%, #fff6dc ${34 + sweep * 50}%, #e6cf98 ${38 + sweep * 50}%, #c9a463 ${60 + sweep * 30}%, #a8834a 100%)`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
});

export const Disclaimer: React.FC<{ text: string; opacity: number; bottom?: number; size?: number; maxWidth?: number }> = ({
  text,
  opacity,
  bottom = 54,
  size = 19,
  maxWidth = 1400,
}) => {
  const { u } = useLayout();
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", pointerEvents: "none" }}>
      <div
        style={{
          marginBottom: bottom * u,
          maxWidth: maxWidth * u,
          textAlign: "center",
          fontFamily: SANS,
          fontWeight: 400,
          fontSize: size * u,
          lineHeight: 1.5,
          letterSpacing: "0.04em",
          color: COLORS.ivory,
          opacity: opacity * 0.82,
          textShadow: `0 0 ${12 * u}px rgba(0,0,0,0.6)`,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

export const serifCaps = (u: number, size: number, tracking = 0.3): React.CSSProperties => ({
  fontFamily: SERIF,
  fontWeight: 500,
  fontSize: size * u,
  letterSpacing: `${tracking}em`,
  textTransform: "uppercase",
  color: COLORS.ivory,
  lineHeight: 1.05,
});

export const sansCaps = (u: number, size: number, tracking = 0.42): React.CSSProperties => ({
  fontFamily: SANS,
  fontWeight: 400,
  fontSize: size * u,
  letterSpacing: `${tracking}em`,
  textTransform: "uppercase",
  color: COLORS.ivory,
  lineHeight: 1.2,
});
