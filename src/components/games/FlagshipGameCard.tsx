// src/components/games/FlagshipGameCard.tsx
"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Sparkles, X, Landmark } from "lucide-react";

export interface FlagshipGameCardProps {
  gameKey: "sollu" | "thodarpu" | "aazham";
  titleEn: string;
  titleTa: string;
  eyebrowEn: string;
  badgeText: string;
  accentColor: string;
  hoverBorderColor: string;
  description: string;
  thumbnail: React.ReactNode;
  actionText: string;
  originalGame: string;
  originalGameSubtitle: string;
  originalGameDescription: string;
  alteredTamilVersion: string;
  alteredTamilTwist: string;
  onSelect: () => void;
  /** The one large card of the hub: full width, picture beside the text. */
  lead?: boolean;
}

export function FlagshipGameCard({
  titleEn,
  titleTa,
  eyebrowEn,
  badgeText,
  accentColor,
  hoverBorderColor,
  description,
  thumbnail,
  actionText,
  originalGame,
  originalGameSubtitle,
  originalGameDescription,
  alteredTamilVersion,
  alteredTamilTwist,
  onSelect,
  lead = false,
}: FlagshipGameCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  const showInfoOverlay = isHovered || isPinned;

  return (
    <div
      className={`relative block h-full group select-none ${lead ? "md:col-span-2" : ""}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <motion.article
        whileHover={{ y: -5 }}
        transition={{ type: "spring", stiffness: 350, damping: 25 }}
        onClick={onSelect}
        className={`sangam-chamfer cursor-pointer relative h-full min-h-[400px] bg-bg-sangam-deep/75 border border-accent-bronze-dark/22 p-5 flex flex-col justify-between transition-colors duration-200 text-ink-alabaster overflow-hidden ${hoverBorderColor} ${lead ? "md:grid md:grid-cols-[1.1fr_1fr] md:grid-rows-[1fr_auto] md:gap-x-10 md:p-8" : ""}`}
      >
        <div>
          {/* Top Bar: Eyebrow, Badge, Info Trigger */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-accent-bronze-dark/18">
            <span
              className="font-mono text-xs uppercase tracking-wider font-semibold"
              style={{ color: accentColor }}
            >
              {eyebrowEn}
            </span>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPinned((prev) => !prev);
                }}
                className="sangam-bracket inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono text-accent-zari hover:text-ink-alabaster transition-colors cursor-pointer"
                title="Hover or tap for Original vs Tamil comparison"
                aria-label="Show original game and Tamil adaptation info"
              >
                <Sparkles className="w-2.5 h-2.5 text-accent-zari" />
                <span>Info</span>
              </button>

              <span
                className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider"
                style={{ color: accentColor }}
              >
                <span className="w-1 h-1 rotate-45" style={{ backgroundColor: accentColor }} aria-hidden="true" />
                {badgeText}
              </span>
            </div>
          </div>

          {/* Titles */}
          <h4 className={`font-serif text-ink-alabaster font-medium tracking-tight flex items-baseline gap-2 ${lead ? "text-4xl sm:text-6xl mb-4" : "text-3xl mb-1"}`}>
            <span>{titleEn}</span>
            <span className="text-white/40">·</span>
            <span
              lang="ta"
              style={{ color: accentColor, letterSpacing: 0 }}
              className={`font-tamil font-normal ${lead ? "text-2xl sm:text-3xl" : "text-xl"}`}
            >
              {titleTa}
            </span>
          </h4>

          {/* Description */}
          <p className={`font-sans text-ink-sand leading-relaxed mb-3 ${lead ? "text-base max-w-md" : "text-sm line-clamp-3"}`}>
            {description}
          </p>
        </div>

        {/* Thumbnail Preview Area */}
        <div className={lead ? "my-1 md:col-start-2 md:row-span-2 md:row-start-1 md:self-center" : "my-1"}>{thumbnail}</div>

        {/* Resting Blueprint Hint Bar */}
        <div>
          <div className="mt-3 pt-2.5 border-t border-accent-bronze-dark/15 flex items-center justify-between text-[10px] font-mono text-ink-sand/80">
            <span className="truncate">
              <span className="text-ink-sand/50">Orig:</span>{" "}
              <span className="text-accent-bronze-dark font-medium">{originalGame}</span>
            </span>
            <span className="text-accent-zari font-medium flex items-center gap-1 shrink-0 ml-1">
              <span>Hover for info</span>
              <ArrowRight className="w-2.5 h-2.5 opacity-60 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>

          {/* Bottom action: the keyboard way in. Its click bubbles to the card, which opens the game. */}
          <button
            type="button"
            className="w-full min-h-12 cursor-pointer mt-3 pt-3 border-t border-accent-bronze-dark/20 flex items-center justify-between text-xs font-mono font-semibold"
            style={{ color: accentColor }}
          >
            <span className="group-hover:underline">{actionText}</span>
            <ArrowRight className="size-3.5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </motion.article>

      {/* ------------------------------------------------------------------ */}
      {/* QUICK LITTLE INFO CARD OVERLAY (HOVER & FOCUS & TOUCH PIN)          */}
      {/* ------------------------------------------------------------------ */}
      <AnimatePresence>
        {showInfoOverlay && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 z-30 rounded-2xl bg-[#180E27]/98 backdrop-blur-md p-5 flex flex-col justify-between border-2 border-accent-zari shadow-[0_16px_40px_rgba(0,0,0,0.65)] text-ink-alabaster"
            onClick={(e) => {
              // If user clicks on the overlay, launch the game!
              onSelect();
            }}
          >
            {/* Header */}
            <div>
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-accent-bronze-dark/25 text-xs font-mono">
                <div className="flex items-center gap-1.5 text-accent-zari font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="uppercase tracking-wider">Game Blueprint</span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full"
                    style={{ color: accentColor, backgroundColor: `${accentColor}15` }}
                  >
                    Flagship
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsPinned(false);
                      setIsHovered(false);
                    }}
                    className="p-1 rounded-md text-ink-sand hover:text-ink-alabaster hover:bg-white/10 transition-colors"
                    aria-label="Close info card"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Original Mainstream Game Inspiration */}
              <div className="rounded-xl bg-[#140C20]/80 border border-accent-bronze-dark/20 p-3 mb-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] font-mono uppercase tracking-widest text-ink-sand/80 font-bold flex items-center gap-1.5">
                    <Landmark className="w-3 h-3 text-accent-bronze-dark" />
                    <span>Original Game</span>
                  </span>
                  <span className="text-[10px] font-mono text-accent-bronze-dark font-semibold">
                    {originalGame}
                  </span>
                </div>
                <div className="text-xs font-serif font-medium text-ink-alabaster mb-0.5">
                  {originalGameSubtitle}
                </div>
                <p className="text-[11px] text-ink-sand leading-relaxed font-sans line-clamp-2">
                  {originalGameDescription}
                </p>
              </div>

              {/* Altered Tamil Cultural Transformation */}
              <div className="rounded-xl bg-[#25173B]/90 border border-brand-teal-dark/30 p-3 shadow-inner">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] font-mono uppercase tracking-widest text-brand-teal-dark font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-brand-teal-dark" />
                    <span>Tamil Adaptation</span>
                  </span>
                  <span
                    lang="ta"
                    className="text-[11px] font-sans text-brand-teal-dark"
                    style={{ letterSpacing: 0 }}
                  >
                    {titleTa}
                  </span>
                </div>
                <div className="text-xs font-serif font-medium text-ink-alabaster mb-0.5">
                  {alteredTamilVersion}
                </div>
                <p className="text-[11px] text-[#E0D7C9] leading-relaxed font-sans line-clamp-3">
                  {alteredTamilTwist}
                </p>
              </div>
            </div>

            {/* Launch Action */}
            <div className="pt-3 border-t border-accent-bronze-dark/25 flex items-center justify-between">
              <span className="text-[10px] font-mono text-ink-sand">
                Biweekly Cultural Edition
              </span>
              <button
                type="button"
                onClick={onSelect}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-accent-zari to-accent-bronze-dark text-bg-sangam-deep text-xs font-mono font-bold uppercase tracking-wider hover:brightness-110 shadow transition-all"
              >
                <span>{actionText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
