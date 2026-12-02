/**
 * Teaser 01, shot A: aerial over a procedural Himalayan range at sunrise.
 * Ray-marched eroded heightfield (tools/teaser_terrain.py), soft sun shadows, height fog with
 * sun in-scattering, a ray-marched sea of clouds in the valleys with terrain shadows cast across
 * it, high cirrus lit from below, and foreground cloud wisps the camera flies through.
 * Units: kilometres. y is up.
 */
export const mountainFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform sampler2D uHeight;   // R32F, km (0..4.2)
uniform sampler2D uNrm;      // RGBA8, A = deposit mask
uniform sampler2D uNoise;    // RGBA8 tiling fbm
uniform float uTime;
uniform vec3 uCamPos;
uniform vec2 uCamAng;        // yaw, pitch (radians)
uniform float uFocal;
uniform float uHScale;
uniform float uWorld;
uniform vec2 uSun;           // azimuth, elevation (radians)
uniform float uExposure;
uniform float uWisps;        // foreground cloud amount 0..1
uniform float uCloudTop;     // km
uniform float uWhite;        // whiteout amount 0..1
uniform float uGrain;
uniform float uDebug;

#define PI 3.14159265

float H(vec2 xz) { return texture2D(uHeight, xz / uWorld).r * uHScale; }
vec4 NZ(vec2 p) { return texture2D(uNoise, p); }

vec3 sunDir() { return normalize(vec3(cos(uSun.y) * sin(uSun.x), sin(uSun.y), cos(uSun.y) * cos(uSun.x))); }

// sunrise colour: transmitted sunlight reddens strongly near the horizon
vec3 sunColor(float elev) {
  float e = clamp(elev / 0.12, 0.0, 1.0);
  vec3 c = mix(vec3(1.0, 0.40, 0.14), vec3(1.0, 0.68, 0.34), e);
  return c * smoothstep(-0.035, 0.02, elev) * 4.2;
}

vec3 sky(vec3 rd, vec3 L) {
  float elev = L.y;
  float mu = dot(rd, L);
  float y = max(rd.y, 0.0);
  vec3 zenith = mix(vec3(0.07, 0.10, 0.22), vec3(0.20, 0.30, 0.50), smoothstep(-0.05, 0.15, elev));
  vec3 horizonAway = mix(vec3(0.50, 0.36, 0.40), vec3(0.86, 0.70, 0.62), smoothstep(-0.03, 0.15, elev));
  vec3 horizonSun = mix(vec3(1.05, 0.48, 0.22), vec3(1.15, 0.78, 0.48), smoothstep(-0.03, 0.15, elev));
  float toward = pow(max(mu * 0.5 + 0.5, 0.0), 3.0);
  vec3 horizon = mix(horizonAway, horizonSun, toward);
  vec3 col = mix(horizon, zenith, pow(y, 0.45));
  // below-horizon (seen only through gaps): continue the horizon tone
  col = mix(col, horizon * 0.8, smoothstep(0.0, -0.08, rd.y));
  // Mie glow and sun disc
  col += vec3(1.0, 0.62, 0.32) * pow(max(mu, 0.0), 12.0) * 0.55 * smoothstep(-0.06, 0.02, elev);
  col += vec3(1.0, 0.75, 0.45) * pow(max(mu, 0.0), 220.0) * 1.6 * smoothstep(-0.06, 0.02, elev);
  float disc = smoothstep(0.99985, 0.99993, mu);
  col += vec3(1.0, 0.85, 0.6) * disc * 14.0 * smoothstep(-0.012, 0.01, elev + rd.y * 0.0);
  // high cirrus streaks on a plane at 9 km, lit warm from below
  if (rd.y > 0.01) {
    vec2 q = rd.xz / rd.y * 9.0;
    float c = NZ(q * vec2(0.010, 0.035) + vec2(uTime * 0.0015, 0.0)).r;
    c = c * 0.7 + NZ(q * vec2(0.03, 0.09) + 0.3).g * 0.3;
    c = smoothstep(0.52, 0.85, c) * smoothstep(0.01, 0.12, rd.y) * (1.0 - smoothstep(0.35, 0.8, rd.y));
    vec3 cc = mix(vec3(0.78, 0.52, 0.50), vec3(1.35, 0.78, 0.45), 0.25 + 0.75 * toward);
    cc *= 0.6 + 0.6 * smoothstep(-0.04, 0.08, elev);
    col = mix(col, cc, c * 0.65);
  }
  return col;
}

float terrainShadow(vec3 p, vec3 L) {
  float res = 1.0;
  float t = 0.03;
  for (int i = 0; i < 36; i++) {
    vec3 q = p + L * t;
    float h = q.y - H(q.xz);
    res = min(res, 10.0 * h / t);
    if (res < 0.0 || q.y > 7.0 * uHScale / 1.4) break;
    t += clamp(h * 0.6, 0.04, 0.6);
  }
  return clamp(res, 0.0, 1.0);
}

vec3 terrainNormal(vec2 xz, float t) {
  float e = max(uWorld / 2048.0 * 1.6, t * 0.0016);
  float hx = H(xz + vec2(e, 0.0)) - H(xz - vec2(e, 0.0));
  float hz = H(xz + vec2(0.0, e)) - H(xz - vec2(0.0, e));
  return normalize(vec3(-hx, 2.0 * e, -hz));
}

// height of the cloud-sea surface above point xz
float cloudSurf(vec2 xz) {
  vec2 w = vec2(uTime * 0.012, uTime * 0.004);
  float c = NZ(xz * 0.022 + w).r * 0.55 + NZ(xz * 0.075 + w * 1.7).g * 0.3 + NZ(xz * 0.26 + w * 2.5).b * 0.15;
  return uCloudTop + (c - 0.5) * 1.1;
}

float fogAmount(vec3 ro, vec3 rd, float t) {
  // height fog, exponential falloff with altitude (analytic integral)
  float a = 0.05, b = 0.42;
  float k = rd.y * b * t;
  float g = abs(k) > 1e-3 ? (1.0 - exp(-k)) / k : 1.0 - 0.5 * k;
  float fog = a * exp(-ro.y * b) * t * g;
  return 1.0 - exp(-max(fog, 0.0));
}

vec3 fogColor(vec3 rd, vec3 L) {
  float mu = max(dot(rd, L), 0.0);
  vec3 away = mix(vec3(0.34, 0.30, 0.40), vec3(0.70, 0.64, 0.66), smoothstep(-0.03, 0.15, L.y));
  vec3 toward = mix(vec3(0.95, 0.5, 0.28), vec3(1.1, 0.8, 0.55), smoothstep(-0.03, 0.15, L.y));
  return mix(away, toward, pow(mu, 3.0));
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 frag = vUv * uRes;
  vec2 sp = (vUv * 2.0 - 1.0) * vec2(uRes.x / uRes.y, 1.0);
  float cy = cos(uCamAng.x), sy = sin(uCamAng.x), cp = cos(uCamAng.y), spt = sin(uCamAng.y);
  vec3 fw = vec3(sy * cp, spt, cy * cp);
  vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), fw));
  vec3 up = cross(fw, rt);
  vec3 ro = uCamPos;
  vec3 rd = normalize(fw * uFocal + rt * sp.x + up * sp.y);
  vec3 L = sunDir();
  vec3 sunC = sunColor(L.y);

  // ---------------- terrain
  float tmax = 60.0;
  float t = 0.02;
  float hit = 0.0;
  float tPrev = t;
  for (int i = 0; i < 220; i++) {
    vec3 p = ro + rd * t;
    float h = p.y - H(p.xz);
    if (h < 0.0015 * t) { hit = 1.0; break; }
    if (t > tmax || p.y > 8.5) break;
    tPrev = t;
    t += max(h * 0.42, 0.0012 * t + 0.002);
  }
  if (hit > 0.5) {
    float a = tPrev, b = t;
    for (int i = 0; i < 6; i++) {
      float m = 0.5 * (a + b);
      vec3 p = ro + rd * m;
      if (p.y - H(p.xz) < 0.0) b = m; else a = m;
    }
    t = b;
  }

  vec3 col;
  if (hit > 0.5) {
    vec3 p = ro + rd * t;
    vec3 n = terrainNormal(p.xz, t);
    float alt = p.y / uHScale;                 // 0..4.2 normalised altitude
    float dep = texture2D(uNrm, p.xz / uWorld).a;
    float nz = NZ(p.xz * 0.9).g;
    float nz2 = NZ(p.xz * 3.7).b;
    // snow holds on gentler slopes, more of it higher up; wind-scoured steep faces show rock
    // curvature: wind-scoured convex ribs show rock, concave couloirs hold snow
    float ce = max(uWorld / 2048.0 * 3.0, t * 0.003);
    float hc = H(p.xz);
    float lap = (H(p.xz + vec2(ce, 0.0)) + H(p.xz - vec2(ce, 0.0)) + H(p.xz + vec2(0.0, ce)) + H(p.xz - vec2(0.0, ce)) - 4.0 * hc) / ce;
    float convex = clamp(-lap * 2.2, -1.0, 1.0);
    // fine rock detail: procedural bump at two scales (fades with distance to avoid shimmer)
    float dfade = 1.0 - smoothstep(4.0, 14.0, t);
    vec2 q1 = p.xz * 1.1, q2 = p.xz * 3.6;
    float e1 = 1.0 / 512.0;
    vec2 g1 = vec2(NZ(q1 + vec2(e1, 0.0)).b - NZ(q1 - vec2(e1, 0.0)).b, NZ(q1 + vec2(0.0, e1)).b - NZ(q1 - vec2(0.0, e1)).b);
    vec2 g2 = vec2(NZ(q2 + vec2(e1, 0.0)).a - NZ(q2 - vec2(e1, 0.0)).a, NZ(q2 + vec2(0.0, e1)).a - NZ(q2 - vec2(0.0, e1)).a);
    vec3 nd = normalize(n + vec3(-(g1.x * 34.0 + g2.x * 20.0), 0.0, -(g1.y * 34.0 + g2.y * 20.0)) * dfade);
    // ragged, multi-scale snow boundary instead of clean streaks
    float r1 = NZ(p.xz * 1.7).a, r2 = NZ(p.xz * 4.8).b, r3 = NZ(vec2(p.x * 0.6, p.y * 3.0) + p.z * 0.3).r;
    float sn = mix(n.y, nd.y, 0.6) - convex * 0.15;
    float snowLine = 0.40 - smoothstep(1.4, 3.4, alt) * 0.10 + (nz - 0.5) * 0.08 + (nz2 - 0.5) * 0.05
                   + ((r1 - 0.5) * 0.22 + (r2 - 0.5) * 0.16 + (r3 - 0.5) * 0.10) * (0.4 + 0.6 * dfade);
    float snow = smoothstep(snowLine - 0.035, snowLine + 0.035, sn) * smoothstep(1.7, 2.5, alt + nz * 0.35);
    snow *= 1.0 - dep * 0.5;
    // rock with horizontal strata and dark lichen-free granite tones
    float strata = NZ(vec2(p.y * 2.5, p.x * 0.12 + p.z * 0.12)).r;
    vec3 rock = mix(vec3(0.075, 0.066, 0.062), vec3(0.19, 0.165, 0.14), clamp(nz2 * 0.6 + strata * 0.6 - 0.1, 0.0, 1.0));
    rock *= 0.8 + 0.4 * r2;
    rock = mix(rock, vec3(0.11, 0.10, 0.10), dep);
    // snow: wind-packed variation, slightly bluer in thin cover
    vec3 snowC = mix(vec3(0.70, 0.73, 0.79), vec3(0.86, 0.87, 0.89), r1);
    vec3 alb = mix(rock, snowC, snow);
    n = normalize(mix(n, nd, mix(0.85, 0.45, snow)));
    float sh = terrainShadow(p + n * 0.004, L);
    float dif = max(dot(n, L), 0.0);
    vec3 skyAmb = mix(vec3(0.12, 0.16, 0.30), vec3(0.21, 0.25, 0.38), smoothstep(-0.03, 0.15, L.y));
    float ao = clamp(0.35 + 0.65 * smoothstep(0.0, 1.6, alt), 0.0, 1.0);
    vec3 lin = sunC * dif * sh + skyAmb * (0.45 + 0.55 * n.y) * ao * 0.9;
    // snow sheen toward the sun
    vec3 hv = normalize(L - rd);
    float spec = pow(max(dot(n, hv), 0.0), 40.0) * snow * sh * 0.25;
    col = alb * lin + sunC * spec;
    float f = fogAmount(ro, rd, t);
    col = mix(col, fogColor(rd, L) * (0.55 + 0.6 * smoothstep(-0.05, 0.1, L.y)), f);
  } else {
    col = sky(rd, L);
  }

  // ---------------- sea of clouds (slab below uCloudTop + 0.6)
  float slabTop = uCloudTop + 0.6, slabBot = uCloudTop - 1.0;
  float tA = 0.0, tB = hit > 0.5 ? t : 260.0;
  float tOpaque = tB;
  if (abs(rd.y) > 1e-4) {
    float t1 = (slabTop - ro.y) / rd.y, t2 = (slabBot - ro.y) / rd.y;
    float tn = min(t1, t2), tf = max(t1, t2);
    tA = max(tn, 0.0);
    tB = min(tf, tB);
  } else if (ro.y > slabTop || ro.y < slabBot) { tB = -1.0; }
  if (tB > tA && uDebug < 0.5) {
    float T = 1.0;
    vec3 acc = vec3(0.0);
    float span = tB - tA;
    float stepL = min(span, 30.0) / 64.0;
    float tFirst = -1.0;
    float jit = hash12(frag + fract(uTime) * 61.0);
    float shadowAtEntry = -1.0;
    vec3 skyAmb = mix(vec3(0.30, 0.30, 0.45), vec3(0.62, 0.66, 0.80), smoothstep(-0.03, 0.15, L.y));
    float mu = dot(rd, L);
    float phase = 0.55 + 1.6 * pow(max(mu, 0.0), 6.0) + 0.25 * pow(max(-mu, 0.0), 2.0);
    for (int i = 0; i < 64; i++) {
      float tt = tA + (float(i) + jit) * stepL;
      vec3 p = ro + rd * tt;
      float top = cloudSurf(p.xz);
      float d = smoothstep(0.0, 0.22, top - p.y) * smoothstep(slabBot, slabBot + 0.4, p.y);
      if (d > 0.002) {
        if (tFirst < 0.0) tFirst = tt;
        if (shadowAtEntry < 0.0) shadowAtEntry = mix(0.25, 1.0, terrainShadow(p, L));
        // self shadowing of billows toward the (low) sun
        vec3 q1 = p + L * 0.12, q2 = p + L * 0.45;
        float o1 = max(cloudSurf(q1.xz) - q1.y, 0.0), o2 = max(cloudSurf(q2.xz) - q2.y, 0.0);
        float depthIn = top - p.y;
        float lightT = exp(-(o1 * 9.0 + o2 * 3.0 + depthIn * 2.0));
        float powder = 1.0 - exp(-d * 6.0);
        vec3 lum = sunC * lightT * phase * powder * shadowAtEntry * 0.9
                 + skyAmb * (0.55 + 0.45 * smoothstep(0.0, 0.25, 0.25 - depthIn)) * 0.75;
        float sigma = d * 9.0 * stepL;
        float a = 1.0 - exp(-sigma);
        acc += T * a * lum;
        T *= 1.0 - a;
        if (T < 0.02) break;
      }
    }
    float tf2 = tFirst < 0.0 ? tA : tFirst;
    float f = 1.0 - exp(-tf2 * 0.028);
    acc = mix(acc, fogColor(rd, L) * (1.0 - T) * (0.62 + 0.6 * smoothstep(-0.05, 0.1, L.y)), f);
    col = col * T + acc;
  }

  // ---------------- foreground wisps (vertical sheets the camera flies through)
  if (uWisps > 0.001 && uDebug < 1.5) {
    float spacing = 0.22;
    float base = floor(ro.z / spacing);
    vec3 skyAmb = mix(vec3(0.34, 0.34, 0.48), vec3(0.66, 0.68, 0.80), smoothstep(-0.03, 0.15, L.y));
    float mu = dot(rd, L);
    vec3 wl = skyAmb * 0.8 + sunC * (0.18 + 0.9 * pow(max(mu * 0.5 + 0.5, 0.0), 6.0));
    // far to near so nearer sheets composite on top
    for (int k = 9; k >= 1; k--) {
      float zk = (base + float(k)) * spacing;
      float tk = (zk - ro.z) / max(rd.z, 1e-3);
      if (tk <= 0.0 || tk > tOpaque) continue;
      vec3 p = ro + rd * tk;
      float hk = hash12(vec2(base + float(k), 7.0));
      vec2 q = vec2(p.x, p.y * 1.7) * 0.9 + vec2(hk * 13.0, hk * 7.0) + vec2(uTime * 0.03, 0.0);
      float n1 = NZ(q * 0.35).a, n2 = NZ(q * 1.1 + 0.5).g, n3 = NZ(q * 3.1).b;
      float dn = n1 * 0.6 + n2 * 0.3 + n3 * 0.1;
      float band = exp(-pow((p.y - (ro.y - 0.05 + (hk - 0.5) * 0.25)) / 0.22, 2.0));
      float dens = smoothstep(0.56 - 0.2 * uWisps, 0.86, dn) * band;
      float fade = smoothstep(0.015, 0.35, tk) * (1.0 - smoothstep(spacing * 6.0, spacing * 8.5, tk));
      float a = clamp(dens * fade * uWisps * 0.75, 0.0, 1.0);
      vec3 c = wl * (0.75 + 0.5 * n2);
      col = mix(col, c, a);
    }
  }

  // ---------------- whiteout (diving into the cloud sea)
  vec3 whiteC = mix(vec3(0.85, 0.83, 0.82), vec3(1.05, 0.92, 0.74), 0.5 + 0.5 * dot(rd, L));
  col = mix(col, whiteC * 1.15, uWhite);

  // ---------------- grade: filmic tone map, champagne-gold highlights, cool shadows
  // warm light leak from the low sun just outside frame left
  col += sunC * 0.05 * smoothstep(0.25, -0.6, sp.x) * smoothstep(-0.5, 0.7, sp.y) * (1.0 - uWhite);
  col *= uExposure;
  col = col / (1.0 + col * 0.35);
  col = pow(col, vec3(0.92));
  vec3 lum = vec3(dot(col, vec3(0.2126, 0.7152, 0.0722)));
  col = mix(lum, col, 1.06);
  col = col * vec3(1.06, 1.0, 0.92) + vec3(0.004, 0.008, 0.016) * (1.0 - lum);
  float vig = smoothstep(1.35, 0.35, length((vUv - 0.5) * vec2(1.0, 1.15)));
  col *= mix(0.72, 1.0, vig);
  col = clamp(col, 0.0, 1.0);
  col = pow(col, vec3(1.0 / 2.2));
  col += (hash12(frag + uTime * 37.0) - 0.5) * uGrain;
  gl_FragColor = vec4(col, 1.0);
}
`;
