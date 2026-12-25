"use client";

import React, { useRef, useEffect, useMemo, useState, type RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { boardProgress, lampLevel } from "./CometOmen";
import { useBoardHeroStore } from "@/store/boardHeroStore";
import { FinaleLamps, OilLamp } from "./OilLamp";
import { isHeroCinematicEnabled } from "@/config/heroCinematicFlags";
import { chamferedBox, mergeParts, type Part, type Vec3 } from "@/gl/art/geometry";
import { bakeVertexAO } from "@/gl/art/vertexAO";
import { createSurfaceMaterial } from "@/gl/art/surface";
import { useHeroAsset } from "@/gl/art/heroAsset";
import { useDisposeOnUnmount } from "@/gl/dispose";
import { createLampLightUniforms, withLampLight } from "./boardArt";

const HALO_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const HALO_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = pow(1.0 - smoothstep(0.0, 1.0, d), 2.0);
    gl_FragColor = vec4(uColor, a * uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
// Same colour and peak opacity as the old flat plane; module-scope uniforms hold no GPU resources.
const haloUniforms = { uColor: { value: new THREE.Color("#F4F0FA") }, uOpacity: { value: 0.35 } };
const artHaloUniforms = { uColor: { value: new THREE.Color("#ffc47a") }, uOpacity: { value: 0.16 } };

/** Group-local origin of the finale (world y offset 1.8). */
const FINALE_Y = 1.8;
const ALTAR_TOP = -1.05;
/** Resting glow of the medallion and its ring, and what the finale raises them and the light to. */
const GLOW = { emblem: 0.25, ring: 0.2, flare: 0.45, light: 4.6 };
/** The ?cinematic=0 rollback scene. */
const LEGACY_GLOW = { emblem: 0.25, ring: 0.35, flare: 0.95, light: 6.5 };
const ALTAR_LAMPS: [number, number, number][] = [
  [-1.72, ALTAR_TOP, 0.62],
  [1.72, ALTAR_TOP, 0.62],
];

/** Sanctum masonry: back wall, niche pilasters, lintel and cornice, three-step altar. One draw. */
function createSanctumStone() {
  const parts: Part[] = [
    { geometry: chamferedBox(7.6, 5.4, 0.5, 0.03), position: [0, 0.6, -0.78] },
    { geometry: chamferedBox(0.36, 3.5, 0.32, 0.03), position: [-2.0, 0.05, -0.42] },
    { geometry: chamferedBox(0.36, 3.5, 0.32, 0.03), position: [2.0, 0.05, -0.42] },
    { geometry: chamferedBox(0.52, 0.16, 0.42, 0.025), position: [-2.0, 1.86, -0.4] },
    { geometry: chamferedBox(0.52, 0.16, 0.42, 0.025), position: [2.0, 1.86, -0.4] },
    { geometry: chamferedBox(4.6, 0.3, 0.46, 0.035), position: [0, 2.09, -0.38] },
    { geometry: chamferedBox(4.9, 0.14, 0.58, 0.03), position: [0, 2.31, -0.34] },
    { geometry: chamferedBox(4.3, 0.32, 1.9, 0.035), position: [0, -1.64, 0.3] },
    { geometry: chamferedBox(4.38, 0.07, 1.98, 0.02), position: [0, -1.47, 0.3] },
    { geometry: chamferedBox(3.8, 0.24, 1.6, 0.03), position: [0, -1.31, 0.28] },
    { geometry: chamferedBox(3.4, 0.08, 1.42, 0.02), position: [0, ALTAR_TOP - 0.04, 0.26] },
  ];
  return bakeVertexAO(mergeParts(parts), {
    ground: { y: -1.8, height: 0.4, strength: 0.7 },
    bands: [
      { y: -1.48, width: 0.05, strength: 0.6 },
      { y: -1.19, width: 0.05, strength: 0.6 },
      { y: 1.94, width: 0.08, strength: 0.7 },
    ],
    smooth: 2,
  });
}

/**
 * Art-pass sanctum: a lit sacred object rather than a disc. Draws: stone 1, aureole 1,
 * medallion 1 (both from scripts/blender/board_sanctum.py), halo 1, lamp bodies 1, lamp flames 1.
 */
function SanctumArt({
  emblemMeshRef,
  ringMeshRef,
  backLightRef,
}: {
  emblemMeshRef: RefObject<THREE.Mesh | null>;
  ringMeshRef: RefObject<THREE.Mesh | null>;
  backLightRef: RefObject<THREE.PointLight | null>;
}) {
  const kit = useHeroAsset("/models/board/sanctum.glb", ["medallion", "aureole"]);
  const assets = useMemo(() => {
    // The altar lamps light the stone and metal around them (fake light, world space).
    const lampLight = createLampLightUniforms(
      ALTAR_LAMPS.map(([x, y, z]) => [x, y + FINALE_Y + 0.92, z] as Vec3),
      { intensity: 2.2, range: 5 }
    );
    const stone = withLampLight(createSurfaceMaterial("stone", { color: "#5a4030" }, { cavity: true, grimeTo: 1.4 }), lampLight);
    // Struck gold: the baked colour map also drives the glow, so the finale flare lifts the
    // relief instead of washing it flat.
    const metal = (emissiveIntensity: number) => {
      const m = kit.medallion.material.clone();
      m.emissive.set("#ffb75a");
      m.emissiveMap = m.map;
      m.emissiveIntensity = emissiveIntensity;
      return withLampLight(m, lampLight);
    };
    const bronze = metal(GLOW.ring);
    const gold = metal(GLOW.emblem);
    return {
      lampLight,
      stone,
      bronze,
      gold,
      stoneGeo: createSanctumStone(),
    };
  }, [kit]);
  useDisposeOnUnmount(assets.stone, assets.bronze, assets.gold, assets.stoneGeo);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;
    assets.lampLight.uLampTime.value = clock.elapsedTime;
    assets.lampLight.uLampIntensity.value = 2.2 * lampLevel(boardProgress());
  });

  return (
    <group position={[0, FINALE_Y, 0]}>
      <mesh geometry={assets.stoneGeo} material={assets.stone} receiveShadow />
      <mesh ref={ringMeshRef} geometry={kit.aureole.geometry} material={assets.bronze} position={[0, 0.3, 0]} />
      <mesh ref={emblemMeshRef} geometry={kit.medallion.geometry} material={assets.gold} position={[0, 0.3, -0.06]} />
      <mesh position={[0, 0.3, -0.45]}>
        <planeGeometry args={[4.6, 4.6]} />
        <shaderMaterial
          vertexShader={HALO_VERT}
          fragmentShader={HALO_FRAG}
          uniforms={artHaloUniforms}
          transparent={true}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <FinaleLamps positions={ALTAR_LAMPS} />
      <pointLight ref={backLightRef} position={[0, 0.9, 1.6]} color="#FFCC66" intensity={3.5} distance={9.0} decay={2.0} />
    </group>
  );
}

interface EmblemFinaleProps {
  scrollProgress: RefObject<number>;
  onFinaleTriggered?: () => void;
}

/**
 * §7: Finale — Chola Tiger Emblem Bloom & Golden Crossfade
 * - The sacred royal tiger emblem sits at the climax of the corridor (z = 0.0).
 * - Sits on bloom layer (layers.enable(1)) as designated bloom source.
 * - At p >= 0.98, ramps emissive from 1.0 -> 3.5, triggering the golden dissolve into DOM roster.
 */
export function EmblemFinale({ scrollProgress, onFinaleTriggered }: EmblemFinaleProps) {
  const emblemMeshRef = useRef<THREE.Mesh>(null);
  const ringMeshRef = useRef<THREE.Mesh>(null);
  const backLightRef = useRef<THREE.PointLight>(null);
  const hasFiredRef = useRef(false);
  const [cinematic] = useState(() => isHeroCinematicEnabled("board"));
  const glow = cinematic ? GLOW : LEGACY_GLOW;

  useEffect(() => {
    if (emblemMeshRef.current) {
      emblemMeshRef.current.layers.enable(1);
    }
    if (ringMeshRef.current) {
      ringMeshRef.current.layers.enable(1);
    }
  }, []);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;
    const p = scrollProgress.current;

    // Check trigger threshold (§7: at p=1.0)
    if (p >= 0.98 && !hasFiredRef.current) {
      hasFiredRef.current = true;
      useBoardHeroStore.getState().setFinaleFired(true);

      if (emblemMeshRef.current && ringMeshRef.current && backLightRef.current) {
        const mat = emblemMeshRef.current.material as THREE.MeshStandardMaterial;
        const ringMat = ringMeshRef.current.material as THREE.MeshStandardMaterial;
        const light = backLightRef.current;

        // Refined warm golden bloom: emissive gently elevates from 0.4 -> 0.95
        gsap.to(mat, {
          emissiveIntensity: glow.flare,
          duration: 0.35,
          ease: "power2.out",
        });
        gsap.to(ringMat, {
          emissiveIntensity: glow.flare,
          duration: 0.35,
          ease: "power2.out",
        });
        gsap.to(light, {
          intensity: glow.light,
          duration: 0.35,
          ease: "power2.out",
          onComplete: () => {
            if (onFinaleTriggered) {
              onFinaleTriggered();
            }
          },
        });
      } else if (onFinaleTriggered) {
        onFinaleTriggered();
      }
    } else if (p < 0.96 && hasFiredRef.current) {
      // Reset when user scrolls back up into corridor
      hasFiredRef.current = false;
      useBoardHeroStore.getState().setFinaleFired(false);

      if (emblemMeshRef.current && ringMeshRef.current && backLightRef.current) {
        const mat = emblemMeshRef.current.material as THREE.MeshStandardMaterial;
        const ringMat = ringMeshRef.current.material as THREE.MeshStandardMaterial;
        gsap.killTweensOf([mat, ringMat, backLightRef.current]);
        mat.emissiveIntensity = glow.emblem;
        ringMat.emissiveIntensity = glow.ring;
        backLightRef.current.intensity = 3.5;
      }
    }
  });

  if (cinematic) {
    return <SanctumArt emblemMeshRef={emblemMeshRef} ringMeshRef={ringMeshRef} backLightRef={backLightRef} />;
  }

  return (
    <group position={[0, 1.8, 0]}>
      {/* ========================================================================= */}
      {/* 1. CHOLA SANCTUM DAIS & STONE ARCHWAY RECESS                              */}
      {/* ========================================================================= */}
      {/* Back Wall of Sanctum */}
      <mesh position={[0, 0.4, -0.6]} receiveShadow>
        <boxGeometry args={[5.2, 5.0, 0.4]} />
        <meshStandardMaterial color="#21150e" roughness={0.92} metalness={0.15} />
      </mesh>

      {/* Raised Ceremonial Altar Plinth */}
      <mesh position={[0, -1.5, 0.2]} receiveShadow>
        <boxGeometry args={[3.8, 0.6, 1.4]} />
        <meshStandardMaterial color="#38251a" roughness={0.85} metalness={0.25} />
      </mesh>
      <mesh position={[0, -1.1, 0.2]} receiveShadow>
        <boxGeometry args={[3.2, 0.2, 1.2]} />
        <meshStandardMaterial color="#4a3324" roughness={0.8} metalness={0.3} />
      </mesh>

      {/* Flanking Sanctum Brass Lamps */}
      <OilLamp position={[-1.6, -0.8, 0.5]} isRealLight={true} phaseOffset={0.7} />
      <OilLamp position={[1.6, -0.8, 0.5]} isRealLight={true} phaseOffset={2.4} />

      {/* ========================================================================= */}
      {/* 2. CHOLA TIGER EMBLEM MEDALLION & ARCHITECTURAL TORANA                   */}
      {/* ========================================================================= */}
      {/* Heavy Embossed Bronze Disc */}
      <mesh position={[0, 0.3, -0.1]}>
        <cylinderGeometry args={[1.35, 1.35, 0.12, 32]} />
        <meshStandardMaterial color="#2d1d11" roughness={0.7} metalness={0.8} />
      </mesh>

      {/* Brushed 24K Gold Aureole Ring */}
      <mesh ref={ringMeshRef} position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.3, 0.08, 16, 48]} />
        <meshStandardMaterial
          color="#A6F0CF"
          emissive="#523B0F"
          emissiveIntensity={0.35}
          roughness={0.22}
          metalness={0.92}
        />
      </mesh>

      {/* Imperial Tiger Emblem Face Disc */}
      <mesh ref={emblemMeshRef} position={[0, 0.3, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.22, 1.22, 0.04, 32]} />
        <meshStandardMaterial
          color="#A6F0CF"
          emissive="#523B0F"
          emissiveIntensity={0.25}
          roughness={0.26}
          metalness={0.94}
        />
      </mesh>

      {/* Backlit Golden Morning Bloom halo for Smooth Page Melt. Radial falloff: the
          previous flat additive plane read as a pale square card behind the emblem. */}
      <mesh position={[0, 0.3, -0.2]}>
        <planeGeometry args={[4.2, 4.2]} />
        <shaderMaterial
          vertexShader={HALO_VERT}
          fragmentShader={HALO_FRAG}
          uniforms={haloUniforms}
          transparent={true}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Warm Golden Key Light */}
      <pointLight
        ref={backLightRef}
        position={[0, 0.4, 0.4]}
        color="#FFCC44"
        intensity={3.5}
        distance={12.0}
        decay={2.0}
      />
    </group>
  );
}
