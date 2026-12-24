// src/gl/grade/sangamLook.ts
// The site's look for views that draw straight to the canvas (Tier B, and Join): three's ACES
// Filmic tone mapping, then the film grade in filmLook.ts. GradePass does the same on Tier A.
import * as THREE from "three";
import { FILM_LOOK_GLSL } from "./filmLook";

const STUB = "vec3 CustomToneMapping( vec3 color ) { return color; }";
// Tone mapping works in linear light and three applies the sRGB curve after it, so the film
// grade is wrapped in the curve and its inverse.
const CHUNK = `${FILM_LOOK_GLSL}
vec3 CustomToneMapping( vec3 color ) {
  vec3 c = ACESFilmicToneMapping( color );
  c = mix( c * 12.92, pow( c, vec3( 0.41666 ) ) * 1.055 - 0.055, step( 0.0031308, c ) );
  c = filmLook( c );
  return mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) );
}`;

/**
 * Installs the look through three's CustomToneMapping hook. Scoped to the mounted hero: the
 * returned function restores the renderer and the shader chunk, so other routes keep plain ACES.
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
