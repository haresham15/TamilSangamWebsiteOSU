"use client";

import React, { memo } from "react";

interface HeritageTextureOverlayProps {
  /** Texture variant: 'kanjeevaram' (woven silk micro-texture) or 'sandstone' (aged architectural grain) */
  variant?: "kanjeevaram" | "sandstone";
  /** Opacity level (0.01 to 0.08, default: 0.035) */
  opacity?: number;
  /** Blend mode (default: 'overlay' or 'soft-light') */
  blendMode?: "overlay" | "soft-light" | "screen" | "multiply";
  className?: string;
}

const KANJEEVARAM_TILE =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='k'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85 0.72' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23k)'/%3E%3C/svg%3E\")";

const SANDSTONE_TILE =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='s'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.55 0.65' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23s)'/%3E%3C/svg%3E\")";

/**
 * HeritageTextureOverlay (Tactile Heritage Textures)
 * Uses a compact 160px repeating tile on desktop rather than a full-viewport SVG filter,
 * and hides on mobile viewports to avoid WebKit blend/tile rasterization overhead during scroll.
 */
export const HeritageTextureOverlay = memo(function HeritageTextureOverlay({
  variant = "kanjeevaram",
  opacity = 0.038,
  blendMode = "overlay",
  className = "",
}: HeritageTextureOverlayProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-10 hidden md:block w-full h-full overflow-hidden ${className}`}
      style={{
        opacity,
        mixBlendMode: blendMode,
        backgroundImage: variant === "kanjeevaram" ? KANJEEVARAM_TILE : SANDSTONE_TILE,
        backgroundRepeat: "repeat",
        backgroundSize: "160px 160px",
      }}
    />
  );
});
