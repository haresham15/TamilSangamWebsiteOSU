"use client";

/**
 * Unified smooth-scroll helper that routes through Lenis when active on desktop,
 * and falls back cleanly to native smooth scrolling when Lenis is absent or on touch devices.
 */
export function smoothScrollToY(top: number, immediate = false) {
  if (typeof window === "undefined") return;
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const instant = immediate || reduced;

  if (window.__lenis) {
    window.__lenis.scrollTo(top, instant ? { immediate: true, force: true } : { duration: 0.9 });
    return;
  }

  window.scrollTo({
    top,
    behavior: instant ? "auto" : "smooth",
  });
}

export function smoothScrollToTarget(
  target: HTMLElement | string | null | undefined,
  options?: { offset?: number; immediate?: boolean }
) {
  if (typeof window === "undefined" || !target) return;
  const el =
    typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) return;

  const offset = options?.offset ?? 0;
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const instant = Boolean(options?.immediate) || reduced;

  if (window.__lenis) {
    window.__lenis.scrollTo(
      el,
      instant ? { offset, immediate: true, force: true } : { offset, duration: 0.95 }
    );
    return;
  }

  const targetTop = Math.max(0, el.getBoundingClientRect().top + window.scrollY + offset);
  window.scrollTo({
    top: targetTop,
    behavior: instant ? "auto" : "smooth",
  });
}

/** Space kept above a jumped-to section for the fixed header. */
export const HEADER_CLEARANCE = 80;

const hashTarget = (hash: string) => {
  const id = hash.replace(/^#/, "");
  if (!id) return null;
  try {
    return document.getElementById(decodeURIComponent(id));
  } catch {
    return document.getElementById(id);
  }
};

const hashTop = (el: HTMLElement) =>
  Math.max(
    0,
    Math.min(
      el.getBoundingClientRect().top + window.scrollY - HEADER_CLEARANCE,
      document.documentElement.scrollHeight - window.innerHeight
    )
  );

/** Smooth jump to a section that is already on the page. Returns false when it is not there. */
export function smoothScrollToHash(hash: string): boolean {
  const el = hashTarget(hash);
  if (!el) return false;
  window.__lenis?.resize();
  smoothScrollToY(hashTop(el));
  return true;
}

/**
 * Lands on a section of a page that is still loading: waits for the section, jumps, then holds the
 * position until the layout above it (pinned heroes, late bands) stops moving. Any scroll input
 * from the visitor ends it.
 */
export async function settleOnHash(hash: string, maxMs = 4000): Promise<boolean> {
  const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  let cancelled = false;
  const cancel = () => {
    cancelled = true;
  };
  inputs.forEach((type) => window.addEventListener(type, cancel, { passive: true }));
  const deadline = performance.now() + maxMs;
  let steady = 0;
  try {
    while (!cancelled && performance.now() < deadline && steady < 5) {
      const el = hashTarget(hash);
      if (el) {
        const top = hashTop(el);
        if (Math.abs(window.scrollY - top) > 4) {
          window.__lenis?.resize();
          smoothScrollToY(top, true);
          steady = 0;
        } else {
          steady += 1;
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  } finally {
    inputs.forEach((type) => window.removeEventListener(type, cancel));
  }
  return steady > 0;
}
