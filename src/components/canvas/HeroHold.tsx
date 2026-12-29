import type { Ref } from "react";

/**
 * The hold: a live hero stays pinned for one extra screen while the content sheet rises over it.
 * The hero's section takes the `hero-hold` class and a `--story` length (globals.css); the section
 * grows by one screen and gives that screen back as a negative margin, so the page length is unchanged.
 */

/**
 * First child of a held section. The marker spans the story only: scroll triggers and visibility
 * observers use it instead of the section, whose last screen belongs to the sheet.
 */
export function HeroRunwayMarker({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <>
      <div ref={ref} data-hero-runway="" aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-(--story)" />
      <div aria-hidden="true" className="hero-hold__cover pointer-events-none absolute inset-x-0 bottom-0 h-[100svh]" />
    </>
  );
}

/** Dims the still frame as the sheet covers it. Place last inside the sticky stage, above the canvas. */
export function HeroHoldShade() {
  return <div data-hero-shade-cover="" aria-hidden="true" className="hero-hold__shade pointer-events-none absolute inset-0 z-40 bg-bg-sangam-deep opacity-0" />;
}
