/**
 * Teaser 01, shot B: macro of slender green leaves with morning dew, backlit by low golden sun.
 * Procedural (no photographs): leaf blades with midrib, lateral veins, cupped surface, translucency
 * and waxy sheen; refracting dew drops (inverted magnified image, specular glint, caustic, dark rim,
 * contact shadow); emerald/gold bokeh background with soft light shafts; per-layer depth of field.
 * Screen space: y up, height = 1.
 */
export const leafFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform sampler2D uNoise;
uniform float uTime;      // local time (s)
uniform float uFocus;     // 0 = everything soft .. 1 = main leaf sharp
uniform float uZoom;
uniform vec2 uPan;
uniform float uExposure;
uniform float uWhite;
uniform float uGrain;
uniform float uDebug;

#define PI 3.14159265

float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec4 hash42(vec2 p) {
  vec4 p4 = fract(vec4(p.xyxy) * vec4(0.1031, 0.1030, 0.0973, 0.1099));
  p4 += dot(p4, p4.wzxy + 33.33);
  return fract((p4.xxyz + p4.yzzw) * p4.zywx);
}
vec4 NZ(vec2 p) { return texture2D(uNoise, p); }

const vec2 SUN = vec2(-0.20, 0.40);

// ------------------------------------------------------------------ background
vec3 background(vec2 p) {
  float ds = length(p - SUN);
  vec3 col = mix(vec3(0.003, 0.022, 0.014), vec3(0.008, 0.058, 0.036), smoothstep(-0.6, 0.5, p.y));
  col += vec3(0.42, 0.24, 0.05) * exp(-ds * 4.5) * 0.6;
  col += vec3(1.3, 0.92, 0.50) * exp(-ds * 18.0) * 1.0;
  // soft light shafts radiating from the sun
  float ang = atan(p.y - SUN.y, p.x - SUN.x);
  float rays = NZ(vec2(ang * 0.35, 0.11 + uTime * 0.004)).r * 0.7 + NZ(vec2(ang * 0.8, 0.37)).g * 0.3;
  col += vec3(0.50, 0.40, 0.16) * smoothstep(0.35, 0.95, rays) * exp(-ds * 3.0) * 0.07;
  // bokeh: three layers of out-of-focus highlights (foliage glints)
  for (int l = 0; l < 3; l++) {
    float fl = float(l);
    float cs = 0.16 - fl * 0.04;
    vec2 q = p / cs + vec2(fl * 3.7, fl * 1.3) + uPan * (0.6 + fl * 0.25) / cs;
    vec2 cell = floor(q);
    vec4 h = hash42(cell + fl * 17.0);
    if (h.x < 0.36 - fl * 0.06) {
      vec2 c = cell + 0.5 + (h.yz - 0.5) * 0.25;
      float r = 0.28 + 0.17 * h.w;
      float d = length(q - c) / r;
      float edge = 0.06 + fl * 0.03;
      float disc = smoothstep(1.0, 1.0 - edge * 2.0, d);
      float ring = smoothstep(0.75, 1.0, d) * disc * 0.35;
      vec2 wp = c * cs;
      float near = exp(-length(wp - SUN) * 2.6);
      vec3 bc = mix(vec3(0.10, 0.46, 0.14), vec3(1.0, 0.66, 0.24), clamp(near * 1.5 + h.y * 0.2, 0.0, 1.0));
      float bright = (0.035 + 0.55 * near) * (0.35 + 0.65 * h.z * h.z) * (1.0 - fl * 0.2);
      col += bc * (disc * 0.8 + ring) * bright;
    }
  }
  return col;
}

// ------------------------------------------------------------------ leaves
struct Leaf { vec2 base; float ang; float len; float wid; float bend; float blur; float shade; float seed; };

float halfWidth(Leaf L, float u) {
  float uc = clamp(u, 0.0, 1.0);
  return L.wid * pow(max(sin(PI * pow(uc, 0.72)), 0.0), 0.9) * (1.0 - 0.1 * uc);
}

// local leaf frame: x = u (0 base .. 1 tip), y = v (-1..1 across), z = half-width, w = across offset
vec4 leafFrame(Leaf L, vec2 p, out vec2 dir, out vec2 perp) {
  dir = vec2(cos(L.ang), sin(L.ang));
  perp = vec2(-dir.y, dir.x);
  vec2 d = p - L.base;
  float u = dot(d, dir) / L.len;
  float off = dot(d, perp) - L.bend * L.len * u * u;
  float w = halfWidth(L, u);
  return vec4(u, off / max(w, 1e-4), w, off);
}

float leafHeight(Leaf L, float u, float v) {
  float av = abs(v);
  float h = 0.5 * (1.0 - v * v);                          // cupped blade
  h -= 0.06 * exp(-pow(v / 0.07, 2.0));                    // midrib groove
  // lateral veins sweep toward the tip
  float s = u * 15.0 - av * 2.4 + L.seed;
  float vein = 0.6 * exp(-pow((fract(s) - 0.5) / 0.08, 2.0)) * smoothstep(0.08, 0.3, av) * (1.0 - smoothstep(0.85, 1.0, av));
  h -= 0.010 * vein;
  return h;
}

float veinMask(Leaf L, float u, float v) {
  float av = abs(v);
  float s = u * 15.0 - av * 2.4 + L.seed;
  float lat = 0.45 * exp(-pow((fract(s) - 0.5) / 0.05, 2.0)) * smoothstep(0.08, 0.3, av) * (1.0 - smoothstep(0.85, 1.0, av));
  float mid = exp(-pow(v / 0.045, 2.0));
  return clamp(lat * 0.7 + mid, 0.0, 1.0);
}

// shaded leaf surface (without drops); detail fades with blur
vec3 leafSurface(Leaf L, vec2 p, float u, float v, float w, vec2 dir, vec2 perp, float detail) {
  float e = 0.004;
  float hu = (leafHeight(L, u + e, v) - leafHeight(L, u - e, v)) / (2.0 * e);
  float hv = (leafHeight(L, u, v + e) - leafHeight(L, u, v - e)) / (2.0 * e);
  // leaf-frame gradient -> screen-space normal (blade is thin: scale the relief)
  vec2 g = dir * (hu / L.len) * 0.05 + perp * (hv / max(w, 1e-3)) * 0.05;
  // fine epidermis texture: two scales of bump from the tiling noise (gradient, not offset)
  vec2 m1 = p * 14.0 + L.seed, m2 = p * 52.0 + L.seed * 2.0;
  float ee = 1.0 / 512.0;
  vec2 gm = vec2(NZ(m1 + vec2(ee, 0.0)).b - NZ(m1 - vec2(ee, 0.0)).b, NZ(m1 + vec2(0.0, ee)).b - NZ(m1 - vec2(0.0, ee)).b) * 0.9
          + vec2(NZ(m2 + vec2(ee, 0.0)).a - NZ(m2 - vec2(ee, 0.0)).a, NZ(m2 + vec2(0.0, ee)).a - NZ(m2 - vec2(0.0, ee)).a) * 0.5;
  g += gm * 0.55 * detail;
  vec3 n = normalize(vec3(-g * detail * 6.0, 1.0));
  vec3 F = normalize(vec3(0.35, 0.45, 0.82));
  vec3 Hk = normalize(vec3(-0.38, 0.52, 1.0));
  float vm = veinMask(L, u, v) * detail;
  float back = 0.75 + 0.25 * smoothstep(-0.2, 0.6, dot(normalize(vec2(p.x, p.y) - SUN), -dir));
  vec3 refl = vec3(0.012, 0.050, 0.016) * (0.35 + 0.9 * max(dot(n, F), 0.0));
  float fold = 0.55 + 0.45 * smoothstep(-0.9, 0.9, v * sign(dot(perp, normalize(SUN - p))));
  float along = 0.55 + 0.45 * smoothstep(0.0, 0.9, u);
  vec3 trans = mix(vec3(0.07, 0.33, 0.06), vec3(0.36, 0.64, 0.10), 0.25 + 0.35 * vm);
  trans *= fold * along * (0.7 + 0.6 * exp(-length(p - SUN) * 1.6));
  trans *= (0.72 + 0.3 * NZ(p * 4.0 + L.seed).g + 0.12 * (NZ(p * 19.0 + L.seed).r - 0.5)) * back;
  float rim = smoothstep(0.78, 1.0, abs(v)) * 0.5;
  float spec = pow(max(dot(n, Hk), 0.0), 18.0) * 0.14 + pow(max(dot(n, Hk), 0.0), 5.0) * 0.05;
  vec3 col = refl + trans * (0.34 + rim) + vec3(1.0, 0.88, 0.62) * spec * detail;
  // toward the tip and edges the blade thins and glows a little more
  col += vec3(0.30, 0.45, 0.06) * smoothstep(0.7, 1.0, u) * 0.08;
  return col * L.shade;
}

vec4 drawLeaf(Leaf L, vec2 p, vec3 behind, float px) {
  vec2 dir, perp;
  vec4 f = leafFrame(L, p, dir, perp);
  float u = f.x, v = f.y, w = f.z;
  float soft = L.blur + px * 1.2;
  float inside = w - abs(f.w);
  float a = smoothstep(-soft, soft, inside) * smoothstep(-soft, soft, u * L.len) * smoothstep(-soft, soft, (1.0 - u) * L.len);
  // petiole (short stalk) at the base
  float st = smoothstep(L.wid * 0.10 + soft, L.wid * 0.10 - soft, abs(f.w)) * smoothstep(0.04, 0.0, u) * smoothstep(-0.25, -0.2, u);
  if (a + st < 0.001) return vec4(behind, 0.0);
  float detail = 1.0 - smoothstep(0.0015, 0.012, L.blur);
  vec3 col = leafSurface(L, p, u, v, w, dir, perp, detail);
  col = mix(col, vec3(0.10, 0.20, 0.05) * L.shade, st * (1.0 - a));

  // ---- dew drops (leaf-frame grid; sharp leaves only)
  if (detail > 0.02 && a > 0.0) {
    vec2 m = vec2(u * L.len, f.w);          // metric leaf coordinates
    float cs = 0.030;
    vec2 cell = floor(m / cs);
    vec4 h = hash42(cell + L.seed * 31.0);
    vec2 c = (cell + 0.5 + (h.yz - 0.5) * 0.35) * cs;
    float big = step(h.x, 0.10);
    float r = mix(cs * (0.10 + 0.24 * h.w * h.w), cs * 0.46, big);
    float present = step(h.x, 0.42);
    float uc = c.x / L.len;
    float wc = halfWidth(L, uc);
    present *= step(abs(c.y), wc * 0.78 - r) * step(0.08, uc) * step(uc, 0.92);
    if (present > 0.5) {
      vec2 q = (m - c) / r;
      float rho = length(q);
      vec2 qs = dir * q.x + perp * q.y;        // screen-space direction inside the drop
      vec2 hdir = normalize(vec2(-0.55, 0.62));
      // contact shadow on the side away from the light
      float sh = exp(-pow((rho - 1.0) / 0.35, 2.0)) * max(dot(normalize(qs + 1e-5), -hdir), 0.0) * step(1.0, rho);
      col *= 1.0 - 0.55 * sh * detail;
      if (rho < 1.0) {
        float aa = px * 1.2 / r;
        float da = smoothstep(1.0, 1.0 - aa, rho);
        // refraction: inverted, magnified view of the leaf + light behind the drop
        vec2 pr = (c.x + (-(m.x - c.x)) * 0.55) * dir + (c.y + (-(m.y - c.y)) * 0.55) * perp + L.base;
        vec4 fr = leafFrame(L, pr, dir, perp);
        vec3 refr = leafSurface(L, pr, fr.x, fr.y, fr.z, dir, perp, detail) * 1.9;
        refr += background(p + qs * r * 3.0) * 0.35;
        float nz = sqrt(max(1.0 - rho * rho, 0.0));
        vec3 dc = refr * (0.6 + 0.6 * nz);
        // dark rim (total internal reflection) and bright caustic opposite the light
        dc *= 1.0 - 0.88 * smoothstep(0.55, 0.97, rho);
        dc += vec3(0.95, 0.85, 0.45) * exp(-dot(qs + hdir * 0.48, qs + hdir * 0.48) / 0.07) * 0.55;
        // specular glint of the sun and a soft sky window
        float glint = exp(-dot(qs - hdir * 0.48, qs - hdir * 0.48) / 0.010);
        float win = exp(-dot(qs - hdir * 0.35, qs - hdir * 0.35) / 0.08);
        float tw = 0.85 + 0.15 * sin(uTime * 2.3 + h.w * 20.0);
        dc += vec3(1.0, 0.96, 0.86) * exp(-dot(qs - hdir * 0.5, qs - hdir * 0.5) / 0.004) * 6.0 * tw + vec3(1.0, 0.9, 0.7) * glint * 1.2 * tw + vec3(0.6, 0.6, 0.45) * win * 0.18;
        col = mix(col, dc, da * detail);
      }
    }
  }
  float alpha = clamp(a + st, 0.0, 1.0);
  return vec4(mix(behind, col, alpha), alpha);
}

void main() {
  vec2 frag = vUv * uRes;
  float px = 1.0 / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  p = p / uZoom + uPan;
  float tt = uTime;
  vec3 col = background(p * 0.92 + uPan * 0.3);

  float sway = sin(tt * 0.9) * 0.012;
  float blurMain = mix(0.03, 0.0006, uFocus);
  // far, soft leaves
  Leaf C = Leaf(vec2(0.36, -0.20), 2.45 + sway * 0.6, 0.62, 0.050, 0.10, 0.016 + blurMain * 0.3, 0.55, 3.1);
  if (uDebug < 0.5 || uDebug == 3.0) col = drawLeaf(C, p, col, px).rgb;
  Leaf B = Leaf(vec2(0.02, -0.62), 1.86 - sway * 0.8, 0.86, 0.062, -0.12, 0.007 + blurMain * 0.5, 0.75, 7.3);
  if (uDebug < 0.5 || uDebug == 2.0) col = drawLeaf(B, p, col, px).rgb;
  // hero leaf, in focus
  Leaf A = Leaf(vec2(-0.36, -0.50), 1.06 + sway, 1.02, 0.088, 0.13, blurMain, 1.0, 1.7);
  if (uDebug < 0.5 || uDebug == 4.0) col = drawLeaf(A, p, col, px).rgb;
  Leaf A2 = Leaf(vec2(-0.36, -0.50), 0.62 + sway * 1.2, 0.62, 0.066, 0.16, blurMain + 0.0015, 0.92, 5.9);
  if (uDebug < 0.5 || uDebug == 5.0) col = drawLeaf(A2, p, col, px).rgb;
  // foreground, very soft
  Leaf D = Leaf(vec2(0.34, -0.66), 2.05 + sway * 1.4, 0.55, 0.11, -0.10, 0.035, 0.45, 9.2);
  if (uDebug < 0.5 || uDebug == 6.0) col = drawLeaf(D, p, col, px).rgb;

  // atmosphere: warm haze from the sun side
  col += vec3(0.30, 0.22, 0.08) * exp(-length(p - SUN) * 3.0) * 0.08;

  col = mix(col, vec3(1.05, 0.95, 0.80), uWhite);
  col *= uExposure;
  col = col / (1.0 + col * 0.45);
  col = pow(col, vec3(1.08));
  vec3 lum = vec3(dot(col, vec3(0.2126, 0.7152, 0.0722)));
  col = mix(lum, col, 1.28);
  col = col * vec3(1.02, 1.0, 0.94);
  float vig = smoothstep(1.3, 0.3, length((vUv - 0.5) * vec2(1.0, 1.1)));
  col *= mix(0.62, 1.0, vig);
  col = clamp(col, 0.0, 1.0);
  col = pow(col, vec3(1.0 / 2.2));
  col += (hash12(frag + uTime * 41.0) - 0.5) * uGrain;
  gl_FragColor = vec4(col, 1.0);
}
`;
