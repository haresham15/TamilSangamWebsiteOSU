"use client";

import { useState, type ReactNode } from "react";
import { useBootStore } from "@/engine/bootStore";

/**
 * Holds a hero's still over its stage until the live scene has compiled and drawn (useWarmup marks
 * `sceneId`), then fades out once and unmounts.
 */
export function HeroPosterCover({ sceneId, src, children }: { sceneId: string; src?: string; children?: ReactNode }) {
  const ready = useBootStore((s) => s.readyScenes.has(sceneId));
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <div
      aria-hidden="true"
      data-hero-poster-cover={ready ? "fading" : "on"}
      className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none ${ready ? "opacity-0" : "opacity-100"}`}
      onTransitionEnd={() => {
        if (ready) setDone(true);
      }}
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" width={1600} height={900} decoding="async" fetchPriority="high" />
      )}
      {children}
    </div>
  );
}
