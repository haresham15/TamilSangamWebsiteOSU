"use client";

// The audience: one instanced draw of upright (cylindrical) billboards sampling eight people
// modelled and lit in Blender (scripts/blender/events_crowd.py). The atlas stores light, not
// colour: R is the stage backlight on hair, shoulders and arms, G the cool light from the roof,
// so both stay adjustable here. Each instance varies its shoulders and height and may be
// mirrored, so neighbours never match. 130 BPM bounce on the GPU.
import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { seeded } from "@/gl/art/geometry";
import { useTexture } from "@react-three/drei";
import { useDisposeOnUnmount } from "@/gl/dispose";
import type { CrowdSlot } from "./forgeGeometry";
import { BEATS_PER_SECOND } from "./forgeMood";

/** Number of pose cells in the atlas (4 × 2 cells of 256 × 512 px). */
export const CROWD_POSES = 8;
const WIDTH = 1.025;
const HEIGHT = 2.05;

function createCrowdMaterial(map: THREE.Texture, uniforms: Record<string, THREE.IUniform>) {
  const mat = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    map,
    // Soft edges: blended, but still writing depth so haze behind a figure stays behind it.
    // Instances are laid out stage-first, i.e. back to front for the camera.
    transparent: true,
    depthWrite: true,
    alphaTest: 0.02,
    side: THREE.DoubleSide,
    fog: true,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = /* glsl */ `
      attribute vec4 aCrowd; // kind, phase, speed, jump
      attribute vec2 aShape; // width (negative = mirrored), height
      uniform float uTime;
      uniform float uFocus;
      varying float vBlur;
      varying vec2 vCrowdUv;
      varying float vStage;
      varying float vSeed;
    ` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <uv_vertex>",
        /* glsl */ `
        #include <uv_vertex>
        float kind = floor(aCrowd.x + 0.5);
        vec2 cellOrigin = vec2(mod(kind, 4.0) * 0.25, kind < 3.5 ? 0.5 : 0.0);
        vCrowdUv = uv;
        #ifdef USE_MAP
          vMapUv = cellOrigin + uv * vec2(0.25, 0.5);
        #endif
        `
      )
      .replace(
        "#include <project_vertex>",
        /* glsl */ `
        vec3 iPos = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
        float s = length(instanceMatrix[1].xyz);
        // 130 BPM: one bounce per beat (|sin| at half the beat frequency), not everyone jumps.
        float hop = abs(sin(uTime * ${(Math.PI * BEATS_PER_SECOND).toFixed(3)} * aCrowd.z + aCrowd.y)) * aCrowd.w;
        float sway = sin(uTime * 2.1 + aCrowd.y * 3.0) * 0.03;
        vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
        vec3 wp = iPos + right * (transformed.x * ${WIDTH.toFixed(3)} * aShape.x + sway) * s + vec3(0.0, (transformed.y * ${HEIGHT.toFixed(2)} * aShape.y + hop) * s, 0.0);
        vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        // 1 at the stage edge, 0 a dozen metres back.
        vStage = exp(-max(length(iPos.xz) - 3.0, 0.0) / 5.5);
        vSeed = fract(aCrowd.y * 7.31);
        // Defocus (mip bias) away from the performer: near rows go soft, like a long lens.
        float depthC = max(-mvPosition.z, 0.5);
        vBlur = clamp(abs(depthC - uFocus) / depthC * 4.0, 0.0, 2.5);
        `
      );
    shader.fragmentShader = /* glsl */ `
      uniform vec3 uRimColor;
      uniform vec3 uHazeColor;
      uniform vec3 uFillColor;
      uniform float uRim;
      varying vec2 vCrowdUv;
      varying float vStage;
      varying float vSeed;
      varying float vBlur;
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      /* glsl */ `
      vec4 texel = texture2D(map, vMapUv, vBlur);
      diffuseColor.a = smoothstep(0.05, 0.45, texel.a) * smoothstep(0.0, 0.1, vCrowdUv.y);
      vec2 light = texel.rg / max(texel.a, 0.05);
      // Rows near the stage are seen through lit haze: lifted and warmed.
      vec3 body = uHazeColor * vStage * vStage * (0.4 + 0.6 * vCrowdUv.y);
      body += uFillColor * light.g * (0.75 + 0.5 * vSeed);
      diffuseColor.rgb = body + uRimColor * light.r * light.r * uRim * (0.04 + 0.96 * vStage * vStage) * (1.0 - clamp(vBlur * 0.22, 0.0, 0.6));
      `
    );
  };
  mat.customProgramCacheKey = () => "forge-crowd-v4";
  return mat;
}

export function ArenaCrowd({ slots, rimStrength = 1 }: { slots: CrowdSlot[]; rimStrength?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRimColor: { value: new THREE.Color(1.5, 0.4, 0.05) },
      uHazeColor: { value: new THREE.Color(0.085, 0.022, 0.008) },
      uFillColor: { value: new THREE.Color(0.105, 0.02, 0.02) },
      uFocus: { value: 12 },
      uRim: { value: rimStrength },
    }),
    [rimStrength]
  );

  const atlas = useTexture("/events/crowd-atlas.webp", (t) => {
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 4;
  });
  const { geometry, material } = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.translate(0, 0.5, 0);
    const data = new Float32Array(slots.length * 4);
    const shape = new Float32Array(slots.length * 2);
    const rand = seeded(311);
    slots.forEach((s, i) => {
      const jumps = rand() < 0.45;
      data.set([s.kind % CROWD_POSES, s.phase, s.speed, jumps ? 0.06 + rand() * 0.12 : 0.012], i * 4);
      shape.set([(0.86 + rand() * 0.3) * (rand() < 0.5 ? -1 : 1), 0.9 + rand() * 0.18], i * 2);
    });
    geometry.setAttribute("aCrowd", new THREE.InstancedBufferAttribute(data, 4));
    geometry.setAttribute("aShape", new THREE.InstancedBufferAttribute(shape, 2));
    const material = createCrowdMaterial(atlas, uniforms);
    return { geometry, material };
  }, [atlas, slots, uniforms]);
  useDisposeOnUnmount(atlas, geometry, material);

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    slots.forEach((s, i) => {
      m.makeScale(s.scale, s.scale, s.scale).setPosition(s.x, s.y, s.z);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [slots]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    uniforms.uTime.value += dt;
    uniforms.uFocus.value = state.camera.position.length();
  });

  return <instancedMesh ref={ref} args={[geometry, material, slots.length]} frustumCulled={false} renderOrder={2} />;
}
