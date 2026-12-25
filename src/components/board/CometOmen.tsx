"use client";

// The comet omen of Ponniyin Selvan, told with light alone: halfway down the hall a pale light
// rakes across the colonnade once, the oil lamps shrink from it, then burn higher for the tiger.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { HazeLayer } from "@/gl/art/Atmosphere";
import { useBoardHeroStore } from "@/store/boardHeroStore";

const FROM = 0.36;
const TO = 0.66;
const { smoothstep, lerp } = THREE.MathUtils;

/** Strength of the comet's light at scroll `p`: 0 outside its pass, 1 at the middle. */
export function cometLevel(p: number) {
  const mid = (FROM + TO) / 2;
  return smoothstep(p, FROM, mid) * (1 - smoothstep(p, mid, TO));
}

/** Oil lamps against their usual brightness: dip under the comet, flare for the emblem. */
export function lampLevel(p: number) {
  return 1 - 0.55 * cometLevel(p) + 0.35 * smoothstep(p, 0.72, 0.92);
}

export const boardProgress = () => useBoardHeroStore.getState().scrollProgress;
const air = () => cometLevel(boardProgress());

export function CometOmen() {
  const light = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0 || !light.current) return;
    const p = boardProgress();
    // Crosses from the left openings to the right ones, always a little ahead of the lens.
    const t = THREE.MathUtils.clamp((p - FROM) / (TO - FROM), 0, 1);
    const z = camera.position.z - 6;
    target.position.set(0, 0.8, z);
    target.updateMatrixWorld();
    light.current.position.set(lerp(-9, 9, t), 5.2, z + lerp(-5, 3, t));
    light.current.intensity = 5 * cometLevel(p);
  });

  return (
    <>
      <primitive object={target} />
      {/* Never hidden: a changing light count would recompile the hall mid-scroll. */}
      <directionalLight ref={light} target={target} color="#b9d2ff" intensity={0} />
      <HazeLayer position={[0, 2.0, 8]} size={[7, 4.6]} color="#a9c4f0" intensity={0.24} level={air} />
    </>
  );
}
