"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { useBootStore } from "@/engine/bootStore";
import { HERO_SCENE_BG } from "./heroColors";

/**
 * Static Kolam Fallback Component (§PRD 10)
 * Shown when WebGL is unavailable, Lite Mode is on, or the user prefers reduced motion:
 * a rendered still of the cinematic scene (rice-powder kolam and the brass "அ" on the
 * threshold stone), so the static page keeps the same look without loading any 3D.
 * Also the cover over a compiling WebGL scene and the fallback while the 3D chunk downloads,
 * so a phone never shows an empty or loader-only hero. Three.js-free on purpose.
 */
export function HomeHeroPoster({
  signalReady = true,
}: {
  /** False when used as the cover over a compiling WebGL scene: only the scene's own warmup may mark it ready. */
  signalReady?: boolean;
}) {
  const posterRef = useRef<HTMLImageElement>(null);
  const markPosterReady = () => {
    if (signalReady) useBootStore.getState().markReady("home-kolam");
  };

  useEffect(() => {
    if (!signalReady) return;
    if (posterRef.current && posterRef.current.complete && posterRef.current.naturalWidth > 0) {
      useBootStore.getState().markReady("home-kolam");
    }
  }, [signalReady]);

  return (
    <div className="absolute inset-0 z-0 overflow-hidden select-none pointer-events-none" style={{ backgroundColor: HERO_SCENE_BG }}>
      {/* One still per framing of the opening, so the kolam lands where the live scene draws it and
          clears the title. object-position is the kolam's centre in each still. */}
      <picture>
        <source media="(max-aspect-ratio: 3/5)" srcSet="/home/home-hero-poster-phone.webp" />
        <source media="(orientation: portrait)" srcSet="/home/home-hero-poster-portrait.webp" />
        <source media="(max-aspect-ratio: 3/2)" srcSet="/home/home-hero-poster-4x3.webp" />
        <Image
          ref={posterRef}
          src="/home/home-hero-poster.webp"
          alt=""
          aria-hidden="true"
          fill
          sizes="100vw"
          // No preload: it would fetch the landscape still on phones as well.
          loading="eager"
          fetchPriority="high"
          // Already a small WebP; served as-is so a re-rendered poster is never shadowed by a cached resize.
          unoptimized
          onLoad={markPosterReady}
          onError={markPosterReady}
          className="object-cover landscape:object-[28%_50%] portrait:object-[50%_24%]"
        />
      </picture>
      {/* The letter in the still is decorative; keep it in the accessibility tree as text. */}
      <span className="sr-only" lang="ta">
        அ
      </span>
    </div>
  );
}
