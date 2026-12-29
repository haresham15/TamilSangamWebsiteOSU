"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTier } from "./TierProvider";
import { masterTick } from "@/engine/masterTick";
import { useLiteMode } from "@/context/LiteModeContext";
import { settleOnHash } from "@/lib/scrollTo";

interface MotionContextValue {
  lenis: Lenis | null;
}

const MotionContext = createContext<MotionContextValue>({ lenis: null });

export const useLenis = () => useContext(MotionContext).lenis;

// Global ref for direct imperative access
let activeLenis: Lenis | null = null;
export const getActiveLenis = () => activeLenis;

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const tier = useTier();
  const { isLiteMode } = useLiteMode();
  const pathname = usePathname();
  const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const prevPathnameRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    window.history.scrollRestoration = "manual";
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarseOnly =
      window.matchMedia("(pointer: coarse)").matches &&
      !window.matchMedia("(pointer: fine)").matches;

    if (tier === "C" || isLiteMode || reduce) {
      lenisRef.current = null;
      activeLenis = null;
      const frameId = requestAnimationFrame(() => setLenisInstance(null));
      return () => cancelAnimationFrame(frameId);
    }

    // Live touch scenes still need the shared clock. Let masterTick read native scrollY.
    const lenis = isCoarseOnly ? null : new Lenis({
      autoRaf: false,
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // Exponential deceleration for silky momentum
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      syncTouch: false, // Keep native touch momentum scrolling on iOS and mobile (no touch hijacking)
      wheelMultiplier: 1.0, // Natural 1:1 wheel response
      touchMultiplier: 1.0,
      anchors: {
        offset: -80, // Clearance for fixed navbar when jumping to hash anchors
        duration: 1.2,
      },
      allowNestedScroll: true,
    });

    lenisRef.current = lenis;
    activeLenis = lenis;
    const frameId = requestAnimationFrame(() => setLenisInstance(lenis));
    if (lenis) window.__lenis = lenis;

    // Synchronize ScrollTrigger updates with Lenis scroll emissions (§4.1)
    lenis?.on("scroll", ScrollTrigger.update);

    // Single master tick callback driving both Lenis and R3F (§4.1)
    const tick = (timeSec: number) => {
      masterTick(timeSec, lenis);
    };

    gsap.ticker.add(tick);
    // Eliminate lagSmoothing time warping during Lenis scroll (per official Darkroom Engineering guidelines)
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      cancelAnimationFrame(frameId);
      lenis?.destroy();
      lenisRef.current = null;
      activeLenis = null;
      setLenisInstance(null);
      delete window.__lenis;
    };
  }, [tier, isLiteMode]);

  // Route-change scroll reset, resize, and ScrollTrigger refresh (§4.4)
  useEffect(() => {
    const isRouteChange = prevPathnameRef.current !== null && prevPathnameRef.current !== pathname;
    prevPathnameRef.current = pathname;

    const skipReset =
      typeof window !== "undefined" &&
      (window.location.hash === "#flagship-gathering" ||
        window.location.search.includes("skipHero") ||
        sessionStorage.getItem("ts_skip_hero") === "true");

    const lenis = lenisRef.current;
    if (skipReset) {
      return;
    }
    // Only reset scroll to top on client-side route transitions; never yank initial mount if user already scrolled
    if (isRouteChange) {
      if (lenis) {
        lenis.scrollTo(0, { immediate: true, force: true });
      } else {
        window.scrollTo(0, 0);
      }
    }

    // Direct visits to a section: heroes above it change height after the browser's own jump.
    if (!isRouteChange && window.location.hash) void settleOnHash(window.location.hash);

    let isMounted = true;
    let refreshFrame = 0;
    let lastHeight = 0;
    let lastWidth = 0;
    const isCoarseViewport = () =>
      window.matchMedia("(pointer: coarse)").matches &&
      !window.matchMedia("(pointer: fine)").matches;
    const refresh = (refreshTriggers = true) => {
      cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => {
        if (!isMounted) return;
        lenisRef.current?.resize();
        if (refreshTriggers) {
          ScrollTrigger.refresh();
        }
      });
    };
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width === lastWidth && height === lastHeight) return;
      const widthChanged = width !== lastWidth;
      lastWidth = width;
      lastHeight = height;
      // On mobile/touch Safari, ignore height-only resizes (URL bar / accordion transitions)
      // so ScrollTrigger never recalculates mid-scroll.
      if (!widthChanged && isCoarseViewport()) {
        lenisRef.current?.resize();
        return;
      }
      refresh(true);
    });
    observer.observe(document.body);
    (async () => {
      if (typeof document !== "undefined" && document.fonts) {
        try {
          await document.fonts.ready;
        } catch {
          // ignore font load errors
        }
      }
      if (!isMounted) return;
      refresh();
    })();

    return () => {
      isMounted = false;
      observer.disconnect();
      cancelAnimationFrame(refreshFrame);
    };
  }, [pathname]);

  return (
    <MotionContext.Provider value={{ lenis: lenisInstance }}>
      {children}
    </MotionContext.Provider>
  );
}
