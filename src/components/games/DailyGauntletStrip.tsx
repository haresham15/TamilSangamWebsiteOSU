// src/components/games/DailyGauntletStrip.tsx
"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Trophy, Flame, ArrowRight, CheckCircle2 } from "lucide-react";
import { getDailyGauntletSummary, ARCADE_GAMES_CATALOG, type ArcadeGameSlug } from "@/lib/games/storage";
import { getDailyDateString } from "@/lib/games/seed";

export function DailyGauntletStrip() {
  const [summary, setSummary] = useState(() => getDailyGauntletSummary());
  const dailyDate = getDailyDateString();

  useEffect(() => {
    setSummary(getDailyGauntletSummary(dailyDate));
    // Listen for storage changes across tabs or game completions
    const handleStorage = () => {
      setSummary(getDailyGauntletSummary(dailyDate));
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [dailyDate]);

  const { totalGames, solvedCount, isGauntletComplete, nextUnplayedSlug } = summary;
  const pct = Math.round((solvedCount / totalGames) * 100);

  const nextGameMeta = nextUnplayedSlug
    ? ARCADE_GAMES_CATALOG.find((g) => g.slug === nextUnplayedSlug)
    : null;

  return (
    <div className="sangam-chamfer w-full mb-10 p-5 sm:p-6 bg-bg-sangam-deep/80 border border-accent-zari/30 text-ink-alabaster">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        {/* Left: Gauntlet Title & Segmented Arc */}
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 bg-[#140C20] border border-accent-zari/30 text-accent-zari flex items-center justify-center shrink-0">
            {isGauntletComplete ? (
              <CheckCircle2 className="w-6 h-6 text-[#10B981]" />
            ) : (
              <Trophy className="w-6 h-6" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-accent-zari font-bold">
                DAILY GAUNTLET
              </span>
              <span className="text-[10px] font-mono text-ink-sand/60">·</span>
              <span lang="ta" className="text-xs text-accent-bronze-dark" style={{ letterSpacing: 0 }}>
                தினசரி களஞ்சியம்
              </span>
            </div>

            <h3 className="text-xl sm:text-2xl font-serif font-medium text-ink-alabaster mt-0.5">
              {solvedCount} of {totalGames} Solved Today
            </h3>
          </div>
        </div>

        {/* Middle: Progress Bar with 12 Segments */}
        <div className="w-full md:w-64 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-ink-sand">Gauntlet Completion</span>
            <span className="text-accent-zari font-bold">{pct}%</span>
          </div>

          <div className="grid grid-cols-12 gap-1 h-1.5 overflow-hidden bg-bg-sangam-deep">
            {Array.from({ length: totalGames }).map((_, idx) => (
              <div
                key={idx}
                className={`h-full transition-colors duration-300 ${
                  idx < solvedCount
                    ? "bg-accent-zari"
                    : "bg-bg-sangam-deep/60"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Right: Quick Action Button */}
        <div className="shrink-0 w-full md:w-auto">
          {nextGameMeta ? (
            <Link
              href={`/games/${nextGameMeta.slug}`}
              className="sangam-chamfer-sm w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-brand-teal text-ink-alabaster font-medium text-xs font-mono uppercase tracking-wider hover:bg-brand-teal-hover transition-colors group"
            >
              <span>Play Next: {nextGameMeta.titleEn}</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </Link>
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 font-mono text-xs font-bold text-[#10B981]">
              <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
              <span>All 12 Solved! Daily Master</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
