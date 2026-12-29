// src/components/games/GamesHub.tsx
"use client";

import React, { useState, useCallback, useMemo } from "react";
import { SITE_FACTS } from "@/data/siteConfig";
import { motion, AnimatePresence } from "framer-motion";
import {
  HelpCircle,
  X,
  Calendar,
  Share2,
  Check,
  Clock,
  Lock,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Flame,
} from "lucide-react";
import dynamic from "next/dynamic";
import { SolluThumbnail } from "./SolluThumbnail";
import { ThodarpuThumbnail } from "./ThodarpuThumbnail";
import { AazhamThumbnail } from "./AazhamThumbnail";
import { DailyGauntletStrip } from "./DailyGauntletStrip";
import { LeaderboardLedger } from "./LeaderboardLedger";
import { ArcadeGameCard } from "./ArcadeGameCard";
import { FlagshipGameCard } from "./FlagshipGameCard";
import { ARCADE_GAMES_CATALOG } from "@/lib/games/storage";
import { useModalScrollLock } from "@/hooks/useModalScrollLock";

/** Arena-sized placeholder while a flagship game's chunk loads (no layout jump on swap). */
function GameArenaSkeleton() {
  return (
    <div role="status" aria-label="Loading game" className="w-full max-w-md mx-auto flex flex-col items-center gap-3 animate-pulse motion-reduce:animate-none">
      <div className="h-6 w-40 rounded bg-[#25173B]" />
      <div className="w-full aspect-square max-w-[20rem] rounded-xl bg-[#1E142E] border border-[rgba(125,96,166,0.3)]" />
      <div className="h-24 w-full rounded-xl bg-[#1E142E]" />
    </div>
  );
}

// Flagship games render only after a player opens one, so they stay out of the hub bundle.
const SolluWordle = dynamic(() => import("./SolluWordle").then((m) => m.SolluWordle), {
  ssr: false,
  loading: () => <GameArenaSkeleton />,
});
const ThodarpuConnections = dynamic(() => import("./ThodarpuConnections").then((m) => m.ThodarpuConnections), {
  ssr: false,
  loading: () => <GameArenaSkeleton />,
});
const AazhamGame = dynamic(() => import("./aazham/AazhamGame").then((m) => m.AazhamGame), {
  ssr: false,
  loading: () => <GameArenaSkeleton />,
});
import { Eyebrow } from "@/components/muttram/Eyebrow";
import {
  SOLLU_BIWEEKLY_EDITIONS,
  BIWEEKLY_EDITION_IDS,
  type SolluEdition,
} from "@/data/gamesData";
import {
  isEditionUnlocked,
  getUnlockCountdown,
  getCurrentBiweeklyEditionId,
  getNextBiweeklyUnlock,
  isEditionComplete,
  getEditionSolvedCount,
  normalizeEditionId,
} from "@/lib/gamesStorage";

export function GamesHub() {
  const currentLiveId = useMemo(() => getCurrentBiweeklyEditionId(), []);

  const [selectedEdition, setSelectedEdition] = useState<string>(currentLiveId);
  const [activeGame, setActiveGame] = useState<"sollu" | "thodarpu" | "aazham" | null>(null);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ed = params.get("edition");
    if (ed) {
      const norm = normalizeEditionId(ed);
      if (SOLLU_BIWEEKLY_EDITIONS[norm]) {
        setSelectedEdition(norm);
      }
    }
    const game = params.get("game");
    if (game === "sollu" || game === "thodarpu" || game === "aazham") {
      setActiveGame(game);
    }
  }, []);

  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [copiedHub, setCopiedHub] = useState<boolean>(false);
  const [solvedVersion, setSolvedVersion] = useState<number>(0);

  const handleGameSolved = () => {
    setSolvedVersion((v) => v + 1);
  };

  useModalScrollLock(isHelpOpen, () => setIsHelpOpen(false));

  const currentEditionMeta: SolluEdition =
    SOLLU_BIWEEKLY_EDITIONS[selectedEdition] || SOLLU_BIWEEKLY_EDITIONS[currentLiveId];
  const liveEditionMeta: SolluEdition =
    SOLLU_BIWEEKLY_EDITIONS[currentLiveId] || SOLLU_BIWEEKLY_EDITIONS["2026-10-A"];

  const isUnlocked = isEditionUnlocked(selectedEdition);
  const countdown = getUnlockCountdown(selectedEdition);
  const nextUnlock = getNextBiweeklyUnlock();
  const isSelectedComplete = isEditionComplete(selectedEdition);
  const isCurrentLive = selectedEdition === currentLiveId;

  // Sync selected game with URL query param without full reload
  const selectGame = useCallback((game: "sollu" | "thodarpu" | "aazham" | null) => {
    setActiveGame(game);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (game) {
        url.searchParams.set("game", game);
      } else {
        url.searchParams.delete("game");
      }
      window.history.replaceState(null, "", url.toString());

      // Scroll smoothly to games hub surface if returning or launching
      const el = document.getElementById("arcade");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, []);

  // Switch edition and update URL
  const selectEdition = useCallback((edId: string) => {
    setSelectedEdition(edId);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("edition", edId);
      window.history.replaceState(null, "", url.toString());
    }
  }, []);

  const handleShareHub = () => {
    const url = "https://tamil-sangam-website-osu.vercel.app/games";
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard
        .writeText(`Play The Sangam Arcade — Tamil Puzzles at Ohio State ✦\n${url}`)
        .then(() => {
          setCopiedHub(true);
          setTimeout(() => setCopiedHub(false), 2400);
        });
    }
  };

  return (
    <section id="games-hub" className="w-full bg-bg-sangam-deep text-ink-alabaster outline-hidden">
      {/* ---------------------------------------------------------------- */}
      {/* 1. SANDSTONE MASTHEAD BAND: bridges the warm hero into the arcade */}
      {/* ---------------------------------------------------------------- */}
      <div className="texture-khadi border-b border-accent-zari/35 bg-bg-sandstone px-4 pt-12 pb-10 text-ink-earth sm:px-8 sm:pt-20 sm:pb-12">
        <div className="mx-auto max-w-5xl">
          <header aria-labelledby="games-masthead-title" className="mb-8 border-b border-border-warm pb-8">
            {/* Status strip: cadence, edition dates & actions */}
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border-warm pb-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <Eyebrow tamil="இருவாரப் புதிர்">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="size-3" aria-hidden="true" />
                    Flagship edition
                  </span>
                </Eyebrow>

                <div className="flex flex-wrap items-center gap-x-1.5 font-sans text-sm font-semibold text-ink-earth">
                  <Calendar className="size-3.5 text-brand-purple" aria-hidden="true" />
                  <span>
                    {currentEditionMeta.editionNo} · {currentEditionMeta.periodEn}
                  </span>
                  <span lang="ta" className="font-tamil text-sm font-normal leading-[1.6] text-ink-umber">
                    ({currentEditionMeta.periodTa})
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 font-sans text-sm">
                <button
                  type="button"
                  onClick={() => setIsHelpOpen(true)}
                  className="inline-flex min-h-12 items-center gap-1.5 border border-brand-teal/40 px-4 font-semibold text-brand-teal hover:border-brand-teal underline-offset-4 transition-colors hover:text-brand-teal-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal cursor-pointer"
                >
                  <HelpCircle className="size-4" aria-hidden="true" />
                  <span>
                    Rules · <span lang="ta">வழிகாட்டி</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleShareHub}
                  className="inline-flex min-h-12 items-center gap-1.5 border border-brand-teal/40 px-4 font-semibold text-brand-teal hover:border-brand-teal underline-offset-4 transition-colors hover:text-brand-teal-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal cursor-pointer"
                >
                  {copiedHub ? <Check className="size-4" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
                  <span aria-live="polite">
                    {copiedHub ? "Copied link!" : <>Share · <span lang="ta">பகிர்</span></>}
                  </span>
                </button>
              </div>
            </div>

            {/* Masthead title */}
            <div className="pt-8">
              <h2
                id="games-masthead-title"
                className="font-serif text-4xl font-normal leading-[1.08] tracking-tight text-ink-earth sm:text-6xl"
              >
                The Sangam Arcade
              </h2>
              <p lang="ta" className="mt-2 font-tamil text-xl leading-[1.6] text-brand-purple sm:text-2xl">
                களஞ்சியம் · தமிழ்ப் புதிர்கள்
              </p>
              <p className="mt-3 max-w-xl font-sans text-sm leading-relaxed text-ink-umber sm:text-base">
                {SITE_FACTS.dailyGameCount} daily puzzles, plus 3 flagship editions on the 1st and 15th of every month, rooted in Tamil heritage, cinema, and campus life.
              </p>
            </div>
          </header>

          {/* ---------------------------------------------------------------- */}
          {/* 2. ARCHIVAL FOLIO INDEX (BIWEEKLY EDITION RAIL)                  */}
          {/* ---------------------------------------------------------------- */}
          <nav aria-label="Biweekly Editions">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <Eyebrow tamil="பதிப்பைத் தேர்ந்தெடுக்கவும்">Select edition</Eyebrow>

              {nextUnlock && (
                <div className="flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.14em] tabular-nums text-ink-umber">
                  {/* Clock-derived text differs between the static prerender and the client; that drift is expected. */}
                  <span suppressHydrationWarning>
                    NEXT DROP · {String(nextUnlock.days).padStart(2, "0")}D {String(nextUnlock.hours).padStart(2, "0")}H
                  </span>
                </div>
              )}
            </div>

            {/* Continuous baseline rail with horizontal scroll on mobile */}
            <div className="relative">
              {/* Mobile horizontal scroll fade edges */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-5 bg-gradient-to-r from-bg-sandstone to-transparent sm:hidden"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-bg-sandstone to-transparent sm:hidden"
              />

              <div className="flex items-end overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <div className="flex min-w-full items-stretch">
                  {BIWEEKLY_EDITION_IDS.map((edId) => {
                    const meta = SOLLU_BIWEEKLY_EDITIONS[edId];
                    const unlocked = isEditionUnlocked(edId);
                    const isSelected = selectedEdition === edId;
                    const isLive = edId === currentLiveId;
                    const solved = isEditionComplete(edId);
                    const numeral = meta.editionNo.replace(/^NO\.\s*/i, "");
                    const dateRange = meta.periodEn.split(",")[0];
                    const unlockLabel = `Unlocks ${dateRange.split("–")[0].trim()}`;

                    return (
                      <button
                        key={edId}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => selectEdition(edId)}
                        className={`group relative flex min-w-[104px] flex-1 flex-col items-center justify-end px-2 pt-5 pb-3.5 text-center transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg-sandstone ${
                          unlocked
                            ? "cursor-pointer border-b border-[rgba(74,37,116,0.25)]"
                            : "cursor-not-allowed border-b border-dashed border-[rgba(74,37,116,0.2)]"
                        }`}
                      >
                        {/* Live micro-label floating cleanly above numeral */}
                        {isLive && (
                          <span className="mb-1 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-brand-teal-hover">
                            LIVE
                          </span>
                        )}

                        {/* Numeral + status dot */}
                        <div
                          className={`relative inline-flex items-center justify-center gap-1.5 transition duration-200 ${
                            unlocked
                              ? isSelected
                                ? "text-brand-purple"
                                : "text-ink-earth/85 group-hover:-translate-y-0.5 group-hover:text-brand-purple"
                              : "text-ink-umber opacity-35"
                          }`}
                        >
                          <span className="font-serif text-2xl leading-none tracking-tight tabular-nums sm:text-[26px]">
                            {numeral}
                          </span>

                          {!isLive && solved ? (
                            <Check
                              className={`size-3 shrink-0 ${isSelected ? "text-brand-purple" : "text-brand-teal"}`}
                              aria-label="Solved"
                            />
                          ) : null}
                        </div>

                        {/* Date range (or crossfade to unlock date on hover for locked editions) */}
                        {unlocked ? (
                          <span
                            className={`mt-1.5 block whitespace-nowrap font-mono text-xs tracking-[0.05em] transition-colors duration-200 ${
                              isSelected
                                ? "font-medium text-brand-purple/80"
                                : "text-ink-umber/80 group-hover:text-brand-purple/75"
                            }`}
                          >
                            {dateRange}
                          </span>
                        ) : (
                          <span className="relative mt-1.5 block h-3.5 w-full overflow-hidden whitespace-nowrap font-mono text-xs tracking-[0.05em] text-ink-umber opacity-35 transition-opacity duration-200 group-hover:opacity-65 group-focus-visible:opacity-65">
                            <span className="block transition-opacity duration-200 group-hover:opacity-0 group-focus-visible:opacity-0">
                              {dateRange}
                            </span>
                            <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                              {unlockLabel}
                            </span>
                          </span>
                        )}

                        {/* Selected 2px sliding rail bar + 4px rotated diamond */}
                        {isSelected && (
                          <motion.span
                            layoutId="edition-rail"
                            transition={{ type: "spring", stiffness: 380, damping: 32 }}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-2 -bottom-px h-[2px] bg-brand-purple"
                          >
                            <span className="absolute left-1/2 top-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-brand-purple" />
                          </motion.span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </nav>
        </div>
      </div>

      <div className="mx-auto box-content max-w-5xl px-4 py-12 sm:px-8 sm:py-16">

        {/* ---------------------------------------------------------------- */}
        {/* 3. CONDITIONAL VIEW: CARDS CATALOG VS FOCUSED GAME ARENA          */}
        {/* ---------------------------------------------------------------- */}
        {activeGame === null ? (
          /* ============================================================== */
          /* 3A. MASSIVE GAMES CARDS EXHIBITION                             */
          /* ============================================================== */
          <div className="w-full">
            {/* Edition Context Banner */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-card-dark border border-border-zari-muted mb-6 text-xs font-mono text-ink-alabaster">
              <div className="flex items-center gap-2">
                <span className="font-bold text-accent-zari">
                  {currentEditionMeta.editionNo}: {currentEditionMeta.periodEn}
                </span>
                <span className="text-ink-sand/40 hidden sm:inline" aria-hidden="true">|</span>
                <span lang="ta" className="font-tamil text-ink-sand hidden sm:inline">
                  {currentEditionMeta.periodTa}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {isUnlocked ? (
                  isSelectedComplete ? (
                    <span className="inline-flex items-center gap-1 text-brand-teal-dark font-bold">
                      <Check className="size-3.5" />
                      <span>Edition solved</span>
                    </span>
                  ) : isCurrentLive ? (
                    <span className="inline-flex items-center gap-1.5 text-accent-zari font-bold">
                      <Flame className="size-3.5 text-accent-zari" />
                      <span>Current Biweekly Window</span>
                    </span>
                  ) : (
                    <span className="text-ink-sand">Archive Edition</span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1 text-ink-sand/80">
                    <Lock className="size-3" />
                    <span>Locked (Unlocks in {countdown.days}d {countdown.hours}h)</span>
                  </span>
                )}
              </div>
            </div>

            {/* Daily Gauntlet Completion Strip */}
            <DailyGauntletStrip />

            {/* ============================================================== */}
            {/* CATEGORY 1: LOGIC & GEOMETRY · தர்க்கம் & வடிவியல்               */}
            {/* ============================================================== */}
            <div className="mb-14">
              <div className="flex items-baseline justify-between pb-3 mb-6 border-b border-accent-bronze-dark/20">
                <div>
                  <span className="text-xs font-mono uppercase tracking-widest text-accent-zari font-bold block mb-1">
                    SECTION 01 · <span lang="ta" className="font-tamil normal-case tracking-normal">தர்க்க விளையாட்டுகள்</span>
                  </span>
                  <h3 className="text-3xl sm:text-4xl font-serif font-normal text-ink-alabaster">
                    Logic & Geometry
                    <span lang="ta" className="text-sm sm:text-base font-sans text-accent-bronze-dark font-normal ml-2" style={{ letterSpacing: 0 }}>
                      (புதிர் & கணிதம்)
                    </span>
                  </h3>
                </div>
                <span className="text-xs font-mono text-ink-sand/70 hidden sm:inline">
                  New every day
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5">
                {ARCADE_GAMES_CATALOG.filter((g) => g.category === "logic").map((game, i) => (
                  <div key={game.slug} className={i % 3 === 0 ? "lg:col-span-7" : "lg:col-span-5"}>
                    <ArcadeGameCard meta={game} />
                  </div>
                ))}
              </div>
            </div>

            {/* ============================================================== */}
            {/* CATEGORY 2: WORDS & CULTURE · சொல் & பண்பாடு                   */}
            {/* ============================================================== */}
            <div className="mb-14">
              <div className="flex items-baseline justify-between pb-3 mb-6 border-b border-accent-bronze-dark/20">
                <div>
                  <span className="text-xs font-mono uppercase tracking-widest text-accent-zari font-bold block mb-1">
                    SECTION 02 · <span lang="ta" className="font-tamil normal-case tracking-normal">சொல் புதிர்கள்</span>
                  </span>
                  <h3 className="text-3xl sm:text-4xl font-serif font-normal text-ink-alabaster">
                    Words & Culture
                    <span lang="ta" className="text-sm sm:text-base font-sans text-accent-bronze-dark font-normal ml-2" style={{ letterSpacing: 0 }}>
                      (சொல் & பண்பாடு)
                    </span>
                  </h3>
                </div>
                <span className="text-xs font-mono text-ink-sand/70 hidden sm:inline">
                  Tamil & Tanglish Lexicon
                </span>
              </div>

              {/* Biweekly Flagship Originals (Sollu, Thodarbu, Aazham) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 mb-4 sm:mb-5">
                {/* CARD 1: 01 SOLLU · சொல்லு */}
                <FlagshipGameCard
                  lead
                  gameKey="sollu"
                  titleEn="Sollu"
                  titleTa="சொல்லு"
                  eyebrowEn="The Cultural Wordle"
                  badgeText="BIWEEKLY"
                  accentColor="#C79347"
                  hoverBorderColor="hover:border-accent-zari"
                  description="Guess the secret 5-letter cultural word in 6 attempts. Featuring Tanglish cinema and classical Tamil Akshara editions."
                  thumbnail={<SolluThumbnail />}
                  actionText={`Play Edition ${currentEditionMeta.editionNo}`}
                  originalGame="Wordle"
                  originalGameSubtitle="Daily 5-Letter Secret Word"
                  originalGameDescription="Guess a hidden 5-letter English word in 6 attempts with color-coded tile feedback."
                  alteredTamilVersion="Tanglish & Akshara Tamil Wordle (சொல்லு)"
                  alteredTamilTwist="Dual-mode engine: Tanglish colloquial cinema edition and authentic Tamil Akshara Uyirmei mode decomposing compound characters by grapheme clusters."
                  onSelect={() => selectGame("sollu")}
                />

                {/* CARD 2: 02 THODARPU CONNECTIONS · தொடர்பு */}
                <FlagshipGameCard
                  gameKey="thodarpu"
                  titleEn="Thodarbu"
                  titleTa="தொடர்பு"
                  eyebrowEn="Cultural Connections"
                  badgeText="BIWEEKLY"
                  accentColor="#2BB5A8"
                  hoverBorderColor="hover:border-brand-teal-dark"
                  description="Find four groups of four culturally connected items across cinema lore, Carnatic ragas, and traditions."
                  thumbnail={<ThodarpuThumbnail />}
                  actionText={`Play Edition ${currentEditionMeta.editionNo}`}
                  originalGame="NYT Connections"
                  originalGameSubtitle="4 Groups of 4 Items"
                  originalGameDescription="Identify four distinct groups of four related items with tricky multi-meaning overlaps."
                  alteredTamilVersion="Cultural 4×4 Connections (பண்பாட்டுத் தொடர்பு)"
                  alteredTamilTwist="Sort 16 cultural cards across Carnatic music ragas, Chola temple architecture, Mani Ratnam cinema, and Tamil Nadu festivals with clever cultural red herrings."
                  onSelect={() => selectGame("thodarpu")}
                />

                {/* CARD 3: 03 AAZHAM · ஆழம் */}
                <FlagshipGameCard
                  gameKey="aazham"
                  titleEn="Aazham"
                  titleTa="ஆழம்"
                  eyebrowEn="Rarest-Answer Trivia"
                  badgeText="7,000m DIVE"
                  accentColor="#C79347"
                  hoverBorderColor="hover:border-accent-zari"
                  description="7 cultural prompts under 25s. The rarest answer sinks you deeper toward the ancient Kumari Kandam seabed."
                  thumbnail={<AazhamThumbnail />}
                  actionText="Dive 7,000m"
                  originalGame="Rarest-Answer Trivia"
                  originalGameSubtitle="Pointless / Obscure Knowledge"
                  originalGameDescription="Name the least commonly known valid answer from a category to achieve the lowest possible score."
                  alteredTamilVersion="7,000m Deep Cultural Seabed Dive (ஆழம்)"
                  alteredTamilTwist="Rapid 25-second rounds where rarer authentic Tamil cultural answers propel your submarine deeper past Mariana depths toward the sunken continent of Kumari Kandam."
                  onSelect={() => selectGame("aazham")}
                />
              </div>

              {/* Daily Word Puzzles Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 sm:gap-5">
                {ARCADE_GAMES_CATALOG.filter((g) => g.category === "words").map((game, i) => (
                  <div key={game.slug} className={i < 2 ? "lg:col-span-3" : "lg:col-span-2 sm:last:col-span-2"}>
                    <ArcadeGameCard meta={game} />
                  </div>
                ))}
              </div>
            </div>

            {/* ============================================================== */}
            {/* CATEGORY 3: KOLLYWOOD & GEOGRAPHY · திரை & நிலவியல்            */}
            {/* ============================================================== */}
            <div className="mb-10">
              <div className="flex items-baseline justify-between pb-3 mb-6 border-b border-[rgba(125,96,166,0.3)]">
                <div>
                  <span className="text-xs font-mono uppercase tracking-widest text-action-primary font-bold block mb-1">
                    SECTION 03 · <span lang="ta" className="font-tamil normal-case tracking-normal">சினிமா & நிலவியல்</span>
                  </span>
                  <h3 className="text-3xl sm:text-4xl font-serif font-normal text-text-primary">
                    Kollywood & Geography
                    <span lang="ta" className="text-sm sm:text-base font-sans text-[#E5B869] font-normal ml-2" style={{ letterSpacing: 0 }}>
                      (திரை & தமிழகம்)
                    </span>
                  </h3>
                </div>
                <span className="text-xs font-mono text-text-secondary/70 hidden sm:inline">
                  38 Districts & Kollywood Classics
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {ARCADE_GAMES_CATALOG.filter((g) => g.category === "kollywood").map((game, i) => (
                  <div key={game.slug} className={i === 0 ? "sm:col-span-2" : ""}>
                    <ArcadeGameCard meta={game} />
                  </div>
                ))}
              </div>
            </div>

            {/* Campus Overall Leaderboard Ledger */}
            <div className="mt-12 pt-8 border-t border-[rgba(125,96,166,0.3)]">
              <LeaderboardLedger
                editionId={selectedEdition}
                gameId="sollu"
                variant="dark"
                title="Campus Arcade Ledger · All-Time"
                defaultScope="overall"
                overallOnly
              />
            </div>
          </div>
        ) : (
          /* ============================================================== */
          /* 3B. FOCUSED ACTIVE GAME ARENA                                  */
          /* ============================================================== */
          <div className="w-full">
            {/* Elegant Back Navigation Bar */}
            <div className="flex items-center justify-between pb-6 mb-8 border-b border-[rgba(125,96,166,0.25)] select-none">
              <button
                onClick={() => selectGame(null)}
                className="inline-flex min-h-11 items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-text-primary/75 hover:text-action-primary active:scale-95 transition py-2 px-3.5 -ml-3.5 rounded-lg hover:bg-[#25173B] border border-transparent hover:border-[rgba(125,96,166,0.25)]"
              >
                <ArrowLeft className="size-4 shrink-0" />
                <span>
                  All Games
                  <span className="hidden sm:inline">
                    {" · "}
                    <span lang="ta" className="normal-case tracking-normal font-tamil">அனைத்து புதிர்கள்</span>
                  </span>
                </span>
              </button>

              <div className="flex items-center gap-4 text-xs font-mono">
                <span className="font-bold text-text-primary">
                  {activeGame === "sollu"
                    ? "01 Sollu (சொல்லு)"
                    : activeGame === "thodarpu"
                    ? "02 Thodarpu (தொடர்பு)"
                    : "03 Aazham (ஆழம்)"}
                  <span className="text-action-primary ml-2">[{currentEditionMeta.editionNo}]</span>
                </span>
                <span className="text-text-primary/30 hidden sm:inline">|</span>
                <button
                  onClick={() =>
                    selectGame(
                      activeGame === "sollu"
                        ? "thodarpu"
                        : activeGame === "thodarpu"
                        ? "aazham"
                        : "sollu"
                    )
                  }
                  aria-label={`Next game: ${
                    activeGame === "sollu" ? "Thodarpu" : activeGame === "thodarpu" ? "Aazham" : "Sollu"
                  }`}
                  className="tap-target inline-flex items-center justify-center gap-1 min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 -my-2 sm:my-0 rounded-lg text-text-primary/65 hover:text-action-primary active:scale-95 font-semibold transition"
                >
                  <span className="hidden sm:inline">
                    Next:{" "}
                    {activeGame === "sollu"
                      ? "02 Thodarpu"
                      : activeGame === "thodarpu"
                      ? "03 Aazham"
                      : "01 Sollu"}
                  </span>
                  <ArrowRight className="size-3" />
                </button>
              </div>
            </div>

            {/* Active Game Component Canvas */}
            <div className="w-full bg-[#140C20] min-h-[520px] px-4 sm:px-6 py-6 flex items-center justify-center overflow-hidden">
              {isUnlocked ? (
                activeGame === "sollu" ? (
                  <SolluWordle
                    key={`sollu-${selectedEdition}-${solvedVersion}`}
                    editionKey={selectedEdition}
                    onSolved={handleGameSolved}
                  />
                ) : activeGame === "thodarpu" ? (
                  <ThodarpuConnections
                    key={`thodarpu-${selectedEdition}-${solvedVersion}`}
                    editionKey={selectedEdition}
                    onSolved={handleGameSolved}
                  />
                ) : (
                  <AazhamGame
                    key={`aazham-${selectedEdition}-${solvedVersion}`}
                    editionId={selectedEdition}
                    onSolved={handleGameSolved}
                    onBackToArcade={() => selectGame(null)}
                  />
                )
              ) : (
                /* Locked Edition Teaser with Biweekly Countdown */
                <div className="sangam-chamfer w-full max-w-md mx-auto p-8 bg-bg-sangam-deep/80 border border-action-primary/30 text-center">
                  <div className="size-14 mx-auto mb-4 bg-[#140C20] border border-action-primary/25 text-action-primary flex items-center justify-center">
                    <Lock className="size-7" />
                  </div>

                  <span className="font-mono text-xs uppercase tracking-widest text-action-primary font-bold block mb-1">
                    LOCKED BIWEEKLY EDITION · <span lang="ta" className="font-tamil normal-case tracking-normal">எதிர்காலப் புதிர்</span>
                  </span>

                  <h3 className="font-serif text-2xl font-bold text-text-primary mb-1">
                    {currentEditionMeta.editionNo} · {currentEditionMeta.periodEn}
                  </h3>

                  <p lang="ta" className="font-tamil text-base text-text-primary/80 mb-4 font-semibold">
                    {currentEditionMeta.periodTa}
                  </p>

                  <div className="flex items-center justify-center gap-2 py-2.5 px-4 bg-[#140C20]/70 border border-accent-zari/25 mb-6 text-sm font-mono text-text-primary">
                    <Clock className="size-4 text-action-primary" />
                    <span>
                      Unlocks in {countdown.days}d {countdown.hours}h
                    </span>
                  </div>

                  <button
                    onClick={() => selectEdition(currentLiveId)}
                    className="sangam-chamfer-sm w-full py-3 px-4 bg-[#140C20] hover:bg-action-primary hover:text-[#140C20] text-text-primary font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer"
                  >
                    Play Current Biweekly Edition ({liveEditionMeta.editionNo})
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ---------------------------------------------------------------- */}
        {/* 4. HOW TO PLAY CURTAIN                                           */}
        {/* ---------------------------------------------------------------- */}
        <AnimatePresence>
          {isHelpOpen && (
            <div className="sangam-curtain z-50 flex items-center justify-center p-4 sm:p-8">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="text-text-primary max-w-2xl w-full p-2 sm:p-4 relative max-h-[88vh] overflow-y-auto"
              >
                <div className="flex items-start justify-between gap-4 pb-4">
                  <div>
                    <h3 className="font-serif text-2xl sm:text-3xl font-normal mb-1">How to Play The Sangam Arcade</h3>
                    <p lang="ta" style={{ letterSpacing: 0 }} className="font-tamil text-sm text-action-primary font-medium">விதிமுறைகள் மற்றும் வழிகாட்டி</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsHelpOpen(false)}
                    className="sangam-bracket min-h-12 px-3 py-1.5 font-mono text-xs uppercase tracking-[0.16em] text-accent-zari hover:text-ink-alabaster transition-colors cursor-pointer shrink-0 flex items-center gap-1.5"
                  >
                    <span>ESC / CLOSE</span>
                    <X className="size-3.5" />
                  </button>
                </div>
                <div className="sangam-hairline mb-6" aria-hidden="true" />

                <div className="space-y-6 text-sm font-sans leading-relaxed text-text-primary/85">
                  <div className="border-b border-accent-bronze-dark/25 pb-6">
                    <h4 className="font-serif text-xl font-normal text-ink-alabaster mb-2">
                      Biweekly Release Schedule · <span lang="ta" className="font-tamil">இருவார அட்டவணை</span>
                    </h4>
                    <p className="text-sm text-text-primary/85">
                      A brand-new edition of Sollu and Thodarpu drops twice every month (on the <strong>1st</strong> and <strong>15th</strong> at 00:00 midnight). You can freely replay previous editions from the archive bar above.
                    </p>
                  </div>

                  <div className="border-b border-accent-bronze-dark/25 pb-6">
                    <h4 className="font-serif text-xl font-normal text-ink-alabaster mb-2">
                      01 Sollu (<span lang="ta" className="font-tamil">சொல்லு</span>) · The Cultural Wordle
                    </h4>
                    <p className="mb-2">
                      Guess the secret 5-letter Tanglish word or variable-length Tamil Akshara word in 6 attempts.
                    </p>
                    <ul className="list-none border-l-2 border-accent-zari/50 pl-4 space-y-2 text-sm">
                      <li><strong className="text-brand-teal-dark">Green (🟩):</strong> Letter is in the word and in the correct spot.</li>
                      <li><strong className="text-accent-zari">Yellow (🟨):</strong> Letter is in the word but in the wrong spot.</li>
                      <li><strong className="text-ink-sand">Gray (⬛):</strong> Letter is not in the word in any spot.</li>
                    </ul>
                  </div>

                  <div className="border-b border-accent-bronze-dark/25 pb-6">
                    <h4 className="font-serif text-xl font-normal text-ink-alabaster mb-2">
                      02 Thodarpu (<span lang="ta" className="font-tamil">தொடர்பு</span>) · Cultural Connections
                    </h4>
                    <p className="mb-2">
                      Find 4 groups of 4 culturally connected tiles without making 4 mistakes.
                    </p>
                    <ul className="list-none border-l-2 border-accent-zari/50 pl-4 space-y-2 text-sm">
                      <li>Select 4 tiles and press <strong>Submit · <span lang="ta">சரிபார்</span></strong>.</li>
                      <li>Categories range in difficulty from <strong>Straightforward 🟨</strong>, <strong>Medium 🟩</strong>, <strong>Challenging 🟧</strong>, to <strong>Tricky 🟦</strong>.</li>
                      <li>Turn on <strong>Cultural Hints</strong> for non-spoiler definitions of classical instruments, dishes, and cinema lore.</li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-serif text-xl font-normal text-ink-alabaster mb-2">
                      03 Aazham (<span lang="ta" className="font-tamil">ஆழம்</span>) · Rarest-Answer Trivia
                    </h4>
                    <p className="mb-2">
                      Answer 7 cultural prompts under a 25-second countdown. The rarer your valid answer, the deeper you sink toward Kumari Kandam (up to 7,000 meters).
                    </p>
                    <ul className="list-none border-l-2 border-accent-zari/50 pl-4 space-y-2 text-sm">
                      <li><strong className="text-accent-zari">Over-Smart Trap (15pt):</strong> Avoid the second most obvious answer everyone tries to be sneaky with.</li>
                      <li><strong className="text-brand-lavender">The Deep (60pt) & Sunken City (85pt):</strong> Rewards deep cultural literacy and regional Tamil heritage.</li>
                      <li><strong className="text-action-primary">Valampuri Pearl (100pt):</strong> Flawless deep cuts that plunge you +1,000 meters toward the seabed.</li>
                    </ul>
                  </div>
                </div>

                <div className="sangam-hairline mt-8 mb-5" aria-hidden="true" />
                <div className="flex justify-end">
                  <button
                    onClick={() => setIsHelpOpen(false)}
                    className="sangam-chamfer-sm px-6 py-2.5 bg-brand-teal hover:bg-brand-teal-hover text-ink-alabaster text-xs font-bold font-mono uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Got It · தொடங்குக
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
