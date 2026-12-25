"use client";

import { useEffect, useRef, type HTMLAttributes, type ReactNode } from "react";

/**
 * One observer for the page: items that enter together are staggered 90 ms apart.
 * Server markup is fully visible. Only elements still below the fold after mount are hidden first,
 * so nothing is lost without scripts, in Lite mode or with reduced motion.
 */
let observer: IntersectionObserver | null = null;
const shared = () =>
  (observer ??= new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach(({ target }, i) => {
          (target as HTMLElement).style.setProperty("--reveal-delay", `${Math.min(i, 5) * 90}ms`);
          target.setAttribute("data-reveal", "in");
          observer?.unobserve(target);
        });
    },
    // Everything above the fold line counts as seen, so a jump down the page never leaves blanks behind.
    { rootMargin: "1000000px 0px -8% 0px" }
  ));

interface RevealProps extends HTMLAttributes<HTMLElement> {
  as?: "div" | "li" | "article" | "figure" | "section";
  /** rise = short lift and fade; clip = a photo opening from its lower edge. */
  kind?: "rise" | "clip";
  children: ReactNode;
}

export function Reveal({ as = "div", kind = "rise", children, ...rest }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const Tag = as as "div"; // same props for every tag above

  useEffect(() => {
    const el = ref.current;
    if (!el || document.documentElement.classList.contains("sangam-fallback")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.setAttribute("data-reveal", "wait");
    const io = shared();
    io.observe(el);
    return () => {
      io.unobserve(el);
      el.removeAttribute("data-reveal");
    };
  }, []);

  return (
    <Tag ref={ref} data-reveal-kind={kind} {...rest}>
      {children}
    </Tag>
  );
}
