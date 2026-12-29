import React from "react";

export type ThresholdSeamSurface = "sandstone" | "ivory" | "sangam-deep" | "peacock-deep";

export interface ThresholdSeamProps {
  surface: ThresholdSeamSurface;
  className?: string;
}

const SURFACE_TOKEN: Record<ThresholdSeamSurface, string> = {
  ivory: "--color-bg-ivory",
  sandstone: "--color-bg-sandstone",
  "sangam-deep": "--color-bg-sangam-deep",
  "peacock-deep": "--color-bg-peacock-deep",
};

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")";

/** Upper edges in a 100 x 100 box, drawn `drop` units lower for the lines woven or etched inside them. */
const LEAF_LEFT = (drop: number) => `M0 ${40 + drop}C10 ${12 + drop} 24 ${4 + drop} 36 ${6 + drop}C62 ${10 + drop} 80 ${70 + drop} 100 ${82 + drop}`;
const LEAF_RIGHT = (drop: number) => `M0 ${84 + drop}C24 ${74 + drop} 50 ${20 + drop} 76 ${12 + drop}C88 ${8 + drop} 95 ${18 + drop} 100 ${30 + drop}`;
const SILK = (drop: number) => `M0 ${76 + drop}C18 ${70 + drop} 34 ${8 + drop} 60 ${8 + drop}C80 ${8 + drop} 88 ${50 + drop} 100 ${62 + drop}`;

function EdgeLayer({ edge, layer, children }: { edge: (drop: number) => string; layer: string; children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      focusable="false"
      className={`threshold-seam__layer threshold-seam__layer--${layer}`}
    >
      <path d={`${edge(0)}V100H0Z`} fill="currentColor" />
      {children}
    </svg>
  );
}

/**
 * ThresholdSeam
 * Hero-to-content edge. Two palm-leaf strips and a silk edge with a zari border rise ahead of the
 * sheet, then close into its straight top edge. Absolutely positioned; adds no layout height.
 * Default render is the straight zari border; the scroll-driven layers live in globals.css.
 */
export function ThresholdSeam({ surface, className = "" }: ThresholdSeamProps) {
  const style = { "--seam-surface": `var(${SURFACE_TOKEN[surface]})` } as React.CSSProperties;

  return (
    <div
      aria-hidden="true"
      data-threshold-seam=""
      className={`threshold-seam pointer-events-none absolute inset-x-0 top-0 z-20 h-0 ${className}`.trim()}
      style={style}
    >
      {/* One screen tall from the sheet's top edge: its entry is the sheet's rise from bottom to top. */}
      <div className="threshold-seam__anchor absolute inset-x-0 top-0 h-[100svh]" />

      <div className="threshold-seam__haze absolute inset-x-0 bottom-full h-[10vh] md:h-[14vh] pointer-events-none">
        <div
          className="absolute inset-0"
          style={{
            background:
              surface === "ivory" || surface === "sandstone"
                ? "linear-gradient(to bottom, transparent, rgba(28, 18, 43, 0.45))"
                : "linear-gradient(in oklch to bottom, transparent, color-mix(in oklch, var(--seam-surface) 60%, transparent))",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.035] mix-blend-overlay"
          style={{ backgroundImage: GRAIN, backgroundRepeat: "repeat", backgroundSize: "160px 160px" }}
        />
      </div>

      <EdgeLayer edge={LEAF_LEFT} layer="leaf-a">
        <path d={LEAF_LEFT(7)} className="threshold-seam__etch" />
      </EdgeLayer>
      <EdgeLayer edge={LEAF_RIGHT} layer="leaf-b">
        <path d={LEAF_RIGHT(7)} className="threshold-seam__etch" />
      </EdgeLayer>
      <EdgeLayer edge={SILK} layer="silk">
        <path d={SILK(1)} className="threshold-seam__zari" />
        <path d={SILK(8)} className="threshold-seam__zari threshold-seam__zari--ticks" />
        <path d={SILK(15)} className="threshold-seam__zari" />
      </EdgeLayer>

      <div className="threshold-seam__border absolute inset-x-0 top-0 h-3" />
    </div>
  );
}

export default ThresholdSeam;
