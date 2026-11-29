// src/components/ui/Shutter.tsx
"use client";

import React, { forwardRef, useImperativeHandle, useRef, useState, useEffect } from "react";
import { KolamLoader } from "./KolamLoader";
import { useTier } from "@/components/providers/TierProvider";
import { useLiteMode } from "@/context/LiteModeContext";

export interface ShutterHandle {
  close: (targetRoute?: string) => Promise<void>;
  open: () => Promise<void>;
}

export type KolamTransitionHandle = ShutterHandle;

interface ShutterProps {
  onClosed?: () => void;
  onOpened?: () => void;
}

/**
 * KolamTransition / Shutter
 * Pure GPU-composited route transition curtain unified with CinematicBootCurtain.
 * Covers route swaps & WebGL shader warm-up with zero main-thread mask rasterization.
 */
export const Shutter = forwardRef<ShutterHandle, ShutterProps>(function Shutter(
  { onClosed, onOpened },
  ref
) {
  const [phase, setPhase] = useState<"idle" | "entering" | "covered" | "opening">("idle");
  const [targetRoute, setTargetRoute] = useState<string | undefined>(undefined);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const tier = useTier();
  const { isLiteMode } = useLiteMode();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setPrefersReducedMotion(mq.matches);
      const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mq.addEventListener("change", handler);
      return () => mq.removeEventListener("change", handler);
    } catch {}
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const isReduced = prefersReducedMotion || isLiteMode || tier === "C";

  useImperativeHandle(ref, () => ({
    close: (nextRoute?: string) => {
      return new Promise<void>((resolve) => {
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

        setTargetRoute(nextRoute);

        if (isReduced) {
          setPhase("covered");
          onClosed?.();
          resolve();
          return;
        }

        setPhase("entering");
        // Double rAF ensures the initial opacity-0 frame paints before transitioning to opacity-100
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = requestAnimationFrame(() => {
            setPhase("covered");
            timerRef.current = window.setTimeout(() => {
              onClosed?.();
              resolve();
            }, 180);
          });
        });
      });
    },

    open: () => {
      return new Promise<void>((resolve) => {
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

        if (isReduced) {
          setPhase("idle");
          onOpened?.();
          resolve();
          return;
        }

        setPhase("opening");
        timerRef.current = window.setTimeout(() => {
          setPhase("idle");
          onOpened?.();
          resolve();
        }, 550);
      });
    },
  }));

  if (phase === "idle") {
    return null;
  }

  const isVisible = phase === "covered";
  const isOpening = phase === "opening";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className={`fixed inset-0 z-[9990] bg-[#140C20] flex flex-col items-center justify-center text-[#FAF5ED] select-none overflow-hidden touch-none overscroll-none will-change-[opacity,transform] transition-[opacity,transform] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        isOpening
          ? "duration-[520ms] opacity-0 scale-[1.015] pointer-events-none"
          : isVisible
            ? "duration-[180ms] opacity-100 scale-100 pointer-events-auto"
            : "duration-[180ms] opacity-0 scale-100 pointer-events-auto"
      }`}
    >
      {/* Subtle Ambient Warm Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 760px 480px at 50% 50%, rgba(199, 147, 71, 0.06) 0%, transparent 72%)",
        }}
        aria-hidden="true"
      />

      <KolamLoader route={targetRoute} size={116} isExpanding={isOpening} />
    </div>
  );
});

export const KolamTransition = Shutter;
export default Shutter;
