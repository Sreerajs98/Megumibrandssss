import { ThreeCanvas } from "@remotion/three";
import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";

/**
 * 2.5D "living photograph": a still image plus its monocular depth map rendered through a
 * fragment shader. The virtual camera can dolly (depth-dependent zoom = forward motion) and
 * truck (depth-dependent shift = parallax). The shader also adds drifting atmospheric mist,
 * a sun glow, a soft light sweep and the colour grade. The photograph's content is never
 * repainted - pixels are only re-sampled.
 */

export type DepthCamera = {
  /** 1 = cover-fit; larger = closer. */
  zoom: number;
  /** Window centre in image coordinates (0..1, y down). */
  cx: number;
  cy: number;
  /** Depth-dependent zoom (forward camera motion). */
  dolly: number;
  /** Depth-dependent lateral shift (parallax), in image units. */
  shiftX: number;
  shiftY: number;
  /** Depth (0 far .. 1 near) that stays locked while the camera moves. */
  focus: number;
};

export type DepthLook = {
  exposure: number;
  contrast: number;
  saturation: number;
  warmth: number;
  lift: [number, number, number];
  gain: [number, number, number];
  fog: number;
  fogColor: [number, number, number];
  fogScale: number;
  fogDrift: [number, number];
  /** Sun position in screen coordinates (0..1, y down). */
  sun: [number, number];
  sunStrength: number;
  sunColor: [number, number, number];
  sunSize: number;
  vignette: number;
  /** Light sweep confined to an image-space rectangle [x0, y0, x1, y1]. */
  sweepRect: [number, number, number, number];
  sweepPos: number;
  sweepStrength: number;
  /** Warm glow pool: [x, y, radius] in image coordinates. */
  glow: [number, number, number];
  glowStrength: number;
};

export const DEFAULT_LOOK: DepthLook = {
  exposure: 1,
  contrast: 0.12,
  saturation: 1,
  warmth: 0,
  lift: [0, 0, 0],
  gain: [1, 1, 1],
  fog: 0,
  fogColor: [0.95, 0.85, 0.72],
  fogScale: 3,
  fogDrift: [0.02, 0.004],
  sun: [0.1, 0.1],
  sunStrength: 0,
  sunColor: [1, 0.85, 0.6],
  sunSize: 0.25,
  vignette: 0.35,
  sweepRect: [0, 0, 1, 1],
  sweepPos: -1,
  sweepStrength: 0,
  glow: [0.5, 0.5, 0.1],
  glowStrength: 0,
};

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uImage;
uniform sampler2D uDepth;
uniform vec2 uView;
uniform float uImgAspect;
uniform float uZoom;
uniform vec2 uCenter;
uniform float uDolly;
uniform vec2 uShift;
uniform float uFocus;
uniform float uTime;
uniform float uExposure;
uniform float uContrast;
uniform float uSaturation;
uniform float uWarmth;
uniform vec3 uLift;
uniform vec3 uGain;
uniform float uFog;
uniform vec3 uFogColor;
uniform float uFogScale;
uniform vec2 uFogDrift;
uniform vec2 uSun;
uniform float uSunStrength;
uniform vec3 uSunColor;
uniform float uSunSize;
uniform float uVignette;
uniform vec4 uSweepRect;
uniform float uSweepPos;
uniform float uSweepStrength;
uniform vec3 uGlow;
uniform float uGlowStrength;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}
vec2 toTex(vec2 img) { return vec2(img.x, 1.0 - img.y); }

void main() {
  float viewAspect = uView.x / uView.y;
  float hvis = min(1.0, uImgAspect / viewAspect) / uZoom;
  float wvis = hvis * viewAspect / uImgAspect;
  vec2 s = vec2(vUv.x, 1.0 - vUv.y);
  vec2 img0 = uCenter + (s - 0.5) * vec2(wvis, hvis);

  vec2 img = img0;
  for (int i = 0; i < 3; i++) {
    float d = texture2D(uDepth, toTex(clamp(img, 0.0, 1.0))).r;
    float k = d - uFocus;
    img = uCenter + (img0 - uCenter) / (1.0 + uDolly * k) - uShift * k;
  }
  img = clamp(img, vec2(0.0005), vec2(0.9995));
  vec3 col = texture2D(uImage, toTex(img)).rgb;
  float depth = texture2D(uDepth, toTex(img)).r;

  if (uFog > 0.0) {
    vec2 fp = vec2(img.x * uImgAspect, img.y) * uFogScale;
    float n1 = fbm(fp + uFogDrift * uTime);
    float n2 = fbm(fp * 2.3 - uFogDrift * uTime * 1.7 + 3.1);
    float mist = smoothstep(0.38, 0.86, n1 * 0.68 + n2 * 0.42);
    float farness = pow(1.0 - depth, 1.3);
    col = mix(col, uFogColor, clamp(uFog * mist * (0.3 + 0.7 * farness), 0.0, 1.0));
  }

  if (uSweepStrength > 0.0) {
    vec2 q = (img - uSweepRect.xy) / (uSweepRect.zw - uSweepRect.xy);
    float inside = smoothstep(0.0, 0.08, q.x) * smoothstep(1.0, 0.92, q.x) *
                   smoothstep(0.0, 0.05, q.y) * smoothstep(1.0, 0.95, q.y);
    float band = exp(-pow((q.x + q.y * 0.35 - uSweepPos) / 0.09, 2.0));
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col += vec3(1.0, 0.93, 0.80) * band * inside * uSweepStrength * (0.25 + 0.75 * lum);
  }

  if (uGlowStrength > 0.0) {
    vec2 dg = (img - uGlow.xy) * vec2(uImgAspect, 1.0);
    col += vec3(1.0, 0.58, 0.18) * uGlowStrength * exp(-dot(dg, dg) / (uGlow.z * uGlow.z));
  }

  if (uSunStrength > 0.0) {
    vec2 ds = (s - uSun) * vec2(viewAspect, 1.0);
    float sd = length(ds);
    col += uSunColor * uSunStrength *
           (exp(-sd * sd / (uSunSize * uSunSize)) * 0.75 + exp(-sd / (uSunSize * 2.6)) * 0.22);
  }

  col *= uExposure;
  col = uLift + col * (uGain - uLift);
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(l), col, uSaturation);
  col += vec3(0.022, 0.006, -0.022) * uWarmth;
  col = clamp(col, 0.0, 1.0);
  col = mix(col, col * col * (3.0 - 2.0 * col), uContrast);
  vec2 v = (s - 0.5) * vec2(min(viewAspect, 1.8) / 1.6, 1.0);
  col *= 1.0 - uVignette * smoothstep(0.32, 0.95, length(v) * 1.25);
  gl_FragColor = vec4(col, 1.0);
}
`;

const useTexture = (src: string) => {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const [handle] = useState(() => delayRender(`Loading texture ${src}`));
  useEffect(() => {
    new THREE.TextureLoader().load(
      staticFile(src),
      (t) => {
        t.colorSpace = THREE.NoColorSpace;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.generateMipmaps = true;
        t.anisotropy = 4;
        t.needsUpdate = true;
        setTex(t);
        continueRender(handle);
      },
      undefined,
      (err) => {
        console.error("Texture failed", src, err);
        continueRender(handle);
      },
    );
  }, [src, handle]);
  return tex;
};

const Plane: React.FC<{
  image: THREE.Texture;
  depth: THREE.Texture;
  imgAspect: number;
  width: number;
  height: number;
  time: number;
  cam: DepthCamera;
  look: DepthLook;
}> = ({ image, depth, imgAspect, width, height, time, cam, look }) => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uImage: { value: null },
          uDepth: { value: null },
          uView: { value: new THREE.Vector2() },
          uImgAspect: { value: 1 },
          uZoom: { value: 1 },
          uCenter: { value: new THREE.Vector2(0.5, 0.5) },
          uDolly: { value: 0 },
          uShift: { value: new THREE.Vector2() },
          uFocus: { value: 0.5 },
          uTime: { value: 0 },
          uExposure: { value: 1 },
          uContrast: { value: 0 },
          uSaturation: { value: 1 },
          uWarmth: { value: 0 },
          uLift: { value: new THREE.Vector3() },
          uGain: { value: new THREE.Vector3(1, 1, 1) },
          uFog: { value: 0 },
          uFogColor: { value: new THREE.Vector3() },
          uFogScale: { value: 3 },
          uFogDrift: { value: new THREE.Vector2() },
          uSun: { value: new THREE.Vector2() },
          uSunStrength: { value: 0 },
          uSunColor: { value: new THREE.Vector3() },
          uSunSize: { value: 0.2 },
          uVignette: { value: 0 },
          uSweepRect: { value: new THREE.Vector4(0, 0, 1, 1) },
          uSweepPos: { value: -1 },
          uSweepStrength: { value: 0 },
          uGlow: { value: new THREE.Vector3() },
          uGlowStrength: { value: 0 },
        },
      }),
    [],
  );
  const U = material.uniforms;
  U.uImage.value = image;
  U.uDepth.value = depth;
  U.uView.value.set(width, height);
  U.uImgAspect.value = imgAspect;
  U.uZoom.value = cam.zoom;
  U.uCenter.value.set(cam.cx, cam.cy);
  U.uDolly.value = cam.dolly;
  U.uShift.value.set(cam.shiftX, cam.shiftY);
  U.uFocus.value = cam.focus;
  U.uTime.value = time;
  U.uExposure.value = look.exposure;
  U.uContrast.value = look.contrast;
  U.uSaturation.value = look.saturation;
  U.uWarmth.value = look.warmth;
  U.uLift.value.set(...look.lift);
  U.uGain.value.set(...look.gain);
  U.uFog.value = look.fog;
  U.uFogColor.value.set(...look.fogColor);
  U.uFogScale.value = look.fogScale;
  U.uFogDrift.value.set(...look.fogDrift);
  U.uSun.value.set(...look.sun);
  U.uSunStrength.value = look.sunStrength;
  U.uSunColor.value.set(...look.sunColor);
  U.uSunSize.value = look.sunSize;
  U.uVignette.value = look.vignette;
  U.uSweepRect.value.set(...look.sweepRect);
  U.uSweepPos.value = look.sweepPos;
  U.uSweepStrength.value = look.sweepStrength;
  U.uGlow.value.set(...look.glow);
  U.uGlowStrength.value = look.glowStrength;

  return (
    <mesh frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
};

export const DepthPhoto: React.FC<{
  src: string;
  depthSrc: string;
  imgAspect: number;
  width: number;
  height: number;
  time: number;
  cam: DepthCamera;
  look?: Partial<DepthLook>;
  style?: React.CSSProperties;
}> = ({ src, depthSrc, imgAspect, width, height, time, cam, look, style }) => {
  const image = useTexture(src);
  const depth = useTexture(depthSrc);
  const fullLook = { ...DEFAULT_LOOK, ...look };
  // The canvas is only mounted once both textures are decoded: during rendering R3F draws
  // on frame changes only, so a texture arriving later would never be drawn.
  return (
    <div style={{ position: "absolute", inset: 0, ...style }}>
      {image && depth ? (
        <ThreeCanvas width={width} height={height} gl={{ antialias: false, preserveDrawingBuffer: true }}>
          <Plane
            image={image}
            depth={depth}
            imgAspect={imgAspect}
            width={width}
            height={height}
            time={time}
            cam={cam}
            look={fullLook}
          />
        </ThreeCanvas>
      ) : null}
    </div>
  );
};
