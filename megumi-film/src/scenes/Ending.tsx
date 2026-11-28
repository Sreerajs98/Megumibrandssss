import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { GoldRule, RevealText, goldFill, sansCaps } from "../components/Overlays";
import { COLORS, LOGO } from "../config/brand";
import { SERIF, gentle, lerp, ramp, useLayout } from "../lib/util";

/** Scene 06 — signature brand ending. */
export const S6Ending: React.FC<{ t: number }> = ({ t }) => {
  const { vertical, u } = useLayout();
  if (t < 53.7) return null;
  const enter = ramp(t, 53.75, 54.6);
  const logoP = ramp(t, 54.35, 55.6, gentle);
  const sweep = ramp(t, 55.0, 56.8, (x) => x);
  const k = vertical ? 0.82 : 1;
  const push = lerp(1.0, 1.03, ramp(t, 54, 60, (x) => x));

  return (
    <AbsoluteFill style={{ opacity: enter }}>
      <AbsoluteFill
        style={{ background: `radial-gradient(ellipse ${vertical ? "100% 60%" : "75% 90%"} at 50% 46%, #102544 0%, ${COLORS.navy} 50%, ${COLORS.navyDeep} 100%)` }}
      />
      {/* faint light sweep across the frame */}
      <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: 0, bottom: 0, width: "30%", left: `${lerp(-35, 110, sweep)}%`,
          background: "linear-gradient(100deg, transparent, rgba(215,182,119,0.06), transparent)", filter: `blur(${30 * u}px)` }} />
      </AbsoluteFill>

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `scale(${push})` }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: (vertical ? -120 : -40) * u }}>
          {LOGO.mode === "image" ? (
            <Img src={staticFile(LOGO.src)}
              style={{ width: (vertical ? 620 : 700) * u, height: ((vertical ? 620 : 700) / LOGO.aspect) * u, objectFit: "contain",
                opacity: logoP, filter: `blur(${(1 - logoP) * 12 * u}px)`, transform: `scale(${lerp(0.96, 1, logoP)})` }} />
          ) : (
            <div
              style={{
                fontFamily: SERIF, fontWeight: 500, fontSize: 150 * k * u, letterSpacing: `${lerp(0.42, 0.34, logoP)}em`,
                paddingLeft: "0.34em", lineHeight: 1.0, opacity: logoP, filter: `blur(${(1 - logoP) * 14 * u}px)`,
                ...goldFill(sweep),
              }}
            >
              MEGUMI
            </div>
          )}
          <RevealText text="NATURAL WELLNESS" t={t} start={55.1} stagger={0.03} dur={0.8}
            style={{ ...sansCaps(u, 24 * k, 0.62), paddingLeft: "0.62em", marginTop: 26 * u, opacity: 0.9 }} />
          <GoldRule t={t} start={55.6} width={vertical ? 180 : 200} style={{ marginTop: 40 * u, marginBottom: 34 * u }} />
          <RevealText text="Nature, Refined." t={t} start={56.15} stagger={0.04} dur={0.9}
            style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: 72 * k * u, color: COLORS.ivory, letterSpacing: "0.02em" }} />
          <RevealText text="COMING SOON" t={t} start={57.85} stagger={0.04} dur={0.8}
            style={{ ...sansCaps(u, 22 * k, 0.55), color: COLORS.gold, paddingLeft: "0.55em", marginTop: 60 * u, fontWeight: 500 }} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
