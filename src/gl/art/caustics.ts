// src/gl/art/caustics.ts
// Light focused by moving water: drifting wave trains, sharpened to thin bright filaments.
// Patched into a lit material that has a world-position varying (vArtPos from withSurfaceDetail by
// default), so the pattern stays put in the world, fogs with its surface and needs no extra draw.
import * as THREE from "three";
import { heroFxEnabled } from "@/config/heroCinematicFlags";

/** `float causticWeb(vec2 p, float t)`: about 0 between filaments, 1 on them. */
export const CAUSTIC_GLSL = /* glsl */ `
float causticWeb(vec2 p, float t) {
  vec2 i = p;
  float c = 1.0;
  for (int n = 1; n < 5; n++) {
    float s = t * (1.0 - 3.5 / float(n));
    i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x));
    c += 1.0 / max(length(p * 0.005 / vec2(sin(i.x + s), cos(i.y + s))), 1e-3);
  }
  return clamp(pow(abs(1.17 - pow(c * 0.25, 1.4)), 8.0), 0.0, 1.0);
}`;

export interface CausticOptions {
  /** Shared clock in seconds. */
  time: { value: number };
  color: THREE.ColorRepresentation;
  strength: number;
  /** Pattern cycles per metre. */
  scale: number;
  /** World plane the light falls on. */
  plane?: "xz" | "xy";
  /** World-position varying to read. */
  position?: string;
  /** GLSL float, 0–1: where there is water. May use anything the material's own patches declare. */
  mask?: string;
}

export function withCaustics<T extends THREE.MeshStandardMaterial>(material: T, o: CausticOptions): T {
  if (!heroFxEnabled()) return material;
  const previous = material.onBeforeCompile;
  const key = `${material.customProgramCacheKey()}|caustics-${o.plane ?? "xz"}-${o.mask ?? "1"}`;
  const uniforms = {
    uCausticTime: o.time,
    uCaustic: { value: new THREE.Vector4(...new THREE.Color(o.color).multiplyScalar(o.strength).toArray(), o.scale * Math.PI * 2) },
  };
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform float uCausticTime;\nuniform vec4 uCaustic;\n${CAUSTIC_GLSL}`)
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `{
          float cMask = ${o.mask ?? "1.0"};
          vec2 cP = ${o.position ?? "vArtPos"}.${o.plane ?? "xz"} * uCaustic.w;
          // Gone before a filament is thinner than a pixel.
          cMask *= 1.0 - smoothstep(0.5, 1.6, length(fwidth(cP)));
          if (cMask > 0.001) outgoingLight += uCaustic.rgb * cMask * causticWeb(mod(cP, 6.28318) - 250.0, uCausticTime * 0.5);
        }
        #include <opaque_fragment>`
      );
  };
  material.customProgramCacheKey = () => key;
  material.needsUpdate = true;
  return material;
}
