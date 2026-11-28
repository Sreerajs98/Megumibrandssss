import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { goldFill, sansCaps } from "./components/Overlays";
import { COLORS, LOGO } from "./config/brand";
import { loadFonts } from "./lib/fonts";
import { SERIF, useLayout } from "./lib/util";
import { BERRY_MASK } from "./scenes/Science";

loadFonts();

const BERRY_ASPECT = 2354 / 2600;

/** Campaign thumbnail (static). Uses only supplied imagery + brand typography. */
export const Thumbnail: React.FC = () => {
  const { u, vertical, W, H } = useLayout();
  const cx = vertical ? 540 : 1410;
  const cy = vertical ? 1160 : 540;
  const R = vertical ? 330 : 340;
  const bh = vertical ? 560 : 580;
  return (
    <AbsoluteFill style={{ background: COLORS.navyDeep }}>
      <AbsoluteFill
        style={{ background: `radial-gradient(ellipse 60% 80% at ${(cx / W) * 100}% ${(cy / H) * 100}%, #17325a 0%, ${COLORS.navy} 45%, ${COLORS.navyDeep} 100%)` }}
      />
      <div style={{ position: "absolute", left: (cx - 440) * u, top: (cy - 440) * u, width: 880 * u, height: 880 * u, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(232,139,34,0.24) 0%, rgba(215,182,119,0.06) 45%, transparent 70%)" }} />
      <svg width={W * u} height={H * u} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={COLORS.gold} strokeWidth={2} />
        <circle cx={cx} cy={cy} r={R - 36} fill="none" stroke={COLORS.gold} strokeWidth={0.8} opacity={0.2} />
        {Array.from({ length: 120 }).map((_, i) => {
          const a = (i / 120) * Math.PI * 2;
          const r1 = R + 16;
          const r2 = R + (i % 10 === 0 ? 30 : 23);
          return <line key={i} x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2}
            stroke={COLORS.gold} strokeWidth={i % 10 === 0 ? 1.2 : 0.7} opacity={0.4} />;
        })}
        {[215, 325, 35, 145].map((d) => {
          const a = (d * Math.PI) / 180;
          return <circle key={d} cx={cx + Math.cos(a) * R} cy={cy + Math.sin(a) * R} r={6} fill={COLORS.goldLight} />;
        })}
      </svg>
      <Img src={staticFile("images/berry-cutout.png")}
        style={{ position: "absolute", height: bh * u, width: bh * BERRY_ASPECT * u, left: (cx - (bh * BERRY_ASPECT) / 2 + 12) * u, top: (cy - bh / 2) * u,
          filter: `drop-shadow(0 ${18 * u}px ${40 * u}px rgba(0,0,0,0.45))`,
          WebkitMaskImage: BERRY_MASK, maskImage: BERRY_MASK }} />

      <div style={{ position: "absolute", left: vertical ? 0 : 150 * u, right: vertical ? 0 : undefined, top: (vertical ? 250 : 330) * u,
        display: "flex", flexDirection: "column", alignItems: vertical ? "center" : "flex-start" }}>
        <div style={{ ...sansCaps(u, 22, 0.5), color: COLORS.gold }}>Himalayan Sea Buckthorn</div>
        {LOGO.mode === "image" ? (
          <Img src={staticFile(LOGO.src)} style={{ width: 620 * u, height: (620 / LOGO.aspect) * u, objectFit: "contain", marginTop: 26 * u }} />
        ) : (
          <div style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 136 * u, letterSpacing: "0.2em", lineHeight: 1.05, marginTop: 18 * u, ...goldFill(0.45) }}>
            MEGUMI
          </div>
        )}
        <div style={{ height: 1.5 * u, width: 300 * u, marginTop: 22 * u, marginBottom: 30 * u,
          background: vertical ? `linear-gradient(90deg, transparent, ${COLORS.gold}, transparent)` : `linear-gradient(90deg, ${COLORS.gold}, transparent)` }} />
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 70 * u, color: COLORS.ivory }}>Nature, Refined.</div>
        <div style={{ ...sansCaps(u, 22, 0.55), color: COLORS.gold, marginTop: 50 * u, fontWeight: 500 }}>Coming soon</div>
      </div>
    </AbsoluteFill>
  );
};
