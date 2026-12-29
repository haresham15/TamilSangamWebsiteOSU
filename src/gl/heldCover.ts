/** Rows still drawn behind the sheet's edge, so a quick scroll back never uncovers an undrawn strip. */
const MARGIN = 160;

/** The story marker of the held hero (HeroHold.tsx) this element belongs to, if any. */
export const heldMarker = (element: Element | null) =>
  element?.closest(".hero-hold")?.querySelector("[data-hero-runway]") ?? null;

/** CSS px at the bottom of a held hero's view that the content sheet covers: not worth shading. */
export function coveredRows(marker: Element | null, rect: DOMRect): number {
  if (!marker) return 0;
  return Math.min(rect.height - 1, Math.max(0, rect.bottom - marker.getBoundingClientRect().bottom - MARGIN));
}
