"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type MutableRefObject, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { governor } from "@/engine/governor";
import { HeroHoldShade, HeroRunwayMarker } from "./HeroHold";

const VisibilityContext = createContext(false);
export const useHeroStageVisibility = () => useContext(VisibilityContext);

const emptySubscribe = () => () => {};

export function HeroScrollStage({ children, className = "", id, runway = 280, progressRef, tone = "indigo", static: isStatic = false }: {
  children: ReactNode;
  className?: string;
  id?: string;
  runway?: number;
  progressRef?: MutableRefObject<number>;
  tone?: "indigo" | "espresso";
  static?: boolean;
}) {
  const marker = useRef<HTMLDivElement>(null);
  const key = useId();
  const governorKey = id || key;
  const [visible, setVisible] = useState(true);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const effectiveStatic = mounted && isStatic;

  useEffect(() => {
    const target = marker.current;
    if (!target || effectiveStatic) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      governor.request(governorKey, entry.isIntersecting ? 2 : 0);
    }, { rootMargin: "200px 0px" });
    observer.observe(target);
    return () => { observer.disconnect(); governor.request(governorKey, 0); };
  }, [governorKey, effectiveStatic]);

  useEffect(() => {
    const story = marker.current;
    if (effectiveStatic || !story) return;
    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({
      trigger: story,
      start: "top top",
      end: "bottom bottom",
      invalidateOnRefresh: true,
      onUpdate: ({ progress }) => {
        if (progressRef) progressRef.current = progress;
      },
    });
    return () => trigger.kill();
  }, [effectiveStatic, progressRef]);

  return (
    <section id={id} data-hero-stage data-tone={tone} className={`hero-scroll-stage hero-runway ${effectiveStatic ? "" : "hero-hold"} relative w-full overflow-visible ${className}`} style={{ "--runway": effectiveStatic ? "100svh" : `${runway}svh`, "--story": `${runway}svh` } as CSSProperties} suppressHydrationWarning>
      {!effectiveStatic && <HeroRunwayMarker ref={marker} />}
      <div data-hero-viewport className={effectiveStatic ? "relative z-10 min-h-[100svh] w-full overflow-hidden m-0 p-0" : "sticky top-0 z-10 h-[100svh] w-full overflow-hidden m-0 p-0"} suppressHydrationWarning>
        <div className={effectiveStatic ? "relative w-full min-h-[100svh]" : "relative w-full h-full"}>
          <VisibilityContext.Provider value={!effectiveStatic && visible}>{children}</VisibilityContext.Provider>
        </div>
        {!effectiveStatic && <HeroHoldShade />}
      </div>
    </section>
  );
}
