// src/gl/art/StudioRig.tsx
"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { BakedEnvironment } from "@/gl/BakedEnvironment";
import type { Vec3 } from "@/gl/art/geometry";

export interface StudioStrip {
  position: Vec3;
  /** Width and height of the strip. */
  size: [number, number];
  color: string;
  intensity: number;
}

interface StudioRigProps {
  strips: StudioStrip[];
  /** Dim surround, so metal between the strips mirrors a room and not a void. */
  ambient: string;
  /** How far reflections turn at the pointer's edge of travel, in radians. 0 keeps them still. */
  drift?: number;
  /** Strength on everything without its own setting (see useStudioReflections). */
  intensity?: number;
}

/**
 * Reflection studio for metal, stone and glass: long strips baked once into the PMREM
 * environment. The strips then turn slightly with the pointer, so highlights slide along
 * bevels. That is a rotation uniform: nothing is re-baked.
 */
export function StudioRig({ strips, ambient, drift = 0.35, intensity = 1 }: StudioRigProps) {
  const turn = useRef({ x: 0, y: 0 });
  useFrame(({ scene, pointer }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;
    scene.environmentIntensity = intensity;
    const t = turn.current;
    t.x = THREE.MathUtils.damp(t.x, pointer.y * drift * 0.4, 3.2, dt);
    t.y = THREE.MathUtils.damp(t.y, pointer.x * drift, 3.2, dt);
    scene.environmentRotation.set(t.x, t.y, 0);
  });
  return (
    <BakedEnvironment>
      <mesh scale={50}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial color={ambient} side={THREE.BackSide} toneMapped={false} />
      </mesh>
      {strips.map((s, i) => (
        <Lightformer key={i} form="rect" position={s.position} scale={[...s.size, 1]} color={s.color} intensity={s.intensity} target={[0, 0, 0]} />
      ))}
    </BakedEnvironment>
  );
}

/**
 * Gives one material its own reflection strength. three applies scene.environmentIntensity to
 * every material that inherits scene.environment, so the hero metal has to hold the map itself.
 */
export function useStudioReflections(material: THREE.MeshStandardMaterial, intensity: number) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    material.envMapIntensity = intensity;
    material.envMapRotation = scene.environmentRotation; // shared, so it follows the drift
  }, [material, intensity, scene]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0 || material.envMap === scene.environment) return;
    material.envMap = scene.environment;
    material.needsUpdate = true;
  });
}
