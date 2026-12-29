"use client";

import React, { Suspense, useState, useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PerspectiveCamera, Environment } from "@react-three/drei";
import { createBespokeEnvironmentTexture } from "@/components/shared/createCustomEnvironment";
import { StudioRig, type StudioStrip } from "@/gl/art/StudioRig";
import { SceneView as View } from "@/components/canvas/SceneView";
import { CraneCameraRig } from "./CraneCameraRig";
import { CorridorTreadmill } from "./CorridorTreadmill";
import { EmblemFinale } from "./EmblemFinale";
import { useBoardHeroStore } from "@/store/boardHeroStore";
import { CholaCrown3D } from "./CholaCrown3D";
import { CholaCrownArt } from "./CholaCrownArt";
import { DustMotes, HazeLayer } from "@/gl/art/Atmosphere";
import { Terminal } from "lucide-react";
import { SceneHold, useWarmup } from "@/components/gl/useWarmup";
import { HeroPosterCover } from "@/components/gl/HeroPosterCover";
import { useBootStore } from "@/engine/bootStore";

import { isHeroCinematicEnabled } from "@/config/heroCinematicFlags";
import { useRenderMode } from "@/components/providers/useRenderMode";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * What the gold mirrors: two tall lamp-warm strips toward the camera, an overhead softbox, a
 * violet pair behind for the kicker edge, and the lit floor below.
 */
const DARBAR_STRIPS: StudioStrip[] = [
  { position: [-7, 3, 5], size: [2.6, 11], color: "#ffc27a", intensity: 10 },
  { position: [8, 2.5, 3], size: [1.6, 10], color: "#ffd9a8", intensity: 8 },
  { position: [0, 9, 1], size: [9, 4], color: "#ffd6a0", intensity: 5 },
  { position: [0, 4, 9], size: [6, 3], color: "#ffcf94", intensity: 4 },
  { position: [-6, 2, -8], size: [0.8, 8], color: "#7d68ff", intensity: 1.2 },
  { position: [6, 3, -8], size: [0.6, 8], color: "#a07cff", intensity: 1 },
  { position: [0, -7, 5], size: [14, 7], color: "#d98a48", intensity: 3 },
];

/** Painted reflections of the ?cinematic=0 rollback scene. */
function LegacyEnvironment() {
  const map = React.useMemo(() => createBespokeEnvironmentTexture("chola-darbar"), []);
  useEffect(() => () => map?.dispose(), [map]);
  return map && <Environment map={map} background={false} />;
}

function BoardSceneWarmup() {
  useWarmup("board-corridor");
  return null;
}

import { CometOmen } from "./CometOmen";
import { HeroHoldShade, HeroRunwayMarker } from "@/components/canvas/HeroHold";

interface BoardHeroCanvasProps {
  onFinaleComplete?: () => void;
  bezel?: React.ReactNode;
}

export function BoardHeroCanvas({ onFinaleComplete, bezel }: BoardHeroCanvasProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const goldOverlayRef = useRef<HTMLDivElement>(null);
  const staticPosterRef = useRef<HTMLImageElement>(null);
  const [isCinematic] = useState(() => isHeroCinematicEnabled("board"));
  // One quality source; Tier C / Lite / reduced motion render the static poster (no canvas).
  const { mode, qualityLevel } = useRenderMode();
  const [sceneFailed, setSceneFailed] = useState(false);
  const reducedMotion = mode === "static" || sceneFailed;

  useEffect(() => {
    if (reducedMotion && staticPosterRef.current && staticPosterRef.current.complete && staticPosterRef.current.naturalWidth > 0) {
      useBootStore.getState().markReady("board-corridor");
    }
  }, [reducedMotion]);

  const [debugActive] = useState(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("debug") === "1";
    }
    return false;
  });
  const localProgress = useRef(reducedMotion ? 1.0 : 0);


  // Sync debugMode (frame requests + offscreen culling are owned by SceneView).
  useEffect(() => {
    useBoardHeroStore.getState().setDebugMode(debugActive);
    return () => useBoardHeroStore.getState().setDebugMode(false);
  }, [debugActive]);

  // §6: GSAP ScrollTrigger Sticky Runway (260svh runway, CSS sticky pins the 100svh viewport cleanly on iOS)
  useEffect(() => {
    if (reducedMotion || !sectionRef.current) {
      if (reducedMotion) localProgress.current = 1;
      return;
    }

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: markerRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        invalidateOnRefresh: true,
        fastScrollEnd: true,
        onUpdate: (self) => {
          const p = self.progress;
          localProgress.current = p;
          if (debugActive) useBoardHeroStore.getState().setScrollProgress(p);

          // If user scrolls back up into corridor, smoothly restore canvas opacity & reset gold flash
          if (p < 0.96) {
            if (goldOverlayRef.current) {
              gsap.killTweensOf(goldOverlayRef.current);
              gsap.to(goldOverlayRef.current, { opacity: 0, duration: 0.2, overwrite: "auto" });
            }
            if (canvasContainerRef.current) {
              gsap.killTweensOf(canvasContainerRef.current);
              gsap.to(canvasContainerRef.current, { opacity: 1, duration: 0.2, overwrite: "auto" });
            }
          }
        },
      });
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, [reducedMotion, debugActive]);

  // Handle Finale
  const handleFinaleTriggered = () => {
    if (onFinaleComplete) {
      onFinaleComplete();
    }
  };

  return (
    <div
      ref={sectionRef}
      className={`hero-runway hero-runway-fixed relative w-full ${
        reducedMotion ? "h-[85svh]" : "hero-hold [--story:260svh]"
      } overflow-visible bg-transparent`}
      style={{ "--runway": reducedMotion ? "85svh" : "100svh", "--still": "85svh" } as React.CSSProperties}
    >
      {!reducedMotion && <HeroRunwayMarker ref={markerRef} />}
      <div
        ref={canvasContainerRef}
        className={`${
          reducedMotion ? "relative h-full" : "sticky top-0 h-[100svh]"
        } w-full overflow-hidden flex flex-col justify-between`}
      >
        {/* ========================================================================= */}
        {/* R3F 3D VIEWPORT WITH PHYSICAL CAMERA & ATMOSPHERE (Clean Cinematic Scene) */}
        {/* ========================================================================= */}
        <div className="relative flex-1 w-full h-full">
          {reducedMotion ? (
            // PRD §5: reduced motion = static throne-room snapshot at the crown reveal.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={staticPosterRef}
              src="/board/board-hero-poster.webp"
              alt="Chola Darbar (சோழர் அவை): a lamp-lit granite colonnade hung with silk banners of the executive committee, a jewelled gold Chola crown on a lotus pedestal in the foreground"
              className="absolute inset-0 h-full w-full object-cover"
              width={1600}
              height={900}
              decoding="async"
              onLoad={() => useBootStore.getState().markReady("board-corridor")}
              onError={() => useBootStore.getState().markReady("board-corridor")}
            />
          ) : (
          <View
            className="w-full h-full pointer-events-auto"
            index={2}
            grade={{ hero: "board", profile: "darbar-torch" }}
            onSceneError={() => setSceneFailed(true)}
          >
            <SceneHold />
            <PerspectiveCamera makeDefault position={[0, 2.22, 30]} fov={32} near={0.05} far={100} />
            <color attach="background" args={["#120A06"]} />
            {/* World-Space FogExp2 per §2 & §5 Table */}
            <fogExp2 attach="fog" args={["#1C120A", 0.045]} />

            {isCinematic ? <StudioRig strips={DARBAR_STRIPS} ambient="#1d1009" intensity={0.5} /> : <LegacyEnvironment />}

            {isCinematic ? (
              <>
                {/* Light hierarchy: lamp pools (fake + two real lights, CorridorTreadmill) are the
                    key; a faint cool fill keeps the shadows from going flat black; one warm spot
                    from above picks out the crown. */}
                <hemisphereLight args={["#7677b2", "#5a3820", 0.28]} userData={{ gradeRole: "fill" }} />
                <spotLight
                  position={[0.5, 6.2, 25.4]}
                  target-position={[0, 0.55, 23.5]}
                  angle={0.2}
                  penumbra={0.7}
                  intensity={30}
                  color="#ffc890"
                  castShadow
                  shadow-mapSize-width={512}
                  shadow-mapSize-height={512}
                  shadow-bias={-0.0002}
                  shadow-normalBias={0.02}
                  userData={{ gradeRole: "key" }}
                />
                <CometOmen />
                {/* Air: haze sheets at three depths separate the colonnade into planes. */}
                <HazeLayer position={[0, 1.3, 21.5]} size={[5, 3]} color="#c98a52" intensity={0.05} />
                <HazeLayer position={[0, 1.6, 15]} size={[7, 4]} color="#c08850" intensity={0.055} />
                <HazeLayer position={[0, 1.8, 10]} size={[7, 4.4]} color="#c08850" intensity={0.06} />
                <HazeLayer position={[0, 1.9, 6.5]} size={[7, 4.8]} color="#d0925a" intensity={0.07} />
                <HazeLayer position={[0, 2.0, 4.2]} size={[7, 5]} color="#e0a060" intensity={0.075} />
                <HazeLayer position={[0, 2.2, 1.6]} size={[6, 4.4]} color="#ffb870" intensity={0.05} />
                <DustMotes
                  position={[0, 2.0, 15]}
                  size={[3.6, 3.6, 30]}
                  count={qualityLevel === 0 && mode === "A" ? 520 : 260}
                  color="#ffd2a0"
                  intensity={0.5}
                  pointSize={30}
                  drift={[0.01, 0.02, 0.0]}
                />
                {/* Embers: fewer, larger, warmer, rising from the lamps' height. */}
                <DustMotes
                  position={[0, 2.2, 15]}
                  size={[3.4, 3.2, 30]}
                  count={qualityLevel === 0 && mode === "A" ? 140 : 70}
                  color="#ffb066"
                  intensity={0.75}
                  pointSize={34}
                  drift={[0.0, 0.11, 0.0]}
                  seed={21}
                />
              </>
            ) : (
              <>
                <ambientLight intensity={0.45} color="#40281b" />
                <directionalLight
                  position={[0, 8, 10]}
                  intensity={1.2}
                  color="#A6F0CF"
                  castShadow
                  shadow-mapSize-width={512}
                  shadow-mapSize-height={512}
                />
              </>
            )}

            {/* Shadows update every frame: the instanced colonnade makes the shadow pass a
                handful of draws, and the swaying tapestries need live shadows (BakeShadows
                froze them). */}

            {/* Crane Camera Rig with spring-lag inertia (§6) */}
            <CraneCameraRig scrollProgress={localProgress} reducedMotion={reducedMotion} />

            {/* Floating Imperial Chola Crown placed lower near stone floor so camera glides above it (z = 23.5) */}
            {/* One boundary: the hall, crown and finale appear together, and only then is the
                scene warmed up and marked ready. */}
            <Suspense fallback={null}>
            {isCinematic ? (
              <CholaCrownArt position={[0, 0.65, 23.5]} scale={0.88} />
            ) : (
              <CholaCrown3D position={[0, 0.65, 23.5]} scale={0.88} />
            )}

            {/* 3D Modular Corridor Treadmill (§3) */}
            <CorridorTreadmill />

            {/* Chola Imperial Tiger Emblem Finale at z = 0 (§7) */}
            <EmblemFinale
              scrollProgress={localProgress}
              onFinaleTriggered={handleFinaleTriggered}
            />
            <BoardSceneWarmup />
            </Suspense>
          </View>
          )}
          {!reducedMotion && <HeroPosterCover sceneId="board-corridor" src="/board/board-hero-poster.webp" />}

          {/* Optical Post-Processing: CSS Vignette Overlay (§1, Spike S3) */}
          <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(20,10,5,0.45)_100%)]" />

          {/* Bottom Vignette Gradient to dissolve floor into DOM */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#120A06] via-[#120A06]/35 to-transparent z-10" />
        </div>

        {/* ========================================================================= */}
        {/* 3. ?debug=1 ENGINEERING HUD (§9 Verification)                             */}
        {/* ========================================================================= */}
        {debugActive && <BoardDiagnostics />}

        {/* ========================================================================= */}
        {/* 4. ACCESSIBILITY (A11y) SCREEN READER SHADOW DOM (§9)                     */}
        {/* ========================================================================= */}
        <div className="sr-only" aria-live="polite">
          <h2>Ponniyin Selvan Chola Darbar — Executive Board Colonnade</h2>
          <p>
            A stone mandapam corridor honoring the executive committee officers of Ohio State Tamil Sangam.
            Scroll advances down the grand hall toward the royal Chola tiger emblem, leading directly to the
            committee roster below.
          </p>
        </div>
        {!reducedMotion && <HeroHoldShade />}
      </div>
      <div className="absolute inset-x-0 bottom-0 z-20">{bezel}</div>
    </div>
  );
}

function BoardDiagnostics() {
  // Store diagnostics for ?debug=1 HUD
  const scrollProgress = useBoardHeroStore((s) => s.scrollProgress);
  const cameraZ = useBoardHeroStore((s) => s.cameraZ);
  const fogDensity = useBoardHeroStore((s) => s.fogDensity);
  const recycledCount = useBoardHeroStore((s) => s.recycledCount);
  const activeRealLights = useBoardHeroStore((s) => s.activeRealLights);
  const finaleFired = useBoardHeroStore((s) => s.finaleFired);
  const fps = useBoardHeroStore((s) => s.fps);

  return (
  <div className="absolute top-24 left-6 z-30 p-3 rounded-none bg-[#140b06]/92 border border-[#A6F0CF]/35 backdrop-blur-md font-mono text-xs text-[#fef3c7] shadow-[4px_4px_0px_#250d38] flex flex-col gap-1.5 pointer-events-none">
    <div className="flex items-center gap-2 pb-1 border-b border-[#3d2714] text-[#A6F0CF] font-bold">
      <Terminal className="w-3.5 h-3.5" />
      <span>CHOLA DARBAR CINEMATIC CRANE HUD</span>
    </div>
    <div className="flex items-center justify-between gap-4">
      <span className="text-[#a89078]">Scroll Progress (p):</span>
      <span className="font-bold text-[#38bdf8]">{scrollProgress.toFixed(3)}</span>
    </div>
    <div className="flex items-center justify-between gap-4">
      <span className="text-[#a89078]">Camera Position Z:</span>
      <span className="font-bold text-[#e0b968]">{cameraZ.toFixed(2)}m</span>
    </div>
    <div className="flex items-center justify-between gap-4">
      <span className="text-[#a89078]">FogExp2 Density:</span>
      <span className="font-bold text-emerald-400">{fogDensity.toFixed(4)}</span>
    </div>
    <div className="flex items-center justify-between gap-4">
      <span className="text-[#a89078]">Treadmill Recycles:</span>
      <span className="font-bold text-amber-400">{recycledCount}</span>
    </div>
    <div className="flex items-center justify-between gap-4">
      <span className="text-[#a89078]">Active Real Lights:</span>
      <span className="font-bold text-amber-300">{activeRealLights} / 3</span>
    </div>
    <div className="flex items-center justify-between gap-4">
      <span className="text-[#a89078]">Finale Fired:</span>
      <span
        className={`font-bold uppercase ${
          finaleFired ? "text-emerald-400" : "text-[#a89078]/70"
        }`}
      >
        {finaleFired ? "TRUE" : "FALSE"}
      </span>
    </div>
    <div className="flex items-center justify-between gap-4 pt-1 border-t border-[#3d2714]">
      <span className="text-[#a89078]">Render FPS:</span>
      <span className="font-bold text-emerald-400">{fps}</span>
    </div>
  </div>
  );
}
