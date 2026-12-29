"use client";

import { useEffect, useState } from "react";

export type SurfaceTone = "dark" | "light";

/** Distance from the top of the viewport where the header sits. */
const STRIP_Y = 40;
const SURFACES = "[data-surface-variant], [data-hero-stage], [data-hero-canvas]";

const toneOf = (el: Element): SurfaceTone => {
  const variant = el.getAttribute("data-surface-variant");
  return variant === "ivory" || variant === "sandstone" ? "light" : "dark";
};

/** Tone of the page band currently behind the fixed header. Unmarked areas count as dark. */
export function useSurfaceTone(pathname: string): SurfaceTone {
  const [tone, setTone] = useState<SurfaceTone>("dark");

  useEffect(() => {
    const crossing = new Set<Element>();
    let io: IntersectionObserver | null = null;
    let timer = 0;

    const publish = () => {
      // Nested bands: the innermost one comes last in document order.
      let top: Element | null = null;
      crossing.forEach((el) => {
        if (!el.isConnected) crossing.delete(el);
        else if (!top || top.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) top = el;
      });
      setTone(top ? toneOf(top) : "dark");
    };

    const observe = () => {
      io?.disconnect();
      crossing.clear();
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => (e.isIntersecting ? crossing.add(e.target) : crossing.delete(e.target)));
          publish();
        },
        { rootMargin: `-${STRIP_Y}px 0px -${Math.max(0, window.innerHeight - STRIP_Y - 1)}px 0px` }
      );
      document.querySelectorAll(SURFACES).forEach((el) => io?.observe(el));
    };

    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(observe, 150);
    };

    observe();
    // Bands below the fold mount late (dynamic imports, Suspense).
    const mutations = new MutationObserver((records) => {
      const touched = records.some((r) =>
        [...r.addedNodes].some((n) => n instanceof Element && (n.matches(SURFACES) || n.querySelector(SURFACES)))
      );
      if (touched) schedule();
    });
    mutations.observe(document.querySelector("main") ?? document.body, { childList: true, subtree: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", schedule);
      mutations.disconnect();
      io?.disconnect();
    };
  }, [pathname]);

  return tone;
}
