"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

const INTENSITY = 16;

/**
 * A lantern-warm light on the visitor's side of the gate that follows the cursor. It casts no
 * shadow, so the gate's shadow map is never redrawn for it. Fine pointers only: touch screens
 * get no extra light at all, and it stays dark until the cursor first moves.
 */
export function CursorGlow() {
  const [enabled] = useState(() => window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches);
  const light = useRef<THREE.PointLight>(null);
  const cursor = useRef({ x: 0, y: 0, moved: false });

  useEffect(() => {
    if (!enabled) return;
    const onMove = (e: PointerEvent) => {
      cursor.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      cursor.current.y = 1 - (e.clientY / window.innerHeight) * 2;
      cursor.current.moved = true;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [enabled]);

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05);
    const l = light.current;
    if (dt <= 0 || !l) return;
    const ease = 1 - Math.exp(-5 * dt);
    const { x, y, moved } = cursor.current;
    l.position.x += (camera.position.x + x * 3.4 - l.position.x) * ease;
    l.position.y += (Math.max(0.7, camera.position.y + y * 1.8) - l.position.y) * ease;
    // Rides ahead of the camera, so it reaches the gate first and then the path beyond it.
    l.position.z = camera.position.z - 6.5;
    l.intensity += ((moved ? INTENSITY : 0) - l.intensity) * ease;
  });

  if (!enabled) return null;
  return <pointLight ref={light} name="join-cursor-glow" color="#ffb666" intensity={0} distance={10} decay={2} position={[0, 2.4, 5.7]} />;
}
