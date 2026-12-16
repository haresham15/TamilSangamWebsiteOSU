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
