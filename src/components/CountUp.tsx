"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";

interface CountUpProps {
  to: number;
  from?: number;
  /** Seconds, capped at 0.8 so a reader never catches a half-counted number for long. */
  duration?: number;
  className?: string;
}

/**
 * Counts up once when it scrolls into view. The markup always holds the real number: it is only
 * swapped for the starting value when the element is still below the fold after mount.
 */
export default function CountUp({ to, from = 0, duration = 0.8, className }: CountUpProps) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || el.getBoundingClientRect().top < window.innerHeight) return;
    let frame = 0;
    const length = Math.min(duration, 0.8) * 1000;
    el.textContent = String(from);
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      // Real elapsed time, so a device dropping frames still finishes on schedule.
      const start = performance.now();
      const tick = () => {
        const t = Math.min((performance.now() - start) / length, 1);
        el.textContent = String(Math.round(from + (to - from) * (1 - (1 - t) ** 3)));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = String(to);
    };
  }, [to, from, duration, reduced]);

  return (
    <span ref={ref} className={className}>
      {to}
    </span>
  );
}
