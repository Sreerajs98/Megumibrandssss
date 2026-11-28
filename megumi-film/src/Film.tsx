import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Grain } from "./components/Overlays";
import { loadFonts } from "./lib/fonts";
import { ramp, useTime } from "./lib/util";
import { S6Ending } from "./scenes/Ending";
import { S1Origin, S2Berry, S4Refine } from "./scenes/PhotoScenes";
import { S5Reveal } from "./scenes/Reveal";
import { S3Science } from "./scenes/Science";

loadFonts();

/**
 * MEGUMI — "Nature, Refined." Pre-launch campaign film 01 (60 s).
 * All scenes are driven by global time (seconds) so that picture, narration, score and
 * subtitles share one timeline (src/data/timeline.json).
 */
export const Film: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const t = useTime();
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <S1Origin t={t} />
      <S2Berry t={t} />
      <S3Science t={t} />
      <S4Refine t={t} />
      <S5Reveal t={t} />
      <S6Ending t={t} />
      <Grain opacity={0.06} />
      {/* refined cinematic fade-out */}
      <AbsoluteFill style={{ background: "#000", opacity: ramp(t, 59.0, 60.0) }} />
      {withAudio ? <Audio src={staticFile("audio/master-mix.wav")} /> : null}
    </AbsoluteFill>
  );
};
