// src/gl/art/planarReflection.ts
// The parts of a planar reflection that need no React: the mirrored camera and the floor patch.
import * as THREE from "three";

import { heroFxEnabled } from "@/config/heroCinematicFlags";

export interface PlanarReflection {
  /** Set whenever the floor is drawn, so the pass idles while its view is off screen. */
  seen: boolean;
  uniforms: {
    tPlanar: { value: THREE.Texture | null };
    uPlanarMatrix: { value: THREE.Matrix4 };
    /** x: strength (0 until the first pass, and when the governor stops it) · y: fade per metre. */
    uPlanar: { value: THREE.Vector2 };
  };
}

export function createPlanarReflection(): PlanarReflection {
  return { seen: false, uniforms: { tPlanar: { value: null }, uPlanarMatrix: { value: new THREE.Matrix4() }, uPlanar: { value: new THREE.Vector2() } } };
}

const viewPlane = new THREE.Plane();
const clip = new THREE.Vector4();
const q = new THREE.Vector4();
const mirror = new THREE.Matrix4();
const flipX = new THREE.Matrix4().makeScale(-1, 1, 1);

/**
 * Points `out` at the mirror image of `camera` in `plane`, with the near plane bent onto it so
 * nothing below the floor is drawn (Lengyel's oblique frustum). `matrix` takes world to texture space.
 */
export function mirrorCamera(camera: THREE.PerspectiveCamera, plane: THREE.Plane, out: THREE.PerspectiveCamera, matrix: THREE.Matrix4) {
  const { x, y, z } = plane.normal;
  const d = plane.constant;
  mirror.set(
    1 - 2 * x * x, -2 * x * y, -2 * x * z, -2 * x * d,
    -2 * x * y, 1 - 2 * y * y, -2 * y * z, -2 * y * d,
    -2 * x * z, -2 * y * z, 1 - 2 * z * z, -2 * z * d,
    0, 0, 0, 1
  );
  // The extra flip in x keeps triangle winding, so back-face culling still works.
  out.matrixAutoUpdate = false;
  out.matrixWorldAutoUpdate = false;
  out.matrixWorld.multiplyMatrices(mirror, camera.matrixWorld).multiply(flipX);
  out.matrixWorldInverse.copy(out.matrixWorld).invert();
  out.far = camera.far;
  const m = out.projectionMatrix.copy(camera.projectionMatrix);
  m.elements[8] *= -1; // a sideways lens shift flips with the image
  matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m).multiply(out.matrixWorldInverse);

  viewPlane.copy(plane).applyMatrix4(out.matrixWorldInverse);
  clip.set(viewPlane.normal.x, viewPlane.normal.y, viewPlane.normal.z, viewPlane.constant);
  const e = m.elements;
  q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
  clip.multiplyScalar(2 / clip.dot(q));
  e[2] = clip.x;
  e[6] = clip.y;
  e[10] = clip.z + 1;
  e[14] = clip.w;
  out.projectionMatrixInverse.copy(m).invert();
}

interface PlanarPatchOptions {
  /** GLSL float, 0–1: where the floor is wet or polished. May use what the material's patches declare. */
  mask?: string;
  /** Turns the masked area damp: its roughness, and how much its colour darkens (0–1). */
  damp?: { roughness: number; darken: number };
  /** Reflectance looking straight down; grazing angles rise from here. */
  f0?: number;
  /** Vertical smear relative to horizontal: rough floors stretch reflections toward the viewer. */
  stretch?: number;
}

/** Replaces the floor's mirrored environment with the live reflection, blurred by its own roughness. */
export function withPlanarReflection<T extends THREE.MeshStandardMaterial>(
  material: T,
  reflection: PlanarReflection,
  { mask = "1.0", damp, f0 = 0.06, stretch = 3 }: PlanarPatchOptions = {}
): T {
  if (!heroFxEnabled()) return material;
  const previous = material.onBeforeCompile;
  const key = `${material.customProgramCacheKey()}|planar-${mask}-${f0}-${stretch}-${damp?.roughness}-${damp?.darken}`;
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, reflection.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 uPlanarMatrix;\nvarying vec4 vPlanarUv;")
      .replace(
        "#include <project_vertex>",
        /* glsl */ `#include <project_vertex>
        {
          vec4 plW = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            plW = instanceMatrix * plW;
          #endif
          vPlanarUv = uPlanarMatrix * modelMatrix * plW;
        }`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tPlanar;\nuniform vec2 uPlanar;\nvarying vec4 vPlanarUv;")
      .replace(
        "#include <metalnessmap_fragment>",
        /* glsl */ `float plMask = clamp(${mask}, 0.0, 1.0);
        ${damp ? `roughnessFactor = mix(roughnessFactor, ${damp.roughness.toFixed(3)}, plMask);\ndiffuseColor.rgb *= 1.0 - ${damp.darken.toFixed(3)} * plMask;` : ""}
        #include <metalnessmap_fragment>`
      )
      .replace(
        "#include <aomap_fragment>",
        /* glsl */ `#include <aomap_fragment>
        if (uPlanar.x > 0.0) {
          vec2 plUv = vPlanarUv.xy / vPlanarUv.w + (normal.xy - normalize(vNormal).xy) * 0.06;
          float plLod = clamp(roughnessFactor * 6.0, 0.0, 5.0);
          vec2 plT = vec2(1.0, ${stretch.toFixed(2)}) * exp2(plLod) / vec2(textureSize(tPlanar, 0)) * 0.6;
          vec3 plC = 0.25 * (textureLod(tPlanar, plUv + plT * vec2(0.5, 1.0), plLod).rgb + textureLod(tPlanar, plUv + plT * vec2(-0.5, 0.33), plLod).rgb
            + textureLod(tPlanar, plUv + plT * vec2(0.5, -0.33), plLod).rgb + textureLod(tPlanar, plUv + plT * vec2(-0.5, -1.0), plLod).rgb);
          float plNV = saturate(dot(normal, geometryViewDir));
          float plF = mix(${f0.toFixed(3)}, 1.0, pow(1.0 - plNV, 5.0)) * (1.0 - 0.7 * roughnessFactor);
          float plA = plMask * uPlanar.x * exp(-vViewPosition.z * uPlanar.y);
          // Capped so a mirrored flame core cannot bloom like the flame itself.
          reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, min(plC, vec3(4.0)) * plF, plA);
        }`
      );
  };
  material.onBeforeRender = () => {
    reflection.seen = true;
  };
  material.customProgramCacheKey = () => key;
  material.needsUpdate = true;
  return material;
}
