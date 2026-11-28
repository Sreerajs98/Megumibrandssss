import React from "react";
import { AbsoluteFill, Img, random, staticFile } from "remotion";
import { Disclaimer } from "../components/Overlays";
import { COLORS } from "../config/brand";
import timeline from "../data/timeline.json";
import vo from "../data/vo.json";
import { SERIF, gentle, lerp, outExpo, ramp, useLayout } from "../lib/util";

const BERRY_ASPECT = 2354 / 2600;
const S3_VO_START = timeline.vo.find((v) => v.clip === "s3_science")!.start;
const CUE = vo.clips.s3_science.words as Record<string, number>;
const cue = (w: string) => S3_VO_START + CUE[w];

const STROKE = COLORS.gold;
// light fall-off is baked into berry-cutout.png (tools/prepare_images.py); no extra mask needed
export const BERRY_MASK = "none";

/* Minimal line icons, 100x100 viewBox, drawn with an animated stroke. */
const Icon: React.FC<{ kind: string; p: number }> = ({ kind, p }) => {
  const dash = (len: number) => ({ strokeDasharray: len, strokeDashoffset: len * (1 - p) });
  const common = { fill: "none", stroke: STROKE, strokeWidth: 2.2, strokeLinecap: "round" as const };
  switch (kind) {
    case "vitc": // citrus cross-section
      return (
        <g>
          <circle cx={50} cy={50} r={27} {...common} style={dash(170)} />
          <circle cx={50} cy={50} r={21} {...common} strokeWidth={1.4} style={dash(132)} />
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <line key={i} x1={50 + Math.cos(a) * 4} y1={50 + Math.sin(a) * 4} x2={50 + Math.cos(a) * 20} y2={50 + Math.sin(a) * 20}
                {...common} strokeWidth={1.4} style={dash(16)} />
            );
          })}
        </g>
      );
    case "omega": // droplet with omega glyph
      return (
        <g>
          <path d="M50 18 C 50 18, 28 44, 28 58 A 22 22 0 0 0 72 58 C 72 44, 50 18, 50 18 Z" {...common} style={dash(150)} />
          <text x={50} y={69} textAnchor="middle" fontFamily={SERIF} fontSize={30} fontWeight={500} fill={STROKE} opacity={p}>
            Ω
          </text>
        </g>
      );
    case "poly": { // phenolic ring
      const pts = Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        return `${50 + Math.cos(a) * 24},${54 + Math.sin(a) * 24}`;
      });
      return (
        <g>
          <polygon points={pts.join(" ")} {...common} style={dash(150)} />
          <circle cx={50} cy={54} r={12} {...common} strokeWidth={1.4} style={dash(76)} />
          <line x1={50} y1={30} x2={50} y2={17} {...common} style={dash(14)} />
          <circle cx={50} cy={13} r={4} {...common} strokeWidth={1.6} style={dash(26)} />
        </g>
      );
    }
    default: // carotenoid pigment burst
      return (
        <g>
          <circle cx={50} cy={50} r={11} fill={COLORS.orange} opacity={0.75 * p} />
          <circle cx={50} cy={50} r={11} {...common} style={dash(70)} />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            const r2 = i % 2 ? 24 : 29;
            return (
              <line key={i} x1={50 + Math.cos(a) * 17} y1={50 + Math.sin(a) * 17} x2={50 + Math.cos(a) * r2} y2={50 + Math.sin(a) * r2}
                {...common} strokeWidth={1.6} style={dash(13)} />
            );
          })}
        </g>
      );
  }
};

type Node = { key: string; label: string; icon: string; angle: number; cueWord: string };
const NODES: Node[] = [
  { key: "vitc", label: "Vitamin C", icon: "vitc", angle: 215, cueWord: "vitamin" },
  { key: "omega", label: "Omega 3, 6, 7 & 9", icon: "omega", angle: 325, cueWord: "fatty" },
  { key: "poly", label: "Polyphenols", icon: "poly", angle: 35, cueWord: "polyphenols" },
  { key: "caro", label: "Carotenoids", icon: "caro", angle: 145, cueWord: "carotenoids" },
];
const VERTICAL_ANGLES: Record<string, number> = { vitc: 235, omega: 305, poly: 55, caro: 125 };

export const S3Science: React.FC<{ t: number }> = ({ t }) => {
  const { vertical, u, W, H } = useLayout();
  if (t < 15.5 || t > 32.8) return null;

  const enter = ramp(t, 15.6, 16.7);
  const push = lerp(1, 1.035, ramp(t, 16, 32.8, (x) => x));
  const cx = W / 2;
  const cy = vertical ? 900 : 520;
  const R = vertical ? 300 : 330;
  const berryH = vertical ? 500 : 560;
  const berryP = ramp(t, 16.1, 17.8, gentle);
  const ringP = ramp(t, 16.6, 18.8, gentle);
  const ticksP = ramp(t, 17.4, 19.0);
  const circ = 2 * Math.PI * R;
  const float = Math.sin(t * 0.9) * 5;
  const iconD = 92;

  return (
    <AbsoluteFill style={{ opacity: enter }}>
      {/* environment */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse ${vertical ? "90% 55%" : "70% 85%"} at 50% ${(cy / H) * 100}%, ${COLORS.navyLift} 0%, ${COLORS.navy} 48%, ${COLORS.navyDeep} 100%)`,
        }}
      />
      {/* soft drifting bokeh — few, slow, low opacity */}
      {Array.from({ length: 12 }).map((_, i) => {
        const x = random(`bx${i}`) * W;
        const y0 = random(`by${i}`) * H;
        const r = 10 + random(`br${i}`) * 34;
        const y = y0 - (t - 16) * (4 + random(`bs${i}`) * 8);
        const o = 0.05 + random(`bo${i}`) * 0.1;
        return (
          <div key={i} style={{ position: "absolute", left: (x - r) * u, top: (y - r) * u, width: 2 * r * u, height: 2 * r * u,
            borderRadius: "50%", background: `radial-gradient(circle, rgba(232,170,90,${o}) 0%, transparent 70%)` }} />
        );
      })}

      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: `${(cx / W) * 100}% ${(cy / H) * 100}%` }}>
        {/* warm halo behind the berry */}
        <div style={{ position: "absolute", left: (cx - 420) * u, top: (cy - 420) * u, width: 840 * u, height: 840 * u, borderRadius: "50%",
          background: `radial-gradient(circle, rgba(232,139,34,${0.2 + 0.03 * Math.sin(t * 1.1)}) 0%, rgba(215,182,119,0.06) 45%, transparent 70%)`,
          opacity: berryP }} />

        {/* orbit rings */}
        <svg width={W * u} height={H * u} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
          <defs>
            <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f1dfb2" />
              <stop offset="0.5" stopColor={COLORS.gold} />
              <stop offset="1" stopColor="#a8834a" />
            </linearGradient>
          </defs>
          <circle cx={cx} cy={cy} r={R - 34} fill="none" stroke={COLORS.gold} strokeWidth={0.8} opacity={0.18 * ringP} />
          <circle cx={cx} cy={cy} r={R} fill="none" stroke="url(#ringGrad)" strokeWidth={1.8}
            strokeDasharray={circ} strokeDashoffset={circ * (1 - ringP)} transform={`rotate(-90 ${cx} ${cy})`} />
          <g transform={`rotate(${(t - 16) * 1.2} ${cx} ${cy})`} opacity={0.4 * ticksP}>
            {Array.from({ length: 120 }).map((_, i) => {
              const a = (i / 120) * Math.PI * 2;
              const r1 = R + 16;
              const r2 = R + (i % 10 === 0 ? 28 : 22);
              return (
                <line key={i} x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2}
                  stroke={COLORS.gold} strokeWidth={i % 10 === 0 ? 1.2 : 0.7} />
              );
            })}
          </g>
        </svg>

        {/* the berry (illustrative render incl. botanical cross-section) */}
        <Img
          src={staticFile("images/berry-cutout.png")}
          style={{
            position: "absolute",
            height: berryH * u,
            width: berryH * BERRY_ASPECT * u,
            left: (cx - (berryH * BERRY_ASPECT) / 2 + 12) * u,
            top: (cy - berryH / 2 + float) * u,
            opacity: berryP,
            transform: `scale(${lerp(0.92, 1, berryP)}) rotate(${Math.sin(t * 0.5) * 0.6}deg)`,
            filter: `blur(${(1 - berryP) * 10 * u}px) drop-shadow(0 ${18 * u}px ${40 * u}px rgba(0,0,0,0.45))`,
            // the supplied render is cropped at its right edge: a curved light fall-off hides the cut
            WebkitMaskImage: BERRY_MASK,
            maskImage: BERRY_MASK,
          }}
        />

        {/* nutrient nodes */}
        <svg width={W * u} height={H * u} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {NODES.map((n) => {
            const c = cue(n.cueWord);
            const ang = ((vertical ? VERTICAL_ANGLES[n.key] : n.angle) * Math.PI) / 180;
            const nx = cx + Math.cos(ang) * R;
            const ny = cy + Math.sin(ang) * R;
            const dotP = ramp(t, c - 0.4, c, outExpo);
            const lineP = ramp(t, c - 0.3, c + 0.25, gentle);
            const iconP = ramp(t, c - 0.05, c + 0.9, gentle);
            const ping = ramp(t, c - 0.4, c + 0.7, (x) => x);
            const outward = vertical ? (ny < cy ? -1 : 1) : nx < cx ? -1 : 1;
            const len = vertical ? 150 : 130;
            const ix = vertical ? nx : nx + outward * (len + iconD / 2);
            const iy = vertical ? ny + outward * (len + iconD / 2) : ny;
            const ex = vertical ? nx : nx + outward * len * lineP;
            const ey = vertical ? ny + outward * len * lineP : ny;
            return (
              <g key={n.key}>
                {ping > 0 && ping < 1 ? (
                  <circle cx={nx} cy={ny} r={6 + ping * 26} fill="none" stroke={COLORS.gold} strokeWidth={1} opacity={(1 - ping) * 0.6} />
                ) : null}
                <circle cx={nx} cy={ny} r={5.5 * dotP} fill={COLORS.goldLight} />
                <circle cx={nx} cy={ny} r={12 * dotP} fill="none" stroke={COLORS.gold} strokeWidth={0.8} opacity={0.6} />
                <line x1={nx + (vertical ? 0 : outward * 14)} y1={ny + (vertical ? outward * 14 : 0)} x2={ex} y2={ey}
                  stroke={COLORS.gold} strokeWidth={1.1} opacity={lineP > 0.02 ? 0.85 : 0} />
                <g transform={`translate(${ix} ${iy}) scale(${lerp(0.85, 1, iconP)}) translate(${-iconD / 2} ${-iconD / 2})`} opacity={Math.min(1, iconP * 1.6)}>
                  <circle cx={iconD / 2} cy={iconD / 2} r={iconD / 2} fill="rgba(9,23,41,0.7)" stroke={COLORS.gold} strokeWidth={1.3} />
                  <g transform={`scale(${iconD / 100})`}>
                    <Icon kind={n.icon} p={ramp(t, c + 0.1, c + 1.2, gentle)} />
                  </g>
                </g>
              </g>
            );
          })}
        </svg>

        {/* labels (HTML for crisp typography) */}
        {NODES.map((n) => {
          const c = cue(n.cueWord);
          const ang = ((vertical ? VERTICAL_ANGLES[n.key] : n.angle) * Math.PI) / 180;
          const nx = cx + Math.cos(ang) * R;
          const ny = cy + Math.sin(ang) * R;
          const lp = ramp(t, c + 0.1, c + 0.9, gentle);
          const fontSize = vertical ? 38 : 42;
          const style: React.CSSProperties = {
            position: "absolute",
            fontFamily: SERIF,
            fontWeight: 500,
            fontSize: fontSize * u,
            color: COLORS.ivory,
            whiteSpace: "nowrap",
            letterSpacing: "0.02em",
            opacity: lp,
            textShadow: `0 0 ${16 * u}px rgba(0,0,0,0.6)`,
          };
          if (vertical) {
            const up = ny < cy;
            const iy = ny + (up ? -1 : 1) * (150 + iconD / 2);
            const ty = up ? iy - iconD / 2 - 22 - fontSize : iy + iconD / 2 + 18;
            return (
              <div key={n.key} style={{ ...style, left: (nx - 300) * u, width: 600 * u, textAlign: "center",
                top: (ty + (1 - lp) * (up ? 10 : -10)) * u }}>
                {n.label}
              </div>
            );
          }
          const left = nx < cx;
          const ix = nx + (left ? -1 : 1) * (130 + iconD / 2);
          const edge = ix + (left ? -1 : 1) * (iconD / 2 + 26);
          return (
            <div key={n.key} style={{ ...style, top: (ny - fontSize * 0.62) * u,
              ...(left ? { right: (W - edge + (1 - lp) * 14) * u, textAlign: "right" } : { left: (edge + (1 - lp) * 14) * u }) }}>
              {n.label}
            </div>
          );
        })}
      </AbsoluteFill>

      <Disclaimer
        text="Naturally occurring compounds in Sea Buckthorn fruit. Finished product composition is subject to testing."
        opacity={ramp(t, cue("vitamin") - 0.2, cue("vitamin") + 0.8)}
        bottom={vertical ? 330 : 46}
        size={vertical ? 25 : 19}
        maxWidth={vertical ? 860 : 1500}
      />
    </AbsoluteFill>
  );
};
