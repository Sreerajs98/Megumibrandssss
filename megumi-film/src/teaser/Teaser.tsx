import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { ramp, useTime } from "../lib/util";
import { Leaves } from "./Leaves";
import { Mountains } from "./Mountains";

/** Deep forest green the teaser resolves to (hand-off colour for the next scene). */
export const FOREST_GREEN = "#0B2A1D";

/**
 * MEGUMI — Teaser 01 (8 s, vertical 9:16).
 * 0.0–5.4 s  sunrise glide over the Himalayas, through cloud wisps, dive into the cloud sea
 * 5.0–8.0 s  macro of dew-covered leaves, then a smooth fade into deep forest green.
 * No packaging, berries, logo, subtitles or claims (per brief).
 */
export const Teaser: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const t = useTime();
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <Mountains t={t} />
      <Leaves t={t} />
      <AbsoluteFill style={{ background: FOREST_GREEN, opacity: ramp(t, 6.95, 7.9, (x) => x * x * (3 - 2 * x)) }} />
      {withAudio ? <Audio src={staticFile("teaser/audio/teaser-mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
