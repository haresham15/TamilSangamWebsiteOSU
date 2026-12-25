"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type MutableRefObject, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { governor } from "@/engine/governor";

const VisibilityContext = createContext(false);
export const useHeroStageVisibility = () => useContext(VisibilityContext);

const emptySubscribe = () => () => {};

const STAGE_EXIT_START = 0.78;
const STAGE_EXIT_END = 1.0;

export function stageExit(progress: number): { scale: number; y: number; opacity: number } {
  const raw = (progress - STAGE_EXIT_START) / (STAGE_EXIT_END - STAGE_EXIT_START);
  const t = Math.min(1, Math.max(0, raw));
  const e = t * t * (3 - 2 * t);
  return { scale: 1 - 0.05 * e, y: -6 * e, opacity: 1 - 0.75 * e };
}

export function HeroScrollStage({ children, className = "", id, runway = 280, progressRef, tone = "indigo", static: isStatic = false }: {
  children: ReactNode;
  className?: string;
  id?: string;
  runway?: number;
  progressRef?: MutableRefObject<number>;
  tone?: "indigo" | "espresso";
  static?: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const innerStage = useRef<HTMLDivElement>(null);
  const key = useId();
  const governorKey = id || key;
  const [visible, setVisible] = useState(true);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const effectiveStatic = mounted && isStatic;

  useEffect(() => {
    const target = stage.current;
    if (!target || effectiveStatic) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      governor.request(governorKey, entry.isIntersecting ? 2 : 0);
    }, { rootMargin: "200px 0px" });
    observer.observe(target);
    return () => { observer.disconnect(); governor.request(governorKey, 0); };
  }, [governorKey, effectiveStatic]);

  useEffect(() => {
    const sectionEl = section.current;
    const innerEl = innerStage.current;
    if (effectiveStatic || !sectionEl) return;
    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({
      trigger: sectionEl,
      start: "top top",
      end: "bottom bottom",
      invalidateOnRefresh: true,
      onUpdate: ({ progress }) => {
        if (progressRef) progressRef.current = progress;
        if (innerEl) {
          // AWWWARDS Recessive Camera & Stage Push (p = 0.78 -> 1.00 smoothstep) on inner wrapper so sticky never transforms
          if (progress > STAGE_EXIT_START) {
            const { scale, y, opacity } = stageExit(progress);
            innerEl.style.transform = `scale(${scale.toFixed(3)}) translateY(${y.toFixed(2)}svh)`;
            innerEl.style.opacity = opacity.toFixed(3);
          } else {
            innerEl.style.transform = "";
            innerEl.style.opacity = "";
          }
        }
      },
    });
    return () => {
      trigger.kill();
      if (innerEl) {
        innerEl.style.transform = "";
        innerEl.style.opacity = "";
      }
    };
  }, [effectiveStatic, progressRef]);

  return (
    <section ref={section} id={id} data-hero-stage data-tone={tone} className={`hero-scroll-stage hero-runway relative w-full overflow-visible ${className}`} style={{ "--runway": effectiveStatic ? "100svh" : `${runway}svh` } as CSSProperties} suppressHydrationWarning>
      <div ref={stage} data-hero-viewport className={effectiveStatic ? "relative z-10 min-h-[100svh] w-full overflow-hidden m-0 p-0" : "sticky top-0 z-10 h-[100svh] w-full overflow-hidden m-0 p-0"} suppressHydrationWarning>
        <div ref={innerStage} className={effectiveStatic ? "relative w-full min-h-[100svh]" : "relative w-full h-full"}>
          <VisibilityContext.Provider value={!effectiveStatic && visible}>{children}</VisibilityContext.Provider>
        </div>
      </div>
    </section>
  );
}
