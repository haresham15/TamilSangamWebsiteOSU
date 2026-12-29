"use client";

import React from "react";
import { EditorialBackgroundCanvas } from "@/components/ui/EditorialBackgroundCanvas";
import { ThresholdSeam } from "@/components/ui/ThresholdSeam";

export interface EditorialSheetHandoffProps {
  children: React.ReactNode;
  id?: string;
  badge?: string;
  sublabel?: string;
  className?: string;
  overflowClass?: string;
  showBackgroundCanvas?: boolean;
  backgroundCanvasVariant?: "light" | "espresso";
  overlapHero?: boolean;
  surface?: "sandstone" | "ivory" | "sangam-deep" | "peacock-deep";
}

/**
 * EditorialSheetHandoff
 * The page below a hero. It rises over a held 3D hero (HeroHold.tsx) for one full screen, led by the
 * ThresholdSeam layers. Over a still hero it is a plain sheet: rounded top, soft shadow, zari border.
 */
export function EditorialSheetHandoff({
  children,
  id,
  badge: _badge = "EDITORIAL ARCHIVES",
  sublabel: _sublabel = "COLUMBUS, OH",
  className = "",
  overflowClass = "overflow-x-clip",
  showBackgroundCanvas = true,
  backgroundCanvasVariant,
  overlapHero = true,
  surface = "sangam-deep",
}: EditorialSheetHandoffProps) {
  const overlapStyles = overlapHero
    ? `-mt-[10svh] md:-mt-[12svh] rounded-t-[28px] shadow-[0_-8px_36px_rgba(0,0,0,0.35),0_-24px_60px_rgba(28,18,43,0.65)]`
    : `mt-0 shadow-[0_-4px_24px_rgba(0,0,0,0.25)]`;

  const surfaceClasses = {
    sandstone: "bg-bg-sandstone text-ink-earth texture-khadi",
    ivory: "bg-bg-ivory text-ink-earth texture-khadi",
    "sangam-deep": "bg-bg-sangam-deep text-ink-alabaster texture-silk",
    "peacock-deep": "bg-bg-peacock-deep text-ink-alabaster texture-silk",
  }[surface];

  return (
    <section
      id={id}
      data-editorial-sheet="true"
      data-surface-variant={surface}
      className={`relative z-20 w-full ${surfaceClasses} ${overlapStyles} ${overflowClass} ${className}`.trim()}
    >
      <ThresholdSeam surface={surface} />

      {/* Living Chola Monograph & Pulli Background Layer */}
      {showBackgroundCanvas && (
        <EditorialBackgroundCanvas
          variant={backgroundCanvasVariant ?? (surface === "sangam-deep" || surface === "peacock-deep" ? "espresso" : "light")}
        />
      )}

      {/* Foreground Content Layer */}
      <div className="relative z-10 w-full">
        {children}
      </div>
    </section>
  );
}

export default EditorialSheetHandoff;
