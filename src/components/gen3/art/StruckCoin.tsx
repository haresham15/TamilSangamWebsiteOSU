"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useHeroAsset } from "@/gl/art/heroAsset";
import { withEdgeLight } from "@/gl/art/surface";
import { useDisposeOnUnmount } from "@/gl/dispose";
import { createHeroKineticsTracker } from "@/lib/heroKinetics";
import type { Vec3 } from "@/gl/art/geometry";
import { getScrollProgress } from "../useScrollCinematic";

/** The struck gold Sangam coin turning over the stage (scripts/blender/events_coin.py). */
export function StruckCoin({ position, radius }: { position: Vec3; radius: number }) {
  const { coin } = useHeroAsset("/models/events/coin.glb", ["coin"]);
  const ref = useRef<THREE.Mesh>(null);
  const kinetics = useRef(createHeroKineticsTracker(6.0, 4.2, 3.5));
  const elapsed = useRef(0);

  const material = useMemo(() => {
    const m = coin.material.clone();
    m.envMapIntensity = 2;
    // The baked colour doubles as a low glow: the raised letters are the brightest metal on the
    // map, so the name stays readable while the coin is edge-on to its key light.
    m.emissive.set("#ffc970");
    m.emissiveMap = m.map;
    m.emissiveIntensity = 1.1;
    return withEdgeLight(m, { rimColor: "#ffdf9c", rimStrength: 0.6, rimPower: 3 });
  }, [coin]);
  useDisposeOnUnmount(material);

  useFrame(({ pointer }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0 || !ref.current) return;
    const t = (elapsed.current += dt);
    const k = kinetics.current.update(getScrollProgress(), pointer, dt);
    // Two sines out of step, so the hover never visibly loops.
    ref.current.position.y = position[1] + Math.sin(t * 1.3) * 0.028 + Math.sin(t * 2.17 + 0.8) * 0.012;
    ref.current.rotation.y += dt * 0.45 + k.smoothVelocity * 0.08;
    ref.current.rotation.x = Math.sin(t * 0.8) * 0.04 + k.velocityPitch * 0.3 - k.smoothPointerY * 0.10;
    ref.current.rotation.z = -k.smoothPointerX * 0.07;
  });

  return <mesh ref={ref} geometry={coin.geometry} material={material} position={position} scale={radius} receiveShadow />;
}
