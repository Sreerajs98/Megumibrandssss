import { ThreeCanvas } from "@remotion/three";
import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";

/**
 * Full-frame WebGL fragment-shader layer used by teaser 01. Textures are raw binaries generated
 * by tools/teaser_terrain.py (no photographs). The canvas only mounts once every texture is
 * decoded, so no frame is ever rendered without its data.
 */

export type RawTex = {
  src: string;
  size: number;
  /** "f32" = single-channel float32, "rgba8" = 4 x uint8 */
  kind: "f32" | "rgba8";
  wrap?: "repeat" | "clamp";
};

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const useRawTextures = (defs: Record<string, RawTex>) => {
  const [tex, setTex] = useState<Record<string, THREE.DataTexture> | null>(null);
  const key = JSON.stringify(defs);
  const [handle] = useState(() => delayRender(`Loading raw textures ${Object.keys(defs).join(",")}`));
  useEffect(() => {
    let alive = true;
    Promise.all(
      Object.entries(defs).map(async ([name, d]) => {
        const buf = await (await fetch(staticFile(d.src))).arrayBuffer();
        let t: THREE.DataTexture;
        if (d.kind === "f32") {
          t = new THREE.DataTexture(new Float32Array(buf), d.size, d.size, THREE.RedFormat, THREE.FloatType);
        } else {
          t = new THREE.DataTexture(new Uint8Array(buf), d.size, d.size, THREE.RGBAFormat, THREE.UnsignedByteType);
        }
        const w = d.wrap === "clamp" ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        t.wrapS = w;
        t.wrapT = w;
        t.magFilter = THREE.LinearFilter;
        t.minFilter = d.kind === "f32" ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
        t.generateMipmaps = d.kind !== "f32";
        t.colorSpace = THREE.NoColorSpace;
        t.flipY = false;
        t.needsUpdate = true;
        return [name, t] as const;
      }),
    )
      .then((list) => {
        if (alive) setTex(Object.fromEntries(list));
        continueRender(handle);
      })
      .catch((e) => {
        console.error("raw texture load failed", e);
        continueRender(handle);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, handle]);
  return tex;
};

type UniformValue = number | number[];

const Quad: React.FC<{
  fragment: string;
  textures: Record<string, THREE.DataTexture>;
  uniforms: Record<string, UniformValue>;
  width: number;
  height: number;
}> = ({ fragment, textures, uniforms, width, height }) => {
  const material = useMemo(() => {
    const u: Record<string, THREE.IUniform> = { uRes: { value: new THREE.Vector2(width, height) } };
    for (const [k, t] of Object.entries(textures)) u[k] = { value: t };
    for (const [k, v] of Object.entries(uniforms)) u[k] = { value: toThree(v) };
    return new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: u, depthTest: false, depthWrite: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fragment, textures]);
  material.uniforms.uRes.value.set(width, height);
  for (const [k, v] of Object.entries(uniforms)) {
    if (!material.uniforms[k]) material.uniforms[k] = { value: toThree(v) };
    else material.uniforms[k].value = toThree(v);
  }
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
};

const toThree = (v: UniformValue) => {
  if (typeof v === "number") return v;
  if (v.length === 2) return new THREE.Vector2(v[0], v[1]);
  if (v.length === 3) return new THREE.Vector3(v[0], v[1], v[2]);
  return new THREE.Vector4(v[0], v[1], v[2], v[3]);
};

export const ShaderLayer: React.FC<{
  fragment: string;
  textures: Record<string, RawTex>;
  uniforms: Record<string, UniformValue>;
  width: number;
  height: number;
  style?: React.CSSProperties;
}> = ({ fragment, textures, uniforms, width, height, style }) => {
  const tex = useRawTextures(textures);
  return (
    <div style={{ position: "absolute", inset: 0, ...style }}>
      {tex ? (
        <ThreeCanvas width={width} height={height} gl={{ antialias: false, preserveDrawingBuffer: true }}
          camera={{ position: [0, 0, 1] }}>
          <Quad fragment={fragment} textures={tex} uniforms={uniforms} width={width} height={height} />
        </ThreeCanvas>
      ) : null}
    </div>
  );
};
