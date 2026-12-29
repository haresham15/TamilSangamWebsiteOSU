"use client";

import React, { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useRenderMode } from "@/components/providers/useRenderMode";
import { HeroHoldShade, HeroRunwayMarker } from "@/components/canvas/HeroHold";
import { registerSystem } from "@/engine/masterTick";
import { useGuideStore } from "./store/guideStore";
import { GuideHeroPoster } from "./GuideHeroPoster";
import type { RankedFaq } from "@/lib/faq-engagement/contracts";
import { getGuideStationProgress } from "./station/useGuideStationTimeline";
import { smoothScrollToHash } from "@/lib/scrollTo";

const noopSubscribe = () => () => {};

const BoardView = dynamic(() => import("./BoardView"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-transparent" aria-hidden="true" />,
});

interface GuideHeroProps {
  id?: string;
  activeTitle?: string;
  isMoving?: boolean;
  showAtlasDebug?: boolean;
  initialPopularRanking?: RankedFaq[];
}

/**
 * Scroll-pinned station sequence with a semantic DOM title and a canvas-only atmosphere layer.
 * Sticky 100dvh viewport locked across 340vh desktop / 280vh mobile scroll runway (PRD §4 & §16).
 */
export function GuideHero({
  id = "guide-station-hero",
  activeTitle = "SANGAM JUNCTION · FAQ DEPARTURE BOARD",
  initialPopularRanking,
}: GuideHeroProps) {
  const { mode } = useRenderMode();
  const runwayRef = useRef<HTMLElement>(null);
  const markerRef = useRef<HTMLDivElement>(null);
  const stickyViewportRef = useRef<HTMLDivElement>(null);
  const handoffGradientRef = useRef<HTMLDivElement>(null);

  const activeItem = useGuideStore((state) => state.activeItem);
  const source = useGuideStore((state) => state.source);
  const liveTitle = activeItem?.text || activeTitle;
  // Render mode is client-only (tier, Lite, reduced motion), so neither the 3D view nor the static
  // poster is chosen until hydration; the server and first client render stay identical.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  // Static mode (Tier C, Lite, reduced motion): poster only, the 3D chunk is never requested.
  // A scene that throws (e.g. a model that will not load) lands on the same poster.
  const [sceneFailed, setSceneFailed] = React.useState(false);
  const isStatic = mode === "static" || sceneFailed;
  const isFallback = hydrated && isStatic;
  const show3d = hydrated && !isStatic;

  useEffect(() => {
    let active = true;
    if (initialPopularRanking && initialPopularRanking.length > 0) {
      useGuideStore.getState().setPopularRanking(initialPopularRanking);
    }
    void fetch("/api/faq/popular")
      .then((response) => (response.ok ? response.json() : undefined))
      .then((payload: { ranked?: RankedFaq[] } | undefined) => {
        if (active && Array.isArray(payload?.ranked)) useGuideStore.getState().setPopularRanking(payload.ranked);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [initialPopularRanking]);

  const ctaRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);

  const heroInViewRef = useRef(false);

  // Fade out Skip CTA between p = 0.70 and 0.78. Runs on the master tick only while the
  // 3D sequence is mounted and the runway is on screen; in static mode the CTA stays put.
  useEffect(() => {
    const ctaEl = ctaRef.current;
    const titleEl = titleRef.current;
    if (!show3d || !ctaEl) return;
    let lastExit = -1;
    const stop = registerSystem({
      order: 46,
      step: () => {
        const cta = ctaEl;
        if (!heroInViewRef.current) return;
        const p = getGuideStationProgress();
        // The page title leaves early, before the departure board takes the frame.
        if (titleEl) titleEl.style.opacity = String(1 - Math.max(0, Math.min(1, (p - 0.06) / 0.1)));
        const exit = Math.round(Math.max(0, Math.min(1, (p - 0.70) / 0.08)) * 1000) / 1000;
        if (exit === lastExit) return;
        lastExit = exit;
        cta.style.opacity = String(1 - exit);
        cta.style.transform = `translateY(${-16 * exit}px)`;
        cta.style.pointerEvents = exit >= 1 ? "none" : "auto";
      },
    });
    return () => {
      stop();
      if (titleEl) titleEl.style.opacity = "";
      ctaEl.style.opacity = "";
      ctaEl.style.transform = "";
      ctaEl.style.pointerEvents = "";
    };
  }, [show3d]);

  useEffect(() => {
    const element = runwayRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        heroInViewRef.current = entry.isIntersecting;
        const isPast = entry.boundingClientRect.top < 0 && entry.intersectionRatio < 0.2;
        useGuideStore.getState().setIsPastHero(isPast);
      },
      { threshold: [0, 0.2, 1] }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const handleSkipToGuide = useCallback(() => {
    if (!smoothScrollToHash("#guide-directory")) return;
    document.getElementById("guide-directory")?.focus({ preventScroll: true });
  }, []);

  const breakpoint = useSyncExternalStore(
    (callback) => {
      window.addEventListener("resize", callback);
      return () => window.removeEventListener("resize", callback);
    },
    () => {
      if (typeof window === "undefined") return "lg";
      if (window.innerWidth < 640) return "sm";
      if (window.innerWidth < 1024) return "md";
      return "lg";
    },
    () => "lg"
  );

  const board = React.useMemo(() => {
    if (breakpoint === "sm") return { boardWidth: 14 * 0.7, boardHeight: 9 * 1.04, cols: 14, rows: 9 };
    if (breakpoint === "md") return { boardWidth: 24 * 0.7, boardHeight: 6 * 1.04, cols: 24, rows: 6 };
    return { boardWidth: 30 * 0.7, boardHeight: 5 * 1.04, cols: 30, rows: 5 };
  }, [breakpoint]);

  return (
    <section
      ref={runwayRef}
      id={id}
      aria-label="Sangam Junction Departure Board Introduction"
      className={`relative w-full bg-transparent select-none [--story:360svh] max-md:[--story:280svh] ${isFallback ? "h-(--story)" : "hero-hold"}`}
      suppressHydrationWarning
    >
      {!isFallback && <HeroRunwayMarker ref={markerRef} />}
      {/* Sticky 100svh viewport that stays locked for the 360svh runway and the hold */}
      <div
        ref={stickyViewportRef}
        className="sticky top-0 left-0 h-[100svh] w-full overflow-hidden bg-transparent m-0 p-0"
      >
        <p aria-live="polite" className="sr-only">
          {source === "station" ? `Most asked: ${liveTitle}` : `Showing: ${liveTitle}`}
        </p>

        {/* Immediate Frame-0 Dark Blue-Hour Poster (Prevents white flash on load) */}
        <GuideHeroPoster
          fallback={isFallback}
          title={liveTitle}
          status={source === "station" ? "MOST ASKED" : "FAQ DEPARTURE"}
        />

        {/* Tracked 3D View scene */}
        {show3d && <BoardView sequenceElement={markerRef} onSceneError={() => setSceneFailed(true)} {...board} />}
      </div>

      {/* A second pinned layer: the sticky viewport above is its own stacking context, which the
          shared canvas (z 1) paints over, so the title and skip control sit in front of it here. */}
      <div className="pointer-events-none sticky left-0 top-0 z-10 -mt-[100svh] h-[100svh] w-full">
        <div
          ref={titleRef}
          className="pointer-events-none absolute left-6 top-24 z-20 max-w-xl before:absolute before:-inset-x-16 before:-inset-y-12 before:-z-10 before:bg-[radial-gradient(closest-side,var(--color-bg-sangam-deep)_30%,transparent)] before:opacity-80 sm:left-12 sm:top-28"
        >
          <h1 className="text-balance font-serif text-4xl font-normal leading-[1.1] tracking-tight text-ink-alabaster sm:text-6xl">
            Student Guide
            <span className="mt-2 block font-sans text-base font-normal leading-relaxed tracking-normal text-ink-sand sm:text-lg">
              Frequently asked questions
              <span className="sr-only"> · OSU Tamil Sangam at The Ohio State University</span>
            </span>
          </h1>
        </div>

        {/* Accessible Skip Intro Control (48x48px min target, visible on focus & dwell, clears mobile dock) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-20 sm:bottom-8 z-20 flex justify-between items-end px-6 sm:px-8">
          <button
            ref={ctaRef}
            type="button"
            onClick={handleSkipToGuide}
            className="pointer-events-auto min-h-12 px-5 py-2.5 bg-bg-sangam-deep text-ink-alabaster border border-accent-zari/40 text-xs uppercase tracking-widest hover:border-accent-zari focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4FD6E0] transition-transform will-change-[transform,opacity]"
          >
            Skip to Guide ↓
          </button>
        </div>
        {!isFallback && <HeroHoldShade />}
      </div>
    </section>
  );
}

export default GuideHero;
