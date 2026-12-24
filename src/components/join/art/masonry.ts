// Masonry beside the Join gate: brick perimeter piers, a coped dwarf wall, and a world-space
// brick-course shader layer for surfaces too large to build block by block. The limestone gate
// piers are modelled in Blender (scripts/blender/join_gate.py).
import * as THREE from "three";
import { chamferedBox, latheProfile, mergeParts, type Part } from "@/gl/art/geometry";

export const PIER_X = 3.85;
/** Top of the ball finial; the mortarboard prop sits here (CampusProps). */
export const PIER_FINIAL_TOP = 5.91;

/** Brick perimeter pier body (brick only), base at y = 0. */
export function buildBrickPierBody(height = 2.6) {
  return mergeParts([{ geometry: chamferedBox(0.78, height, 0.78, 0.012), position: [0, 0.3 + height / 2, 0] }]);
}

/** Limestone trim for a brick pier: plinth, cap and ball finial, base at y = 0. */
export function buildPierTrim(height = 2.6) {
  const top = 0.3 + height;
  return mergeParts([
    { geometry: chamferedBox(0.9, 0.3, 0.9, 0.02), position: [0, 0.15, 0] },
    { geometry: chamferedBox(0.84, 0.06, 0.84, 0.012), position: [0, top + 0.03, 0] },
    { geometry: chamferedBox(0.98, 0.12, 0.98, 0.02), position: [0, top + 0.12, 0] },
    { geometry: chamferedBox(0.86, 0.06, 0.86, 0.012), position: [0, top + 0.21, 0] },
    { geometry: latheProfile([[0.12, 0], [0.08, 0.05], [0.07, 0.08], [0.13, 0.15], [0.14, 0.22], [0.09, 0.29], [0, 0.31]], { radialSegments: 20, smooth: true, samples: 18 }), position: [0, top + 0.24, 0] },
  ]);
}

/** Dwarf wall with a projecting coping between x0 and x1 (world), base at y = 0. */
export function wallParts(x0: number, x1: number, height = 0.95): Part[] {
  const len = x1 - x0;
  const cx = (x0 + x1) / 2;
  return [
    { geometry: chamferedBox(len, height, 0.42, 0.015), position: [cx, height / 2, 0] },
    { geometry: chamferedBox(len + 0.02, 0.1, 0.52, 0.02), position: [cx, height + 0.05, 0] },
  ];
}

// ---------------------------------------------------------------------------
// Brick courses as a shader layer (stretcher bond, world space), chained after the kit's
// withSurfaceDetail patch. Joints fade out where a brick covers too few pixels.
// ---------------------------------------------------------------------------
const BRICK_PARS = /* glsl */ `
  uniform vec4 uBrick;      // brick length, course height, mortar width, colour jitter
  uniform vec3 uMortar;
  float jnBrickJoint;
  float jnBrickHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
`;

const BRICK_COLOR = /* glsl */ `
  {
    vec3 wN = normalize((vec4(vNormal, 0.0) * viewMatrix).xyz);
    vec2 bp = abs(wN.x) > abs(wN.z) ? vArtPos.zy : vArtPos.xy;
    if (abs(wN.y) > 0.7) bp = vArtPos.xz;
    float row = floor(bp.y / uBrick.y);
    float u = bp.x / uBrick.x + mod(row, 2.0) * 0.5;
    vec2 cell = vec2(floor(u), row);
    vec2 f = vec2(fract(u) * uBrick.x, fract(bp.y / uBrick.y) * uBrick.y);
    float m = uBrick.z;
    float jx = min(f.x, uBrick.x - f.x);
    float jy = min(f.y, uBrick.y - f.y);
    float aa = max(fwidth(bp.x), fwidth(bp.y));
    float joint = 1.0 - smoothstep(m * 0.5 - aa, m * 0.5 + aa, min(jx, jy));
    joint *= 1.0 - smoothstep(0.01, 0.03, aa);
    float h = jnBrickHash(cell);
    diffuseColor.rgb *= 1.0 + (h - 0.5) * uBrick.w;
    diffuseColor.rgb = mix(diffuseColor.rgb, uMortar, joint);
    jnBrickJoint = joint;
  }
`;

/** Adds stretcher-bond brick courses on top of a withSurfaceDetail material (in place). */
export function withBrickCourses<T extends THREE.MeshStandardMaterial>(
  material: T,
  { length = 0.215, course = 0.075, mortar = 0.011, jitter = 0.28, mortarColor = "#b8ab95" } = {}
) {
  const base = material.onBeforeCompile;
  const uniforms = {
    uBrick: { value: new THREE.Vector4(length, course, mortar, jitter) },
    uMortar: { value: new THREE.Color(mortarColor) },
  };
  material.onBeforeCompile = (shader, renderer) => {
    base.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${BRICK_PARS}`)
      // Runs before the kit's colour block, so its noise and grime sit over the bricks.
      .replace("#include <color_fragment>", `#include <color_fragment>\n${BRICK_COLOR}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 1.0, jnBrickJoint * 0.6);`);
  };
  material.customProgramCacheKey = () => "join-brick-v1";
  material.needsUpdate = true;
  return material;
}
