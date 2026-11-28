import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { Disclaimer, GoldRule, RevealText, goldFill, sansCaps } from "../components/Overlays";
import { COLORS, PACKAGING } from "../config/brand";
import { SANS, SERIF, gentle, inOutSine, lerp, ramp, useLayout } from "../lib/util";

/**
 * Scene 05 — product reveal in a midnight-navy studio.
 * The approved packaging artwork is displayed exactly as supplied (no redraw, no distortion):
 * only exposure, a rim-light sweep confined to the product silhouette, and a floor reflection.
 */

type Item = { src: string; aspect: number; h: number; x: number };

const Product: React.FC<{ item: Item; floorY: number; u: number; bright: number; sweep: number; sweep2: number }> = ({
  item, floorY, u, bright, sweep, sweep2,
}) => {
  const w = item.h * item.aspect;
  const left = (item.x - w / 2) * u;
  const top = (floorY - item.h) * u;
  const url = staticFile(item.src);
  const maskBase: React.CSSProperties = {
    WebkitMaskImage: `url(${url})`,
    WebkitMaskSize: "100% 100%",
    maskImage: `url(${url})`,
    maskSize: "100% 100%",
  };
  const band = (pos: number, a: number) =>
    `linear-gradient(105deg, transparent ${pos * 100 - 18}%, rgba(255,236,196,${a}) ${pos * 100}%, transparent ${pos * 100 + 18}%)`;
  return (
    <>
      {/* reflection on the glossy floor */}
      <Img
        src={url}
        style={{
          position: "absolute", left, top: floorY * u, width: w * u, height: item.h * u,
          transform: "scaleY(-1)", transformOrigin: "50% 0%", opacity: 0.22 * bright,
          WebkitMaskImage: "linear-gradient(0deg, rgba(0,0,0,0.9) 0%, transparent 32%)",
          maskImage: "linear-gradient(0deg, rgba(0,0,0,0.9) 0%, transparent 32%)",
          filter: `brightness(${0.6 * bright}) blur(${1.5 * u}px)`,
        }}
      />
      <Img
        src={url}
        style={{
          position: "absolute", left, top, width: w * u, height: item.h * u,
          filter: `brightness(${bright}) drop-shadow(0 ${20 * u}px ${40 * u}px rgba(0,0,0,0.5))`,
        }}
      />
      {/* golden rim-light sweep, confined to the product silhouette */}
      <div style={{ position: "absolute", left, top, width: w * u, height: item.h * u, ...maskBase,
        backgroundImage: `${band(sweep, 0.55)}, ${band(sweep2, 0.3)}`, mixBlendMode: "screen" }} />
    </>
  );
};

export const S5Reveal: React.FC<{ t: number }> = ({ t }) => {
  const { vertical, u, W, H } = useLayout();
  if (t < 42.05 || t > 54.9) return null;

  const mode = PACKAGING.mode;
  const studio = ramp(t, 42.0, 44.4, (x) => x * x);
  const bright = lerp(0.04, 0.32, ramp(t, 42.3, 43.6)) + 0.68 * ramp(t, 43.8, 45.6, gentle);
  const sweep = lerp(-0.3, 1.3, ramp(t, 42.4, 45.4, inOutSine));
  const sweep2 = lerp(-0.3, 1.3, ramp(t, 51.2, 53.6, inOutSine));
  const beamX = lerp(-0.1, 1.1, ramp(t, 42.2, 45.0, inOutSine));

  // layout
  const floorY = vertical ? 1430 : 820;
  const groupX = vertical ? 540 : 1310;
  const cartonH = vertical ? 640 : 600;
  const bottleH = vertical ? 580 : 540;
  const gap = 22;
  const cartonW = cartonH * PACKAGING.cartonAspect;
  const bottleW = bottleH * PACKAGING.bottleAspect;
  const items: Item[] =
    mode === "layers"
      ? [
          { src: PACKAGING.carton, aspect: PACKAGING.cartonAspect, h: cartonH, x: groupX - gap - cartonW / 2 + (cartonW - bottleW) / 4 },
          { src: PACKAGING.bottle, aspect: PACKAGING.bottleAspect, h: bottleH, x: groupX + gap + bottleW / 2 + (cartonW - bottleW) / 4 },
        ]
      : mode === "single"
        ? [{ src: PACKAGING.hero, aspect: PACKAGING.heroAspect, h: Math.min(cartonH, (vertical ? 900 : 760) / PACKAGING.heroAspect), x: groupX }]
        : [];

  // close-up of the circular nutrient illustration (only when real artwork is present)
  const closeIn = mode === "pending" ? 0 : ramp(t, 47.3, 49.6, inOutSine) * (1 - ramp(t, 50.4, 52.4, inOutSine));
  const bottle = mode === "layers" ? items[1] : items[0];
  const focusX = bottle ? bottle.x - (bottle.h * bottle.aspect) / 2 + bottle.h * bottle.aspect * PACKAGING.closeUpFocus.x : groupX;
  const focusY = bottle ? floorY - bottle.h + bottle.h * PACKAGING.closeUpFocus.y : floorY - 300;
  const camScale = lerp(1, 2.0, closeIn) * lerp(1, 1.04, ramp(t, 42, 54.9, (x) => x));
  const textVis = (1 - closeIn * 1.4) * (1 - ramp(t, 53.0, 53.75));
  const wordP = ramp(t, 44.5, 45.9, gentle);

  // text
  const textLeft = vertical ? undefined : 170;
  const textTop = vertical ? 300 : 360;
  const align = vertical ? "center" : "flex-start";

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* studio: midnight navy cove + glossy floor */}
      <AbsoluteFill style={{ opacity: studio }}>
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse ${vertical ? "120% 50%" : "60% 70%"} at ${(groupX / W) * 100}% ${(floorY / H) * 100 - 8}%, #17325a 0%, ${COLORS.navy} 45%, ${COLORS.navyDeep} 100%)`,
          }}
        />
        <div style={{ position: "absolute", left: 0, right: 0, top: floorY * u, bottom: 0,
          background: `linear-gradient(180deg, rgba(30,60,100,0.35) 0%, rgba(5,13,25,0.9) 55%)` }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: (floorY - 1) * u, height: 1.5 * u,
          background: `linear-gradient(90deg, transparent, rgba(215,182,119,0.25), transparent)` }} />
      </AbsoluteFill>

      {/* moving golden rim-light beam */}
      <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: 0, height: (floorY + 120) * u, width: 300 * u, left: (beamX * W - 150) * u,
          background: "linear-gradient(90deg, transparent, rgba(232,190,120,0.10) 30%, rgba(255,222,160,0.26) 50%, rgba(232,190,120,0.10) 70%, transparent)",
          WebkitMaskImage: "linear-gradient(180deg, rgba(0,0,0,0.25) 0%, #000 35%, #000 80%, transparent 100%)",
          maskImage: "linear-gradient(180deg, rgba(0,0,0,0.25) 0%, #000 35%, #000 80%, transparent 100%)",
          opacity: (1 - ramp(t, 44.6, 45.8)) * ramp(t, 42.0, 42.8), filter: `blur(${26 * u}px)` }} />
        {/* where the beam touches the floor */}
        <div style={{ position: "absolute", top: (floorY - 40) * u, height: 120 * u, width: 520 * u, left: (beamX * W - 260) * u,
          background: "radial-gradient(ellipse 50% 40% at 50% 40%, rgba(255,214,150,0.22), transparent 70%)",
          opacity: (1 - ramp(t, 44.6, 45.8)) * ramp(t, 42.0, 42.8) }} />
      </AbsoluteFill>

      {/* key light pool on the stage */}
      <div style={{ position: "absolute", left: (groupX - 520) * u, top: (floorY - 620) * u, width: 1040 * u, height: 820 * u,
        background: "radial-gradient(ellipse 50% 50% at 50% 70%, rgba(255,226,170,0.16) 0%, rgba(215,182,119,0.05) 45%, transparent 70%)",
        opacity: ramp(t, 43.6, 45.4), mixBlendMode: "screen" }} />

      {/* product group with camera move */}
      <AbsoluteFill style={{ transform: `scale(${camScale})`, transformOrigin: `${(focusX / W) * 100}% ${(focusY / H) * 100}%` }}>
        {items.map((it) => (
          <Product key={it.src} item={it} floorY={floorY} u={u} bright={bright} sweep={sweep} sweep2={sweep2} />
        ))}
        {mode === "pending" ? <PendingSlot t={t} groupX={groupX} floorY={floorY} h={cartonH + 20} w={cartonW + bottleW + gap * 2 + 140} /> : null}
      </AbsoluteFill>

      {/* typography */}
      <AbsoluteFill style={{ alignItems: vertical ? "center" : "flex-start", opacity: Math.max(0, textVis) }}>
        <div style={{ position: "absolute", top: textTop * u, left: textLeft !== undefined ? textLeft * u : undefined,
          display: "flex", flexDirection: "column", alignItems: align }}>
          <RevealText text="INTRODUCING" t={t} start={44.2} stagger={0.035} dur={0.8}
            style={{ ...sansCaps(u, vertical ? 24 : 24, 0.55), color: COLORS.gold, paddingLeft: vertical ? "0.55em" : 0 }} />
          {/* wordmark as one element so the metallic fill spans the whole word */}
          <div style={{ fontFamily: SERIF, fontWeight: 500, fontSize: (vertical ? 116 : 128) * u,
            letterSpacing: `${lerp(0.32, 0.24, wordP)}em`, lineHeight: 1.1, marginTop: 10 * u, paddingLeft: vertical ? "0.24em" : 0,
            opacity: wordP, filter: wordP < 1 ? `blur(${(1 - wordP) * 14 * u}px)` : undefined,
            transform: `translateY(${(1 - wordP) * 12 * u}px)`, ...goldFill(ramp(t, 45.4, 47.6, (x) => x)) }}>
            MEGUMI
          </div>
          <GoldRule t={t} start={45.6} width={vertical ? 240 : 300}
            style={{ marginTop: 18 * u, marginBottom: 26 * u, background: vertical ? undefined : `linear-gradient(90deg, ${COLORS.gold}, transparent)` }} />
          <RevealText text="HIMALAYAN SEA BUCKTHORN" t={t} start={46.3} stagger={0.025} dur={0.8}
            style={{ ...sansCaps(u, vertical ? 22 : 22, 0.42), paddingLeft: vertical ? "0.42em" : 0 }} />
        </div>
      </AbsoluteFill>

      <Disclaimer text="Product concept — currently in development." opacity={ramp(t, 46.8, 47.8) * Math.max(0, textVis)}
        bottom={vertical ? 330 : 46} size={vertical ? 25 : 19} />
    </AbsoluteFill>
  );
};

/** Clearly-marked slot shown until the approved packaging artwork is supplied. */
const PendingSlot: React.FC<{ t: number; groupX: number; floorY: number; h: number; w: number }> = ({ t, groupX, floorY, h, w }) => {
  const { u } = useLayout();
  const p = ramp(t, 43.6, 45.2);
  const x0 = groupX - w / 2;
  const y0 = floorY - h;
  const L = 46;
  const corner = (x: number, y: number, dx: number, dy: number) => (
    <path d={`M ${x + dx * L} ${y} L ${x} ${y} L ${x} ${y + dy * L}`} fill="none" stroke={COLORS.gold} strokeWidth={1.6} />
  );
  return (
    <div style={{ position: "absolute", left: x0 * u, top: y0 * u, width: w * u, height: h * u, opacity: p }}>
      <svg width={w * u} height={h * u} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {corner(0, 0, 1, 1)}
        {corner(w, 0, -1, 1)}
        {corner(0, h, 1, -1)}
        {corner(w, h, -1, -1)}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        textAlign: "center", gap: 14 * u }}>
        <div style={{ fontFamily: SANS, fontSize: 17 * u, letterSpacing: "0.38em", color: COLORS.gold, textTransform: "uppercase" }}>
          Approved packaging
        </div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 30 * u, color: COLORS.ivory, opacity: 0.85 }}>
          Original bottle &amp; carton — asset pending
        </div>
      </div>
    </div>
  );
};
