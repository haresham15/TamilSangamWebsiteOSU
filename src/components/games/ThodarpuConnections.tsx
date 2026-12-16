// src/components/games/ThodarpuConnections.tsx
"use client";

import React, { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Copy, Check, Shuffle, RotateCcw, Lightbulb } from "lucide-react";
import { soundEngine } from "@/lib/soundEngine";
import { LiquidGlass } from "@/components/ui/LiquidGlass";
import { LeaderboardLedger } from "./LeaderboardLedger";
import {
  THODARPU_MONTHLY_EDITIONS,
  type ThodarpuEdition,
  type ThodarpuCategory,
  type ThodarpuTile,
} from "@/data/gamesData";
import { getArcadeStorage, saveArcadeStorage } from "@/lib/gamesStorage";
import { SITE_CONFIG } from "@/data/siteConfig";

interface ThodarpuConnectionsProps {
  editionKey: string; // "2026-10" | "2026-11" | "2026-12"
  onSolved?: () => void;
}

const TIER_COLORS = {
  1: {
    bg: "bg-[#E8B94F]",
    text: "text-[#140C20]",
    border: "border-[#A6F0CF]",
    label: "Straightforward · எளிது",
    emoji: "🟨",
  },
  2: {
    bg: "bg-[#3D7A5A]",
    text: "text-[#F4F0FA]",
    border: "border-[#2E6F4E]",
    label: "Medium · நடுத்தரம்",
    emoji: "🟩",
  },
  3: {
    bg: "bg-[#B24A25]", // Semman Dark (5.00:1 contrast, D-13 resolved)
    text: "text-[#F4F0FA]",
    border: "border-[#8E3416]",
    label: "Challenging · கடினம்",
    emoji: "🟧",
  },
  4: {
    bg: "bg-[#3B4978]",
    text: "text-[#F4F0FA]",
    border: "border-[#2C375D]",
    label: "Tricky / Wordplay · நுட்பம்",
    emoji: "🟦",
  },
};

export function ThodarpuConnections({ editionKey, onSolved }: ThodarpuConnectionsProps) {
  const edition: ThodarpuEdition = useMemo(() => {
    return THODARPU_MONTHLY_EDITIONS[editionKey] || THODARPU_MONTHLY_EDITIONS["2026-10"];
  }, [editionKey]);

  // Flatten all 16 tiles
  const initialTiles: ThodarpuTile[] = useMemo(() => {
    return edition.categories.flatMap((cat: ThodarpuCategory) => cat.tiles);
  }, [edition]);

  const shuffleTiles = useCallback((tiles: ThodarpuTile[]) => {
    const shuffled = [...tiles];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const seed = Math.sin((i + 1) * 93.123) * 43758.5453;
      const r = seed - Math.floor(seed);
      const j = Math.floor(r * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }, []);

  const [solvedCategories, setSolvedCategories] = useState<ThodarpuCategory[]>([]);
  const [boardTiles, setBoardTiles] = useState<ThodarpuTile[]>(() => shuffleTiles(initialTiles));
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [mistakesRemaining, setMistakesRemaining] = useState<number>(4);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [shakeSelection, setShakeSelection] = useState<boolean>(false);
  const [showHints, setShowHints] = useState<boolean>(false);
  const [guessHistory, setGuessHistory] = useState<number[][]>([]);
  const [submittedCombos, setSubmittedCombos] = useState<string[]>([]);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  // Hydrate saved progress after mount to avoid SSR hydration mismatch (#418)
  React.useEffect(() => {
    const store = getArcadeStorage();
    const saved = store.thodarpu[editionKey];
    if (saved?.solvedTierIds?.length) {
      setSolvedCategories(
        edition.categories.filter((cat) => saved.solvedTierIds.includes(cat.tier as 1 | 2 | 3 | 4))
      );
      const remaining = initialTiles.filter((t) => {
        const cat = edition.categories.find((c) => c.titleEn === t.categoryTitle);
        return !cat || !saved.solvedTierIds.includes(cat.tier as 1 | 2 | 3 | 4);
      });
      setBoardTiles(shuffleTiles(remaining));
    } else {
      setSolvedCategories([]);
      setBoardTiles(shuffleTiles(initialTiles));
    }
    setMistakesRemaining(saved ? saved.mistakesRemaining : 4);
    setGuessHistory(saved?.guessHistory || []);
    setSelectedIds([]);
  }, [editionKey, edition.categories, initialTiles, shuffleTiles]);

  // Toggle selection
  const toggleSelect = useCallback(
    (id: string) => {
      soundEngine.playFlapFlutter(0, 1.1);
      setSelectedIds((prev) => {
        if (prev.includes(id)) {
          return prev.filter((item) => item !== id);
        }
        if (prev.length >= 4) {
          return prev; // capped at 4
        }
        return [...prev, id];
      });
    },
    []
  );

  // Shuffle remaining board tiles
  const handleShuffle = useCallback(() => {
    soundEngine.playFlapFlutter(0, 0.9);
    setBoardTiles((prev) => {
      const shuffled = [...prev];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return shuffled;
    });
  }, []);

  // Deselect all
  const handleDeselectAll = useCallback(() => {
    setSelectedIds([]);
  }, []);

  // Submit guess
  const handleSubmit = useCallback(() => {
    if (selectedIds.length !== 4) return;

    // Check if duplicate combination was already guessed
    const sortedKey = [...selectedIds].sort().join(",");
    if (submittedCombos.includes(sortedKey)) {
      setToastMessage("Already guessed! · ஏற்கனவே முயற்சித்தது");
      setTimeout(() => setToastMessage(null), 1800);
      return;
    }
    setSubmittedCombos((prev) => [...prev, sortedKey]);

    // Check which category each selected tile belongs to
    const selectedTiles = boardTiles.filter((t) => selectedIds.includes(t.id));
    const catCount: Record<string, number> = {};
    const catTiers: number[] = [];

    for (const t of selectedTiles) {
      catCount[t.categoryTitle] = (catCount[t.categoryTitle] || 0) + 1;
      // find category tier
      const foundCat = edition.categories.find((c: ThodarpuCategory) => c.titleEn === t.categoryTitle);
      if (foundCat) catTiers.push(foundCat.tier);
    }

    // Record guess history for emoji share
    const nextHistory = [...guessHistory, catTiers];
    setGuessHistory(nextHistory);

    // Check for 4 matching
    const solvedTitle = Object.keys(catCount).find((cat) => catCount[cat] === 4);
    if (solvedTitle) {
      const category = edition.categories.find((c: ThodarpuCategory) => c.titleEn === solvedTitle);
      if (category) {
        soundEngine.playBellChime();
        const nextSolved = [...solvedCategories, category];
        setSolvedCategories(nextSolved);
        setBoardTiles((prev) => prev.filter((t) => !selectedIds.includes(t.id)));
        setSelectedIds([]);

        const isWin = nextSolved.length === 4;
        const store = getArcadeStorage();
        store.thodarpu[editionKey] = {
          solvedTierIds: nextSolved.map((c) => c.tier as 1 | 2 | 3 | 4),
          guessHistory: nextHistory,
          mistakesRemaining,
          status: isWin ? "won" : "in_progress",
          completedAt: isWin ? new Date().toISOString() : undefined,
        };
        saveArcadeStorage(store);

        if (isWin) {
          onSolved?.();
        }
      }
      return;
    }

    // Check for 3 matching ("One away...")
    const oneAway = Object.values(catCount).some((cnt) => cnt === 3);
    if (oneAway) {
      setToastMessage("One away... · இன்னும் ஒன்றே ஒன்று!");
      setTimeout(() => setToastMessage(null), 1800);
    }

    // Incorrect guess
    soundEngine.playPillarHover(0); // low thump
    setShakeSelection(true);
    setTimeout(() => setShakeSelection(false), 500);

    const nextMistakes = mistakesRemaining - 1;
    setMistakesRemaining(nextMistakes);

    const isLost = nextMistakes <= 0;
    const store = getArcadeStorage();
    store.thodarpu[editionKey] = {
      solvedTierIds: solvedCategories.map((c) => c.tier as 1 | 2 | 3 | 4),
      guessHistory: nextHistory,
      mistakesRemaining: Math.max(0, nextMistakes),
      status: isLost ? "lost" : "in_progress",
      completedAt: isLost ? new Date().toISOString() : undefined,
    };
    saveArcadeStorage(store);

    if (nextMistakes <= 0) {
      // Auto-reveal remaining categories
      setToastMessage("Out of attempts! Revealing solutions...");
      setTimeout(() => {
        setSolvedCategories(edition.categories);
        setBoardTiles([]);
        setSelectedIds([]);
        setToastMessage(null);
      }, 1400);
    }
  }, [
    selectedIds,
    submittedCombos,
    boardTiles,
    edition,
    guessHistory,
    mistakesRemaining,
    solvedCategories,
    editionKey,
    onSolved,
  ]);

  // Copy GroupMe Share Card
  const copyShareResults = () => {
    const emojis = guessHistory.map((guess) => {
      return guess
        .map((tier) => TIER_COLORS[tier as 1 | 2 | 3 | 4]?.emoji || "⬜")
        .join("");
    });

    const isWin = solvedCategories.length === 4 && mistakesRemaining > 0;
    const header = `OSU Tamil Sangam · Thodarpu ${edition.editionNo} (${edition.periodEn || edition.monthEn}) ✦`;
    const score = isWin ? `Solved in ${guessHistory.length} guesses!` : `Completed with solutions`;

    const text = `${header}\n${score}\n\n${emojis.join(
      "\n"
    )}\n\nPlay: https://tamil-sangam-website-osu.vercel.app/games`;

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2400);
      });
    }
  };

  const isGameOver = solvedCategories.length === 4 || mistakesRemaining <= 0;

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center select-none">
      {/* Category Instruction */}
      <p className="text-xs sm:text-sm font-sans text-[#F4F0FA]/75 text-center mb-4">
        Create 4 groups of 4 culturally connected tiles · 4 பொருத்தமான தொகுதிகளை உருவாக்கவும்
      </p>

      {/* Floating Toast Notification */}
      <div className="h-8 mb-2">
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
            >
              <LiquidGlass
                variant="obsidian"
                intensity="subtle"
                frost="dusted"
                chamfered
                className="text-[#F4F0FA] px-4 py-1.5 text-xs font-semibold overflow-hidden"
              >
                {toastMessage}
              </LiquidGlass>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Solved Category Banners Stack */}
      <div className="w-full flex flex-col gap-2 mb-3">
        <AnimatePresence>
          {solvedCategories.map((cat) => {
            const tierStyle = TIER_COLORS[cat.tier as 1 | 2 | 3 | 4];
            return (
              <motion.div
                key={cat.titleEn}
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className={`w-full ${tierStyle.bg} ${tierStyle.text} rounded-xl p-4 text-center shadow-md flex flex-col items-center justify-center`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-sans font-bold text-sm sm:text-base tracking-wide uppercase">
                    {cat.titleEn}
                  </h4>
                  <span lang="ta" className="font-tamil text-xs opacity-85">
                    ({cat.titleTa})
                  </span>
                </div>
                <p className="font-sans text-xs tracking-wider font-semibold opacity-90 mb-1">
                  {cat.tiles.map((t: ThodarpuTile) => t.termEn).join(", ")}
                </p>
                <p className="font-sans text-[11px] opacity-75 italic max-w-lg">
                  {cat.culturalExplanation}
                </p>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Remaining Tile Grid (4x4) */}
      {boardTiles.length > 0 && (
        <div className="game-board w-full grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-6">
          {boardTiles.map((tile) => {
            const isSelected = selectedIds.includes(tile.id);
            return (
              <motion.button
                key={tile.id}
                animate={isSelected && shakeSelection ? { x: [-6, 6, -4, 4, 0] } : {}}
                transition={{ duration: 0.35 }}
                onClick={() => toggleSelect(tile.id)}
                className={`aspect-4/3 rounded-xl p-2.5 flex flex-col items-center justify-center text-center transition-all duration-150 relative cursor-pointer ${
                  isSelected
                    ? "bg-[#C79347] text-[#140C20] border border-[#E5B869] shadow-md scale-[1.02]"
                    : "bg-[#25173B] hover:bg-[#352254] hover:border-[#C79347]/60 text-[#F4F0FA] border border-[rgba(125,96,166,0.3)]"
                }`}
              >
                <span className="font-bold text-xs sm:text-sm tracking-wide leading-snug">
                  {tile.termEn}
                </span>
                <span
                  lang="ta"
                  className={`font-tamil text-[10px] mt-0.5 leading-tight ${
                    isSelected ? "text-[#140C20]/80" : "text-[#F4F0FA]/70"
                  }`}
                >
                  {tile.termTa}
                </span>

                {/* Cultural Hint Popover Badge */}
                {showHints && tile.hint && (
                  <span className="absolute -top-1.5 -right-1.5 bg-[#A6F0CF] text-[#140C20] text-[9px] px-1.5 py-0.5 rounded-full font-mono font-bold shadow-xs">
                    <span className="inline-flex items-center gap-1"><Lightbulb className="w-2.5 h-2.5 shrink-0" />{tile.hint}</span>
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Mistake Dots Ledger */}
      {!isGameOver && (
        <div className="flex items-center gap-2 mb-6">
          <span className="text-xs font-mono text-[#F4F0FA]/70 font-medium">
            Mistakes remaining · வாய்ப்புகள்:
          </span>
          <div className="flex gap-1.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <span
                key={idx}
                className={`text-sm transition-opacity duration-200 ${
                  idx < mistakesRemaining ? "text-[#A6F0CF] opacity-100" : "text-[#F4F0FA]/20 opacity-40"
                }`}
              >
                ❖
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Action Controls */}
      {!isGameOver ? (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            onClick={handleShuffle}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[rgba(125,96,166,0.25)] bg-[#140C20] hover:bg-[#25173B] text-xs font-semibold text-[#F4F0FA] transition-colors"
          >
            <Shuffle className="size-3.5" />
            <span>Shuffle · கலைத்துப் போடு</span>
          </button>

          <button
            onClick={handleDeselectAll}
            disabled={selectedIds.length === 0}
            className="px-4 py-2.5 rounded-xl border border-[rgba(125,96,166,0.25)] bg-[#140C20] hover:bg-[#25173B] disabled:opacity-40 text-xs font-semibold text-[#F4F0FA] transition-colors"
          >
            Deselect All · நீக்கு
          </button>

          <button
            onClick={() => setShowHints(!showHints)}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
              showHints
                ? "bg-[#A6F0CF] text-[#140C20] border-[#A6F0CF]"
                : "bg-[#140C20] text-[#F4F0FA]/80 border-[rgba(125,96,166,0.25)] hover:bg-[#25173B]"
            }`}
          >
            <Lightbulb className="size-3.5" />
            <span>Cultural Hints</span>
          </button>

          <button
            onClick={handleSubmit}
            disabled={selectedIds.length !== 4}
            className="px-6 py-2.5 rounded-xl bg-[#140C20] hover:bg-[#A6F0CF] hover:text-[#140C20] disabled:opacity-40 text-[#F4F0FA] text-xs font-bold transition-colors shadow-xs"
          >
            Submit · சரிபார்
          </button>
        </div>
      ) : (
        /* Game Solved or Finished Banner */
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="sangam-chamfer w-full flex flex-col items-center bg-[#1c122b]/80 p-6 border border-[#A6F0CF]/30"
        >
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="size-5 text-[#A6F0CF]" />
            <h3 className="font-serif font-bold text-xl text-[#F4F0FA]">
              {solvedCategories.length === 4 && mistakesRemaining > 0
                ? "Round Complete · வெற்றி!"
                : "Edition Finished · நிறைவு"}
            </h3>
          </div>

          <p className="text-xs font-sans text-[#F4F0FA]/75 text-center mb-4">
            {edition.monthEn} {edition.year} Edition · {guessHistory.length} guesses used
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={copyShareResults}
              className="sangam-chamfer-sm flex items-center gap-2 bg-[#A6F0CF] hover:bg-[#85E2B8] text-[#140C20] px-5 py-2.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              {copiedShare ? (
                <>
                  <Check className="size-4 text-emerald-400" />
                  <span>Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="size-4" />
                  <span>Copy Score for GroupMe/IG</span>
                </>
              )}
            </button>

            <a
              href={SITE_CONFIG.groupMeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F4F0FA]/80 hover:text-[#A6F0CF] underline underline-offset-4 px-2 py-1 transition-colors"
            >
              Post in OSU TS GroupMe ↗
            </a>

            <button
              onClick={() => {
                const shuffled = [...initialTiles];
                for (let i = shuffled.length - 1; i > 0; i--) {
                  const j = Math.floor(Math.random() * (i + 1));
                  [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
                }
                setBoardTiles(shuffled);
                setSelectedIds([]);
                setSolvedCategories([]);
                setMistakesRemaining(4);
                setGuessHistory([]);
              }}
              className="sangam-bracket flex items-center gap-1.5 px-4 py-2.5 text-xs font-mono text-[#F4F0FA]/70 hover:text-[#F4F0FA] cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              <span>Play Again</span>
            </button>
          </div>

          <div className="w-full mt-6 pt-5 border-t border-[rgba(125,96,166,0.25)]">
            <LeaderboardLedger
              editionId={editionKey}
              gameId="thodarpu"
              pendingScore={
                solvedCategories.length === 4 && mistakesRemaining > 0
                  ? 400 + mistakesRemaining * 100
                  : null
              }
              variant="dark"
            />
          </div>
        </motion.div>
      )}
    </div>
  );
}
