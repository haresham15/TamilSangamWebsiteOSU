// src/components/ui/HeroKolamLoader.tsx
"use client";

import React from "react";
import { KolamLoader } from "./KolamLoader";

interface HeroKolamLoaderProps {
  route: string;
  /** Scroll length of the hero this stands in for, so nothing below moves when it arrives. */
  runway?: string;
  /** Height of that hero's still version (Lite, reduced motion). */
  still?: string;
  /** The live hero is held for one more screen under the content sheet (HeroHold.tsx); match it. */
  hold?: boolean;
  className?: string;
}

/**
 * HeroKolamLoader
 * Rendered during dynamic chunk downloading and initial hero WebGL setup.
 * Seamlessly matches the page canvas background with zero contrasting borders or boxes.
 */
export function HeroKolamLoader({
  route,
  runway,
  still = "100svh",
  hold = false,
  className = "",
}: HeroKolamLoaderProps) {
  return (
    <div
      data-hero-loader="true"
      className={`hero-runway ${hold ? "hero-hold" : ""} relative w-full bg-[var(--color-bg,#140C20)] text-[#FAF5ED] select-none ${className}`}
      style={{ ...(runway && { "--runway": runway }), "--still": still, ...(hold && { "--story": "var(--runway)" }) } as React.CSSProperties}
      aria-label="Loading cultural stage"
    >
      <div className="sticky top-0 flex h-[min(100svh,var(--runway,100svh))] items-center justify-center overflow-hidden">
      {/* Soft Ambient Courtyard Radial Glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 900px 500px at 50% 50%, rgba(199, 147, 71, 0.08) 0%, rgba(43, 181, 168, 0.03) 45%, transparent 75%)",
        }}
        aria-hidden="true"
      />

      <KolamLoader route={route} size={130} />
      </div>
    </div>
  );
}

export default HeroKolamLoader;
