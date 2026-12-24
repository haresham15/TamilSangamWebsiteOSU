// src/gl/grade/filmLook.ts
//
// The site's film grade: dense blacks, steel shadows against amber light, muted midtones and
// ivory highlights. It runs last, on display-referred sRGB, in GradePass (Tier A) and inside the
// renderer's tone mapping (Tier B and ungraded heroes), so phones get the same picture.
//
// Saturated purple, mint and blue pass through untouched and kumkum red mostly does, so brand
// colours and silk keep their hue. scripts/test-color-pipeline.mjs measures that on filmLook().
// No three import here: the script loads this file directly.

export const FILM = {
  /** Shadow saturation. */
  saturation: 0.72,
  /** Pull of the shadows toward steel. */
  cool: 0.374,
  contrast: 0.36,
  /** Luma the contrast curve turns around. */
  pivot: 0.36,
  /** Pull of the highlights toward ivory. */
  warm: 0.5,
  /** How much of the grade saturated reds escape. */
  redKeep: 0.8,
} as const;

type Rgb = readonly [number, number, number];
const LUMA: Rgb = [0.2126, 0.7152, 0.0722];
const luma = (c: Rgb) => c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2];
const unitLuma = (c: Rgb): Rgb => [c[0] / luma(c), c[1] / luma(c), c[2] / luma(c)];
const STEEL = unitLuma([0.6, 1.02, 1.42]);
const IVORY = unitLuma([1.05, 1.0, 0.9]);

const f = (n: number) => n.toFixed(5);
const v3 = (c: Rgb) => `vec3(${c.map(f).join(", ")})`;

/** `vec3 filmLook(vec3 srgb)` */
export const FILM_LOOK_GLSL = /* glsl */ `
vec3 filmLook(vec3 c) {
  float y0 = dot(c, ${v3(LUMA)});
  float mx = max(max(c.r, c.g), max(c.b, 1e-4));
  float sat = (mx - min(min(c.r, c.g), c.b)) / mx;
  float warmHue = smoothstep(-0.02, 0.10, (c.r - c.b) / mx) * smoothstep(-0.12, 0.0, (c.g - c.b) / mx);
  float red = smoothstep(0.52, 0.80, (c.r - c.g) / mx) * warmHue * ${f(FILM.redKeep)};
  float w = 1.0 - max(smoothstep(0.35, 0.65, sat) * (1.0 - warmHue), red);
  float k = ${f(FILM.contrast)} * w;
  float p = ${f(FILM.pivot)};
  float y = y0 < p
    ? p * pow(max(y0, 1e-5) / p, 1.0 + k)
    : 1.0 - (1.0 - p) * pow(max(1.0 - y0, 0.0) / (1.0 - p), 1.0 + k * 0.35);
  float shade = 1.0 - smoothstep(0.06, 0.50, y0);
  vec3 o = c * (y / max(y0, 1e-4));
  o = mix(vec3(y), o, 1.0 - ${f(1 - FILM.saturation)} * w * (0.35 + 0.65 * shade));
  o = mix(o, y * ${v3(STEEL)}, ${f(FILM.cool)} * shade * w);
  o = mix(o, o * ${v3(IVORY)}, ${f(FILM.warm)} * smoothstep(0.55, 0.95, y0) * w);
  return clamp(o, 0.0, 1.0);
}`;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** CPU twin of the shader, for the colour tests. */
export function filmLook(c: Rgb): [number, number, number] {
  const y0 = luma(c);
  const mx = Math.max(...c, 1e-4);
  const sat = (mx - Math.min(...c)) / mx;
  const warmHue = smoothstep(-0.02, 0.1, (c[0] - c[2]) / mx) * smoothstep(-0.12, 0, (c[1] - c[2]) / mx);
  const red = smoothstep(0.52, 0.8, (c[0] - c[1]) / mx) * warmHue * FILM.redKeep;
  const w = 1 - Math.max(smoothstep(0.35, 0.65, sat) * (1 - warmHue), red);
  const k = FILM.contrast * w;
  const p = FILM.pivot;
  const y =
    y0 < p
      ? p * Math.pow(Math.max(y0, 1e-5) / p, 1 + k)
      : 1 - (1 - p) * Math.pow(Math.max(1 - y0, 0) / (1 - p), 1 + k * 0.35);
  const shade = 1 - smoothstep(0.06, 0.5, y0);
  const hi = FILM.warm * smoothstep(0.55, 0.95, y0) * w;
  return [0, 1, 2].map((i) => {
    let o = c[i] * (y / Math.max(y0, 1e-4));
    o = mix(y, o, 1 - (1 - FILM.saturation) * w * (0.35 + 0.65 * shade));
    o = mix(o, y * STEEL[i], FILM.cool * shade * w);
    o = mix(o, o * IVORY[i], hi);
    return Math.min(1, Math.max(0, o));
  }) as [number, number, number];
}
