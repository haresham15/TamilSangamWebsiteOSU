// src/components/ui/CinematicBootCurtain.tsx
"use client";

import { isModalScrollLocked } from "@/hooks/useModalScrollLock";
import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { KolamLoader } from "@/components/ui/KolamLoader";
import { getSceneIdForPath } from "@/components/providers/TransitionProvider";
import { waitForSceneReady } from "@/engine/bootStore";

// Global in-memory boot tracker to prevent re-curtaining on soft client route hops
let hasClientBootCompleted = false;

// Heroes that paint their poster over the stage until their scene has compiled. For these the
// curtain does not need to hide shader compilation, so phones get a short wait instead of a
// multi-second scroll lock. Other heroes keep the full wait so their stage is never shown empty.
const SCENES_WITH_COMPILE_COVER = new Set(["home-kolam", "guide-station", "events-arena", "board-corridor", "join-morning-gates", "about-gopuram"]);
const DESKTOP_SCENE_WAIT_MS = 3500;
const DESKTOP_CEILING_MS = 4500;
const TOUCH_SCENE_WAIT_MS = 1200;
const TOUCH_CEILING_MS = 2500;

function isCoarsePointerOnly(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(pointer: fine)").matches;
}

async function waitForAboveFoldImages(): Promise<void> {
  if (typeof document === "undefined") return;
  const imgs = Array.from(
    document.querySelectorAll<HTMLImageElement>(
      '[data-hero-container="true"] img, img[fetchpriority="high"]'
    )
  );
  if (imgs.length === 0) return;
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) {
        return typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve();
      }
      return new Promise<void>((resolve) => {
        const done = () => {
          if (typeof img.decode === "function") {
            img.decode().catch(() => {}).finally(resolve);
          } else {
            resolve();
          }
        };
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });
    })
  );
}

/**
 * CinematicBootCurtain
 *
 * Full-screen root curtain rendered in the initial SSR HTML.
 * Ensures the user sees the sacred Tamil Sangam Hearth loader from Frame 0.
 * Eliminates all content flashes, mid-scroll jumping, and element pop-ins.
 * Animates on the GPU compositor thread (can never freeze or get stuck),
 * breathes with dignity, and cinematically dissolves into the fully ready page.
 */
export function CinematicBootCurtain() {
  const pathname = usePathname();
  const [curtainState, setCurtainState] = useState<"visible" | "unveiling" | "hidden">("visible");
  const overlayRef = useRef<HTMLDivElement>(null);
  const hasUnveiledRef = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as unknown as { __ts_curtain_mounted?: boolean }).__ts_curtain_mounted = true;
    }

    const alreadyBooted =
      hasUnveiledRef.current ||
      hasClientBootCompleted ||
      (typeof window !== "undefined" && Boolean((window as unknown as { __ts_booted?: boolean }).__ts_booted));

    if (alreadyBooted) {
      setCurtainState("hidden");
      return;
    }

    let isMounted = true;
    let hideTimer: number | null = null;
    const sceneId = getSceneIdForPath(pathname);

    // Hard scroll lock during initial load so users cannot scroll mid-compilation
    if (typeof window !== "undefined") {
      window.scrollTo(0, 0);
      window.__lenis?.stop();
    }
    if (typeof document !== "undefined") {
      document.documentElement.style.overflow = "hidden";
    }
    const blockEvent = (e: Event) => {
      if (e.cancelable) e.preventDefault();
    };
    const overlayEl = overlayRef.current;
    overlayEl?.addEventListener("wheel", blockEvent, { passive: false });
    overlayEl?.addEventListener("touchmove", blockEvent, { passive: false });

    const unlockScroll = () => {
      overlayEl?.removeEventListener("wheel", blockEvent);
      overlayEl?.removeEventListener("touchmove", blockEvent);
      // A link straight into a dialog: the dialog keeps the page still until it closes.
      if (isModalScrollLocked()) return;
      if (typeof document !== "undefined") {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
      }
      if (typeof window !== "undefined") {
        window.__lenis?.start();
      }
    };

    // 1. Minimum ceremonial breathing duration (550ms)
    const minDwell = new Promise((resolve) => setTimeout(resolve, 550));

    // 2. Document fonts readiness gate: eliminates FOUC and font snapping before reveal
    const fontsReady =
      typeof document !== "undefined" && document.fonts
        ? document.fonts.ready.catch(() => true)
        : Promise.resolve(true);

    // 3. Above-the-fold hero images decoded
    const heroImagesReady = waitForAboveFoldImages();

    // 4. Scene readiness wait for above-the-fold 3D shaders/models + 2 frames
    // (3.5s; 1.2s on touch devices when the hero covers its own compile with a poster)
    const shortWait = Boolean(sceneId && SCENES_WITH_COMPILE_COVER.has(sceneId) && isCoarsePointerOnly());
    const sceneReady = sceneId
      ? waitForSceneReady(sceneId, shortWait ? TOUCH_SCENE_WAIT_MS : DESKTOP_SCENE_WAIT_MS)
      : Promise.resolve(true);

    // 5. Combined readiness barrier
    const pageReady = Promise.all([minDwell, fontsReady, heroImagesReady, sceneReady]);

    // 6. Hard safety timeout so slow networks never trap a visitor
    const safetyTimeout = new Promise((resolve) =>
      setTimeout(resolve, shortWait ? TOUCH_CEILING_MS : DESKTOP_CEILING_MS)
    );

    Promise.race([pageReady, safetyTimeout]).then(() => {
      if (!isMounted || hasUnveiledRef.current) return;
      hasUnveiledRef.current = true;

      // Recalculate Lenis & ScrollTrigger on settled DOM 1 frame BEFORE fading out
      if (typeof window !== "undefined") {
        window.__lenis?.resize();
        try {
          ScrollTrigger.refresh(true);
        } catch {
          // Ignore if ScrollTrigger is not yet initialized
        }
      }

      requestAnimationFrame(() => {
        if (!isMounted) return;
        unlockScroll();
        setCurtainState("unveiling");

        hideTimer = window.setTimeout(() => {
          hasClientBootCompleted = true;
          if (typeof window !== "undefined") {
            (window as unknown as { __ts_booted?: boolean }).__ts_booted = true;
          }
          if (isMounted) {
            setCurtainState("hidden");
          }
        }, 700);
      });
    });

    return () => {
      isMounted = false;
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      unlockScroll();
    };
  }, [pathname]);

  if (curtainState === "hidden") {
    return null;
  }

  const isUnveiling = curtainState === "unveiling";

  return (
    <div
      ref={overlayRef}
      id="app-boot-curtain"
      // The failsafe script in layout.tsx may hide this before a slow hydration.
      suppressHydrationWarning
      aria-label="Loading cultural stage"
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-[99999] bg-[#140C20] flex flex-col items-center justify-center text-[#FAF5ED] select-none overflow-hidden touch-none overscroll-none will-change-[opacity,transform] transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        isUnveiling
          ? "opacity-0 scale-[1.015] pointer-events-none"
          : "opacity-100 scale-100 pointer-events-auto"
      }`}
    >
      {/* Subtle Ambient Warm Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 760px 480px at 50% 50%, rgba(199, 147, 71, 0.06) 0%, transparent 72%)",
        }}
        aria-hidden="true"
      />

      <KolamLoader route={pathname || "/"} size={116} isExpanding={isUnveiling} />
    </div>
  );
}

export default CinematicBootCurtain;
