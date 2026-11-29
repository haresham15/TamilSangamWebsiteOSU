"use client";

import React from "react";

export interface CulturalCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "light" | "dark" | "peacock" | "parchment" | "pathirikai";
  topStripe?: "purple" | "teal" | "zari" | "kumkum" | "none";
  /** Render as a different element (e.g. "article", "li"). */
  as?: "div" | "article" | "li" | "aside";
  className?: string;
  children: React.ReactNode;
}

const VARIANT = {
  light:
    "bg-surface-card-light/85 border border-border-warm/80 text-ink-earth hover:border-brand-purple/40",
  parchment:
    "bg-surface-card-parchment/85 border border-border-warm/80 text-ink-earth",
  dark:
    "sangam-chamfer bg-surface-card-dark/45 border border-accent-zari/20 text-ink-alabaster hover:border-accent-zari/45",
  peacock:
    "sangam-chamfer bg-surface-card-peacock/45 border border-accent-zari/20 text-ink-alabaster hover:border-accent-zari/45",
  pathirikai:
    "sangam-chamfer card-pathirikai bg-bg-sangam-deep/90 border border-accent-zari/35 text-ink-alabaster",
} as const;

const STRIPE = {
  purple: "border-t-[3px] border-t-brand-purple",
  teal: "border-t-[3px] border-t-brand-teal",
  zari: "border-t-[3px] border-t-accent-zari",
  kumkum: "border-t-[3px] border-t-accent-kumkum",
  none: "",
} as const;

/**
 * CulturalCard — the one card recipe for discrete objects (events, forms, passes, featured items).
 * Do not use it to box intros, quotes, stats, lists or FAQs (composition rule R2).
 */
export function CulturalCard({
  variant = "light",
  topStripe = "none",
  as: Tag = "div",
  className = "",
  children,
  ...props
}: CulturalCardProps) {
  return (
    <Tag
      data-cultural-card="true"
      data-variant={variant}
      className={`relative overflow-hidden transition-colors duration-200 ${VARIANT[variant]} ${STRIPE[topStripe]} ${className}`.trim()}
      {...(props as React.HTMLAttributes<HTMLElement>)}
    >
      {variant === "pathirikai" &&
        (["top-2 left-2", "top-2 right-2", "bottom-2 left-2", "bottom-2 right-2"] as const).map((pos) => (
          <span
            key={pos}
            aria-hidden="true"
            className={`pointer-events-none absolute ${pos} select-none font-serif text-[10px] leading-none text-accent-zari/40`}
          >
            ❖
          </span>
        ))}
      {children}
    </Tag>
  );
}
