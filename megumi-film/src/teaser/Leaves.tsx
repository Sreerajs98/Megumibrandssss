import React from "react";
import { AbsoluteFill } from "remotion";
import { inOutSine, lerp, ramp, useLayout } from "../lib/util";
import { leafFragment } from "./leafShader";
import { RawTex, ShaderLayer } from "./ShaderLayer";

const TEX: Record<string, RawTex> = {
  uNoise: { src: "teaser/noise.rgba", size: 512, kind: "rgba8" },
};

/** Shot B, 5.0–8.0 s: emerging from the cloud into a backlit macro of dew-covered leaves. */
export const Leaves: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useLayout();
  if (t < 5.0) return null;
  const lt = t - 5.0;
  const uniforms = {
    uTime: lt,
    uFocus: ramp(t, 5.25, 6.05, inOutSine),
    uZoom: lerp(1.0, 1.1, ramp(t, 5.0, 8.0, (x) => x)),
    uPan: [lerp(0.012, -0.012, ramp(t, 5.0, 8.0, inOutSine)), lerp(-0.01, 0.01, ramp(t, 5.0, 8.0, inOutSine))],
    uExposure: lerp(1.35, 1.05, ramp(t, 5.0, 6.2)),
    uWhite: 1 - ramp(t, 5.2, 5.7, inOutSine),
    uGrain: 0.018,
    uDebug: Number(process.env.REMOTION_TEASER_DEBUG ?? 0),
  };
  return (
    <AbsoluteFill style={{ opacity: ramp(t, 5.0, 5.3) }}>
      <ShaderLayer fragment={leafFragment} textures={TEX} uniforms={uniforms} width={width} height={height} />
    </AbsoluteFill>
  );
};
