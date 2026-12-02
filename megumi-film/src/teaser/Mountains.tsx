import React from "react";
import { AbsoluteFill } from "remotion";
import { inOutSine, lerp, ramp, useLayout } from "../lib/util";
import { mountainFragment } from "./mountainShader";
import { RawTex, ShaderLayer } from "./ShaderLayer";

const TEX: Record<string, RawTex> = {
  uHeight: { src: "teaser/height.f32", size: 2048, kind: "f32" },
  uNrm: { src: "teaser/normal.rgba", size: 2048, kind: "rgba8" },
  uNoise: { src: "teaser/noise.rgba", size: 512, kind: "rgba8" },
};

/** Shot A, 0.0–5.4 s: sunrise drone glide over the Himalayan range, ending in a dive into the cloud sea. */
export const Mountains: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useLayout();
  if (t > 5.6) return null;
  const p = ramp(t, 0, 5.6, (x) => x);
  const dive = ramp(t, 3.5, 5.4, inOutSine);
  const cam = [
    lerp(12.0, 12.25, p),
    lerp(5.35, 5.05, ramp(t, 0, 3.5, inOutSine)) - dive * 2.7,
    1.9 + 0.95 * t,
  ];
  const yaw = lerp(-0.05, 0.03, ramp(t, 0, 5.6, inOutSine));
  const pitch = lerp(-0.075, -0.095, ramp(t, 0, 3.5, inOutSine)) - dive * 0.2;
  const uniforms = {
    uTime: t,
    uCamPos: cam,
    uCamAng: [yaw, pitch],
    uFocal: 2.15,
    uHScale: 1.5,
    uWorld: 24.0,
    uSun: [-1.85, lerp(-0.015, 0.15, ramp(t, 0.0, 5.4, (x) => x))],
    uExposure: lerp(0.0, 1.0, ramp(t, 0.0, 1.6, (x) => x * x * (3 - 2 * x))) * lerp(0.82, 1.12, ramp(t, 0.5, 4.5)),
    uWisps: lerp(1.0, 0.0, ramp(t, 0.2, 2.2, inOutSine)) + 0.9 * ramp(t, 3.8, 4.8),
    uCloudTop: 2.6,
    uWhite: ramp(t, 4.6, 5.2, inOutSine),
    uGrain: 0.018,
    uDebug: Number(process.env.REMOTION_TEASER_DEBUG ?? 0),
  };
  return (
    <AbsoluteFill>
      <ShaderLayer fragment={mountainFragment} textures={TEX} uniforms={uniforms} width={width} height={height} />
    </AbsoluteFill>
  );
};
