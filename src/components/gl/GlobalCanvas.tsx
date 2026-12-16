"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { View } from "@react-three/drei";
import * as THREE from "three";
import { useTier } from "@/components/providers/TierProvider";
import { useLiteMode } from "@/context/LiteModeContext";
import { registerRenderer, unregisterRenderer } from "@/engine/renderer";
import { SceneRegistrar } from "@/director/wireframe";
import { dprCapFor, qualityGovernor, type QualityLevel } from "@/engine/qualityGovernor";

const serverLevel = (): QualityLevel => 0;

/** Adaptive quality level 2 caps device pixel ratio at 1.25 (src/engine/qualityGovernor.ts). */
function DprGovernor({ tierCap }: { tierCap: number }) {
  const setDpr = useThree((s) => s.setDpr);
  const level = useSyncExternalStore(qualityGovernor.subscribe, qualityGovernor.getLevel, serverLevel);
  useEffect(() => {
    const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
    const maxTier = isMobile ? Math.min(1.5, tierCap) : tierCap;
    const cap = dprCapFor(level, maxTier);
    setDpr([1, cap]);
  }, [level, tierCap, setDpr]);
  return null;
}

/**
 * Yields one animation frame after mount so React hydration finishes first,
 * allowing WebGL context creation and shader compilation to run immediately
 * behind the loading curtain rather than stalling until after the curtain lifts.
 */
function useAfterHydration(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return ready;
}

function RendererBridge() {
  const { gl, advance, clock } = useThree();
  useEffect(() => {
    registerRenderer(gl, advance, clock);
    return unregisterRenderer;
  }, [gl, advance, clock]);
  // Drei renders each portal at priority 2 with autoClear disabled.
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;
    gl.setScissorTest(false);
    gl.setClearColor(0, 0);
    gl.clear();
  }, 1);
  return null;
}

/**
 * GlobalCanvas (§3.1)
 * Exactly ONE persistent WebGL canvas mounted at the application root.
 * - frameloop="never": rendered strictly via masterTick -> advance() (§4.2)
 * - eventSource bound to #app-root so DOM children receive R3F pointer events (§3.2)
 * - View.Port renders all active Drei <View> scene viewports across routes
 * - Tier C (Lite) renders nothing
 * - Mounts only after LCP (sangam-motion: WebGL init deferred until after LCP)
 */
export function GlobalCanvas() {
  const tier = useTier();
  const { isLiteMode } = useLiteMode();
  const [source, setSource] = useState<HTMLElement | null>(null);
  const afterHydration = useAfterHydration();
  const tierCap = tier === "A" ? 1.75 : 1.5;

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      setSource(document.getElementById("app-root") ?? document.body);
    });
    return () => cancelAnimationFrame(frameId);
  }, []);

  if (!source || !afterHydration || tier === "C" || isLiteMode) {
    return null; // Lite: no canvas at all (§2, §3.1)
  }

  return (
    <div id="gl-root" aria-hidden="true" className="fixed top-0 left-0 w-full h-[100lvh] pointer-events-none z-[1] bg-transparent">
      <Canvas
        eventSource={source}
        eventPrefix="client"
        frameloop="never"
        shadows="percentage"
        dpr={[1, tierCap]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        style={{ width: "100%", height: "100%" }}
        onCreated={({ gl }) => {
          gl.setClearAlpha(0);
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFShadowMap;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <RendererBridge />
        <DprGovernor tierCap={tierCap} />
        <SceneRegistrar />
        <View.Port />
      </Canvas>
    </div>
  );
}
export default GlobalCanvas;
