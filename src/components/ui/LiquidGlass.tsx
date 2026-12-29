"use client";

import React, { useEffect, useRef } from "react";

export type LiquidGlassElement = "div" | "button" | "nav" | "aside" | "section" | "article";

export interface LiquidGlassProps extends React.HTMLAttributes<HTMLElement> {
  as?: LiquidGlassElement;
  variant?: "obsidian" | "parchment" | "emerald-cta" | "solid-dark" | "solid-light";
  intensity?: "subtle" | "deep";
  frost?: "light" | "dusted" | "etched";
  pulliReveal?: boolean;
  interactive?: boolean;
  chamfered?: boolean;
  enabled?: boolean;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  children: React.ReactNode;
}

export function LiquidGlass({
  as = "div",
  variant = "obsidian",
  intensity = "subtle",
  frost = "dusted",
  pulliReveal = false,
  interactive = false,
  chamfered = false,
  enabled = true,
  className = "",
  children,
  onPointerMove,
  onPointerLeave,
  ...rest
}: LiquidGlassProps) {
  const elRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const finePointerRef = useRef(false);

  // Detect desktop Chromium for SVG displacement filter + fine-pointer capability (zero re-renders)
  useEffect(() => {
    const el = elRef.current;
    if (!el || typeof window === "undefined") return;

    const ua = navigator.userAgent;
    const isDesktopChromium =
      /(Chrome|Chromium|Edg)\//.test(ua) &&
      !/Mobile|Android|iP(ad|hone|od)|Firefox/.test(ua);

    if (isDesktopChromium) {
      el.setAttribute("data-refraction", "svg");
    } else {
      el.removeAttribute("data-refraction");
    }

    const canTrackPointer =
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    finePointerRef.current = canTrackPointer;

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    onPointerMove?.(e);
    if (!enabled || (!interactive && !pulliReveal) || !finePointerRef.current) return;

    const el = elRef.current;
    if (!el) return;

    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--gx", `${Math.round(clientX - rect.left)}px`);
      el.style.setProperty("--gy", `${Math.round(clientY - rect.top)}px`);
    });
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLElement>) => {
    onPointerLeave?.(e);
    if (!enabled || (!interactive && !pulliReveal)) return;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const el = elRef.current;
    if (!el) return;
    el.style.setProperty("--gx", "-300px");
    el.style.setProperty("--gy", "-300px");
  };

  const Tag = as as React.ElementType<
    React.HTMLAttributes<HTMLElement> &
      React.RefAttributes<HTMLElement> & {
        type?: "button" | "submit" | "reset";
        disabled?: boolean;
        "data-variant"?: string;
        "data-intensity"?: string;
        "data-frost"?: string;
      }
  >;
  const composedClassName = [
    enabled ? "sangam-liquid-surface" : "",
    enabled && chamfered ? "sangam-chamfer" : "",
    enabled ? "[&>*:not([data-liquid-layer])]:relative [&>*:not([data-liquid-layer])]:z-10" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Tag
      ref={elRef}
      data-variant={enabled ? variant : undefined}
      data-intensity={enabled ? intensity : undefined}
      data-frost={enabled ? frost : undefined}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={composedClassName}
      {...rest}
    >
      {enabled && (
        <>
          {/* L3: Kolam Maavu Mineral Frost */}
          <span
            aria-hidden="true"
            data-liquid-layer="true"
            className="sangam-maavu-frost pointer-events-none absolute inset-0 z-0 rounded-[inherit]"
          />
          {/* L4: Perimeter Dust Vignette */}
          <span
            aria-hidden="true"
            data-liquid-layer="true"
            className="sangam-perimeter-frost pointer-events-none absolute inset-0 z-0 rounded-[inherit]"
          />
          {/* L5: Latent Chettinad Idai Pulli Etching (cursor-illuminated) */}
          {pulliReveal && (
            <span
              aria-hidden="true"
              data-liquid-layer="true"
              className="sangam-pulli-lattice pointer-events-none absolute inset-0 z-0 rounded-[inherit]"
            />
          )}
          {/* L7: Pointer Caustic Sheen */}
          {interactive && (
            <span
              aria-hidden="true"
              data-liquid-layer="true"
              className="sangam-caustic-sheen pointer-events-none absolute inset-0 z-0 rounded-[inherit]"
            />
          )}
          {/* L6: Perimeter Chromatic Dispersion Rim */}
          <span
            aria-hidden="true"
            data-liquid-layer="true"
            className="sangam-dispersion-rim pointer-events-none absolute inset-0 z-0"
          />
        </>
      )}
      {children}
    </Tag>
  );
}
