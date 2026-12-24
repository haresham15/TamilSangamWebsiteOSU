// src/gl/grade/sangamLook.ts
// The "Sangam look": AgX plus one shared, gentle correction, so highlights roll off like film
// while the brand purple, mint and gold stay within ΔE2000 4 of the ACES look the site shipped
// with. scripts/test-color-pipeline.mjs reads the numbers below and enforces that.
//
// Each matrix row sums to 1, so greys stay grey. Order: exposure → AgX → matrix → power.
import * as THREE from "three";
import { FILM_LOOK_GLSL } from "./filmLook";

/** Extra exposure on top of the renderer/profile exposure (1.05), to match ACES midtones. */
export const LOOK_EXPOSURE = 1.72;
export const LOOK_POWER = 1.5;
/** Off-diagonal terms: r←g, r←b, g←r, g←b, b←r, b←g. */
export const LOOK_MIX = [0.0273, -0.1487, -0.0106, -0.2746, -0.1149, 0.1582] as const;

const f = (n: number) => n.toFixed(4);
const [rg, rb, gr, gb, br, bg] = LOOK_MIX;

/** `vec3 sangamLook(vec3)`: takes display-linear AgX output, returns display-linear. */
export const SANGAM_LOOK_GLSL = /* glsl */ `
vec3 sangamLook(vec3 c) {
  c = vec3(
    dot(c, vec3(${f(1 - rg - rb)}, ${f(rg)}, ${f(rb)})),
    dot(c, vec3(${f(gr)}, ${f(1 - gr - gb)}, ${f(gb)})),
    dot(c, vec3(${f(br)}, ${f(bg)}, ${f(1 - br - bg)})));
  return clamp(pow(max(c, vec3(0.0)), vec3(${f(LOOK_POWER)})), 0.0, 1.0);
}`;

const STUB = "vec3 CustomToneMapping( vec3 color ) { return color; }";
// Tone mapping works in linear light and three applies the sRGB curve after it, so the film
// grade is wrapped in the curve and its inverse.
const CHUNK = `${SANGAM_LOOK_GLSL}
${FILM_LOOK_GLSL}
vec3 CustomToneMapping( vec3 color ) {
  vec3 c = sangamLook( AgXToneMapping( color * ${f(LOOK_EXPOSURE)} ) );
  c = mix( c * 12.92, pow( c, vec3( 0.41666 ) ) * 1.055 - 0.055, step( 0.0031308, c ) );
  c = filmLook( c );
  return mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) );
}`;

/**
 * Gives views that draw straight to the canvas (Tier B, no GradeRig) the same look, through
 * three's CustomToneMapping hook. Scoped to the mounted hero: the returned function restores
 * the renderer and the shader chunk, so other routes keep ACES and the Games labs keep theirs.
 */
export function applySangamLook(gl: THREE.WebGLRenderer): () => void {
  const chunk = THREE.ShaderChunk.tonemapping_pars_fragment;
  if (!chunk.includes(STUB)) return () => {};
  const toneMapping = gl.toneMapping;
  THREE.ShaderChunk.tonemapping_pars_fragment = chunk.replace(STUB, CHUNK);
  gl.toneMapping = THREE.CustomToneMapping;
  return () => {
    THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(CHUNK, STUB);
    gl.toneMapping = toneMapping;
  };
}
