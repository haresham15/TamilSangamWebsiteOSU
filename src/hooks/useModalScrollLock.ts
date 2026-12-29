"use client";

import { useEffect } from "react";
import { getActiveLenis, useLenis } from "@/components/providers/MotionProvider";

// Open dialogs. The lock is released by the last one to close, and always to "unlocked": saving the
// earlier value kept the page stuck when a dialog opened while the loading curtain held its own lock.
let openLocks = 0;

/** True while any dialog holds the page still. */
export const isModalScrollLocked = () => openLocks > 0;

/**
 * useModalScrollLock
 * Unified Lenis + DOM scroll locking hook for all modals, drawers, and lightboxes.
 * Ensures:
 * 1. Lenis smooth scroll engine is paused (`lenis.stop()`), eliminating background wheel hitching.
 * 2. `document.documentElement` and `document.body` overflow are locked to `hidden`.
 * 3. Escape key closes the modal via optional `onEscape` callback.
 * 4. When the last open modal closes, Lenis restarts and the page scrolls again.
 */
export function useModalScrollLock(isOpen: boolean, onEscape?: () => void) {
  const contextLenis = useLenis();

  useEffect(() => {
    if (!isOpen) return;

    const lenis =
      contextLenis ||
      getActiveLenis() ||
      (typeof window !== "undefined" ? window.__lenis : null);

    lenis?.stop();

    openLocks++;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";
    document.body.style.overscrollBehavior = "none";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onEscape?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      openLocks--;
      if (openLocks > 0) return;
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
      document.documentElement.style.overscrollBehavior = "";
      document.body.style.overscrollBehavior = "";
      lenis?.start();
    };
  }, [isOpen, contextLenis, onEscape]);
}
