// src/gl/grade/gradeShaders.ts
// GLSL3 sources for GradePass. RawShaderMaterial: three injects nothing, so tone mapping,
// output transfer and alpha handling below are the only conversions applied.
import { FILM_LOOK_GLSL } from "./filmLook";

export const FULLSCREEN_VERT = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/** 13-tap downsample (Jimenez 2014). First pass applies the soft-knee threshold and Karis average. */
export const DOWNSAMPLE_FRAG = /* glsl */ `
precision highp float;
precision highp int;
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
uniform bool uPrefilter;
in vec2 vUv;
out vec4 outColor;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec3 prefilter(vec3 c) {
  float l = luma(c);
  float soft = clamp(l - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  float contrib = max(soft, l - uThreshold) / max(l, 1e-4);
  return c * contrib;
}

vec3 karis(vec3 a, vec3 b, vec3 c, vec3 d) {
  float wa = 1.0 / (1.0 + luma(a));
  float wb = 1.0 / (1.0 + luma(b));
  float wc = 1.0 / (1.0 + luma(c));
  float wd = 1.0 / (1.0 + luma(d));
  return (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);
}

// Scene shaders can emit NaN/Inf (pow of a negative, divide by zero). Unlike an 8-bit
// canvas, the HalfFloat target keeps them and the blur spreads them into black blotches,
// so the first bloom tap replaces non-finite samples with black.
vec3 finite(vec3 c) {
  // An all-ones exponent catches NaN and both infinities even under ANGLE fast math.
  uvec3 exponent = floatBitsToUint(c) & 0x7f800000u;
  return any(equal(exponent, uvec3(0x7f800000u))) ? vec3(0.0) : c;
}

void main() {
  vec2 t = uTexel;
  vec3 A = texture(tSrc, vUv + t * vec2(-2.0, -2.0)).rgb;
  vec3 B = texture(tSrc, vUv + t * vec2( 0.0, -2.0)).rgb;
  vec3 C = texture(tSrc, vUv + t * vec2( 2.0, -2.0)).rgb;
  vec3 D = texture(tSrc, vUv + t * vec2(-1.0, -1.0)).rgb;
  vec3 E = texture(tSrc, vUv).rgb;
  vec3 F = texture(tSrc, vUv + t * vec2( 1.0, -1.0)).rgb;
  vec3 G = texture(tSrc, vUv + t * vec2(-2.0,  0.0)).rgb;
  vec3 H = texture(tSrc, vUv + t * vec2( 2.0,  0.0)).rgb;
  vec3 I = texture(tSrc, vUv + t * vec2(-1.0,  1.0)).rgb;
  vec3 J = texture(tSrc, vUv + t * vec2( 1.0,  1.0)).rgb;
  vec3 K = texture(tSrc, vUv + t * vec2(-2.0,  2.0)).rgb;
  vec3 L = texture(tSrc, vUv + t * vec2( 0.0,  2.0)).rgb;
  vec3 M = texture(tSrc, vUv + t * vec2( 2.0,  2.0)).rgb;

  vec3 color;
  if (uPrefilter) {
    A = finite(A); B = finite(B); C = finite(C); D = finite(D); E = finite(E); F = finite(F); G = finite(G);
    H = finite(H); I = finite(I); J = finite(J); K = finite(K); L = finite(L); M = finite(M);
    // Karis average per 2×2 block suppresses single-pixel fireflies (specular sparks).
    color = karis(D, F, I, J) * 0.5
          + karis(A, B, G, E) * 0.125
          + karis(B, C, E, H) * 0.125
          + karis(G, E, K, L) * 0.125
          + karis(E, H, L, M) * 0.125;
    color = prefilter(color);
  } else {
    color = (D + F + I + J) * 0.125
          + (A + B + G + E) * 0.03125
          + (B + C + E + H) * 0.03125
          + (G + E + K + L) * 0.03125
          + (E + H + L + M) * 0.03125;
  }
  outColor = vec4(max(color, 0.0), 1.0);
}`;

/** 3×3 tent upsample; blended additively into the next-larger mip. */
export const UPSAMPLE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uRadius;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 t = uTexel * uRadius;
  vec3 c = texture(tSrc, vUv + vec2(-t.x, -t.y)).rgb
         + texture(tSrc, vUv + vec2( 0.0, -t.y)).rgb * 2.0
         + texture(tSrc, vUv + vec2( t.x, -t.y)).rgb
         + texture(tSrc, vUv + vec2(-t.x,  0.0)).rgb * 2.0
         + texture(tSrc, vUv).rgb * 4.0
         + texture(tSrc, vUv + vec2( t.x,  0.0)).rgb * 2.0
         + texture(tSrc, vUv + vec2(-t.x,  t.y)).rgb
         + texture(tSrc, vUv + vec2( 0.0,  t.y)).rgb * 2.0
         + texture(tSrc, vUv + vec2( t.x,  t.y)).rgb;
  outColor = vec4(c / 16.0, 1.0);
}`;

/**
 * Half-resolution ambient occlusion from scene depth (after McGuire's Scalable Ambient Obscurance).
 * Writes (visibility, view depth); the depth guides the blur.
 */
export const AO_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tDepth;
uniform mat4 uProjInv;
uniform vec2 uTexel;       // of the full-resolution depth
uniform float uRadius;     // metres
uniform float uPixels;     // pixels one metre covers at 1 m, in UV height
uniform float uFar;
in vec2 vUv;
out vec4 outColor;
const int TAPS = 7;

vec3 viewPos(vec2 uv, float d) {
  vec4 p = uProjInv * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}
vec3 at(vec2 uv) { return viewPos(uv, textureLod(tDepth, uv, 0.0).r); }

void main() {
  float d = textureLod(tDepth, vUv, 0.0).r;
  if (d >= 1.0) { outColor = vec4(1.0, 1e4, 0.0, 1.0); return; }
  vec3 P = viewPos(vUv, d);
  // Normal from the nearer neighbour on each axis, so silhouettes do not bend it.
  vec3 r = at(vUv + vec2(uTexel.x, 0.0)) - P, l = P - at(vUv - vec2(uTexel.x, 0.0));
  vec3 u = at(vUv + vec2(0.0, uTexel.y)) - P, b = P - at(vUv - vec2(0.0, uTexel.y));
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b));
  float reach = min(uRadius * uPixels / -P.z, 0.12);
  float spin = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float occ = 0.0;
  float r2 = uRadius * uRadius;
  for (int i = 0; i < TAPS; i++) {
    float t = (float(i) + 0.5) / float(TAPS);
    float a = spin + t * 6.2832 * 3.0;
    vec3 v = at(vUv + vec2(cos(a) * uTexel.x / uTexel.y, sin(a)) * reach * t) - P;
    float vv = dot(v, v);
    float f = max(r2 - vv, 0.0);
    occ += f * f * f * max((dot(v, N) - 0.0024 * -P.z - 0.004) / (vv + 0.0004), 0.0);
  }
  float ao = max(0.0, 1.0 - occ * 5.0 / (r2 * r2 * r2 * float(TAPS)) * uRadius);
  outColor = vec4(mix(ao, 1.0, smoothstep(0.5 * uFar, uFar, -P.z)), -P.z, 0.0, 1.0);
}`;

/** 4×4 box over the rotation pattern, ignoring samples on another surface. */
export const AO_BLUR_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 c = textureLod(tSrc, vUv, 0.0).rg;
  float sum = c.r, w = 1.0;
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) {
    vec2 s = textureLod(tSrc, vUv + (vec2(x, y) + 0.5) * uTexel, 0.0).rg;
    float k = 1.0 - smoothstep(0.01, 0.04, abs(s.g - c.g) / c.g);
    sum += s.r * k; w += k;
  }
  outColor = vec4(sum / w, c.g, 0.0, 1.0);
}`;

const TONEMAP_GLSL = /* glsl */ `
vec3 RRTAndODTFit(vec3 v) {
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return a / b;
}
// three.js ACESFilmicToneMapping (r186), exposure applied by the caller.
vec3 acesFilmic(vec3 color) {
  const mat3 ACESInputMat = mat3(
    vec3(0.59719, 0.07600, 0.02840),
    vec3(0.35458, 0.90834, 0.13383),
    vec3(0.04823, 0.01566, 0.83777));
  const mat3 ACESOutputMat = mat3(
    vec3( 1.60475, -0.10208, -0.00327),
    vec3(-0.53108,  1.10813, -0.07276),
    vec3(-0.07367, -0.00605,  1.07602));
  color /= 0.6;
  color = ACESInputMat * color;
  color = RRTAndODTFit(color);
  color = ACESOutputMat * color;
  return clamp(color, 0.0, 1.0);
}
vec3 srgbOETF(vec3 c) {
  return mix(c * 12.92, pow(c, vec3(0.41666)) * 1.055 - 0.055, step(0.0031308, c));
}`;

const NOISE_GLSL = /* glsl */ `
// Interleaved gradient noise: cheap, temporally stable per seed.
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}`;

/**
 * Composite: linear HDR scene (premultiplied) × AO + bloom → exposure → ACES → sRGB OETF →
 * 33³ LUT mix → film grade (`film` profiles) → vignette (postprocessing DEFAULT technique) → midtone grain at 24 Hz →
 * ±0.5/255 dither → premultiplied output.
 */
export const COMPOSITE_FRAG = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler3D;
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform sampler3D tLut;
uniform sampler2D tAO;
uniform float uAO;          // strength, 0 = off
uniform float uFogDensity;  // FogExp2: occlusion must not show through the haze
uniform bool uBloomOn;
uniform float uBloomIntensity;
uniform float uExposure;
uniform bool uFilm;
uniform float uLutSize;
uniform float uLutOpacity;
uniform float uVigOffset;
uniform float uVigDarkness;
uniform float uGrain;
uniform float uGrainSeed;
uniform vec2 uResolution;
in vec2 vUv;
out vec4 outColor;
${TONEMAP_GLSL}
${FILM_LOOK_GLSL}
${NOISE_GLSL}
void main() {
  vec4 s = texture(tScene, vUv);
  uvec4 exponent = floatBitsToUint(s) & 0x7f800000u;
  if (any(equal(exponent, uvec4(0x7f800000u)))) s = vec4(0.0, 0.0, 0.0, 1.0);
  if (uAO > 0.0) {
    vec2 ao = texture(tAO, vUv).rg;
    float haze = ao.g * uFogDensity;
    // Emitters and lit haze are not surfaces: fade out as radiance climbs.
    float lit = 1.0 - smoothstep(0.35, 1.1, dot(s.rgb, vec3(0.2126, 0.7152, 0.0722)));
    s.rgb *= 1.0 - (1.0 - ao.r) * uAO * exp(-haze * haze) * lit;
  }
  vec3 bloom = uBloomOn ? texture(tBloom, vUv).rgb * uBloomIntensity : vec3(0.0);
  vec3 lin = s.rgb + bloom;
  float a = clamp(s.a + dot(bloom, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
  if (a < 1e-4) { outColor = vec4(0.0); return; }
  vec3 c = (lin / a) * uExposure;

  c = acesFilmic(c);
  c = srgbOETF(c);

  vec3 lutCoord = c * ((uLutSize - 1.0) / uLutSize) + 0.5 / uLutSize;
  c = mix(c, texture(tLut, lutCoord).rgb, uLutOpacity);
  if (uFilm) c = filmLook(c);

  float d = distance(vUv, vec2(0.5));
  c *= smoothstep(0.8, uVigOffset * 0.799, d * (uVigDarkness + uVigOffset));

  // Zero-mean film grain weighted to midtones: blacks stay page-black (seam with the
  // DOM background), whites stay clean. Screen-blend grain lifted #050201 to grey.
  vec2 px = vUv * uResolution;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float w = smoothstep(0.02, 0.25, l) * (1.0 - smoothstep(0.75, 1.0, l));
  c += (hash12(px + uGrainSeed * 61.7) - 0.5) * uGrain * w;

  c += (ign(px + uGrainSeed) - 0.5) / 255.0;
  outColor = vec4(clamp(c, 0.0, 1.0) * a, a);
}`;

/**
 * Tier B overlay: vignette only, drawn over drei's normal render with blend
 * (ONE, ONE_MINUS_SRC_ALPHA) → result = dst · f. Grain needs a signed, luminance-weighted
 * offset that fixed-function blending cannot express without lifting blacks, so it is
 * full-grade only.
 */
export const OVERLAY_FRAG = /* glsl */ `
precision highp float;
uniform float uVigOffset;
uniform float uVigDarkness;
in vec2 vUv;
out vec4 outColor;
void main() {
  float d = distance(vUv, vec2(0.5));
  float f = smoothstep(0.8, uVigOffset * 0.799, d * (uVigDarkness + uVigOffset));
  outColor = vec4(0.0, 0.0, 0.0, 1.0 - f);
}`;
