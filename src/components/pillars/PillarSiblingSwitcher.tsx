// src/components/pillars/PillarSiblingSwitcher.tsx
"use client";

import React from "react";
import Link from "next/link";
import { soundEngine } from "@/lib/soundEngine";
import { ALL_PILLARS, PillarSlug } from "@/data/pillars";
import { ArrowLeft, ChevronRight } from "lucide-react";

interface PillarSiblingSwitcherProps {
  currentSlug: PillarSlug;
}

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-teal-dark";

export function PillarSiblingSwitcher({ currentSlug }: PillarSiblingSwitcherProps) {
  return (
    <nav aria-label="Pillar Navigation Strip" className="w-full border-t border-border-zari-muted bg-bg-peacock-deep text-ink-alabaster texture-silk">
      <div className="mx-auto w-full max-w-7xl px-6 pb-28 pt-8 sm:px-10">
        <div className="flex flex-col justify-between gap-x-6 pb-4 sm:flex-row sm:items-center">
          <Link href="/#five-pillars" className={`group inline-flex min-h-12 items-center gap-2 font-sans text-sm text-accent-zari transition-colors hover:text-ink-alabaster ${FOCUS}`}>
            <ArrowLeft aria-hidden="true" className="size-4 transition-transform motion-safe:group-hover:-translate-x-1" />
            <span>Return to The Five Pillars Overview (Home)</span>
          </Link>
          <p className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-sand">THE LIVING ARCHITECTURAL PILLARS · 01–05</p>
        </div>

        <ul className="grid border-t border-border-zari-muted sm:grid-cols-3 sm:divide-x sm:divide-border-zari-muted">
          {ALL_PILLARS.map((pillar, idx) => {
            const isActive = pillar.slug === currentSlug;
            return (
              <li key={pillar.slug} className="border-b border-border-zari-muted">
                <Link
                  href={`/pillars/${pillar.slug}`}
                  aria-current={isActive ? "page" : undefined}
                  onMouseEnter={() => {
                    if (!isActive) soundEngine.playPillarHover(idx);
                  }}
                  className={`group flex h-full flex-col gap-3 px-2 py-6 transition-colors duration-state sm:px-6 sm:py-8 ${FOCUS} ${isActive ? "bg-surface-card-peacock" : "hover:bg-surface-card-peacock/60"}`}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-serif text-lg text-accent-zari">{pillar.number}</span>
                    {isActive ? (
                      <span className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-accent-zari">Current</span>
                    ) : (
                      <ChevronRight aria-hidden="true" className="size-4 text-ink-sand transition-transform motion-safe:group-hover:translate-x-1" />
                    )}
                  </span>
                  <h5 className="font-serif text-2xl font-normal leading-snug text-ink-alabaster">{pillar.titleEn}</h5>
                  <span lang="ta" className="font-tamil text-base leading-[1.6] tracking-normal text-brand-lavender">
                    {pillar.titleTa}
                  </span>
                  <span className="mt-auto font-sans text-sm text-ink-sand">{pillar.categoryLabel}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
