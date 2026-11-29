// src/components/ui/CinematicBootCurtain.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { KolamLoader } from "@/components/ui/KolamLoader";
import { getSceneIdForPath } from "@/components/providers/TransitionProvider";
import { waitForSceneReady } from "@/engine/bootStore";

// Global in-memory boot tracker to prevent re-curtaining on soft client route hops
let hasClientBootCompleted = false;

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

    // Hold scroll without toggling overflow:hidden (eliminates scrollbar-width CLS)
    if (typeof window !== "undefined") {
      window.__lenis?.stop();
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
      if (typeof document !== "undefined") {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
      }
      if (typeof window !== "undefined") {
        window.__lenis?.start();
      }
    };

    // 1. Minimum ceremonial breathing duration (700ms) for respectful, dignified bootup
    const minDwell = new Promise((resolve) => setTimeout(resolve, 700));

    // 2. Document fonts readiness gate: eliminates FOUC and font snapping before reveal
    const fontsReady =
      typeof document !== "undefined" && document.fonts
        ? document.fonts.ready.catch(() => true)
        : Promise.resolve(true);

    // 3. Scene readiness wait: waits up to 2.3s for above-the-fold 3D shaders/models to compile
    const sceneReady = sceneId ? waitForSceneReady(sceneId, 2300) : Promise.resolve(true);

    // 4. Combined readiness requirement
    const pageReady = Promise.all([minDwell, fontsReady, sceneReady]);

    // 5. Hard safety timeout (2500ms after mount) so slow networks never get stuck on the veil
    const safetyTimeout = new Promise((resolve) => setTimeout(resolve, 2500));

    Promise.race([pageReady, safetyTimeout]).then(() => {
      if (!isMounted || hasUnveiledRef.current) return;
      hasUnveiledRef.current = true;

      // Cleanly unlock document & Lenis scroll immediately upon reveal
      unlockScroll();

      // 1. Begin smooth, GPU-composited veil dissolution
      setCurtainState("unveiling");

      // 2. Mark global boot complete & unmount AFTER the 800ms dissolve completes
      hideTimer = window.setTimeout(() => {
        hasClientBootCompleted = true;
        if (typeof window !== "undefined") {
          (window as unknown as { __ts_booted?: boolean }).__ts_booted = true;
        }
        if (isMounted) {
          setCurtainState("hidden");
        }
      }, 850);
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
