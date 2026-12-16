"use client";

import React, { useState, useEffect, useId, useRef } from "react";
import { motion } from "framer-motion";
import { useLeaderboard } from "@/hooks/useLeaderboard";

export interface LeaderboardLedgerProps {
  editionId: string;
  gameId: string;
  /** Optional score from a just-completed game; auto-submits if player has a name, or prompts inline if not */
  pendingScore?: number | null;
  /** Surface theme: 'dark' for obsidian game cards/drawers, 'light' for parchment/sandstone hub */
  variant?: "dark" | "light";
  /** Optional heading override */
  title?: string;
  /** Default tab */
  defaultScope?: "game" | "overall";
  /** Hide the THIS EDITION tab (useful on overall-only hub views) */
  overallOnly?: boolean;
  className?: string;
}

export function LeaderboardLedger({
  editionId,
  gameId,
  pendingScore = null,
  variant = "dark",
  title = "Sangam Ledger",
  defaultScope = "game",
  overallOnly = false,
  className = "",
}: LeaderboardLedgerProps) {
  const railId = useId();
  const [scope, setScope] = useState<"game" | "overall">(overallOnly ? "overall" : defaultScope);
  const [nameInput, setNameInput] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const submittedKeyRef = useRef<string | null>(null);

  const {
    player,
    setDisplayName,
    entries,
    currentPlayer,
    loading,
    submitting,
    configured,
    submitScore,
  } = useLeaderboard({
    editionId,
    gameId,
    scope,
  });

  // Auto-submit once per completed score if player already has a saved Display Name
  useEffect(() => {
    if (pendingScore === null || pendingScore === undefined) return;
    if (!player.displayName) return;

    const dedupeKey = `${editionId}:${gameId}:${pendingScore}:${player.displayName}`;
    if (submittedKeyRef.current === dedupeKey) return;
    submittedKeyRef.current = dedupeKey;

    void submitScore(pendingScore);
  }, [pendingScore, editionId, gameId, player.displayName, submitScore]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmed = nameInput.trim().slice(0, 16);
    if (!trimmed) {
      setFormError("Enter a display name (1–16 chars).");
      return;
    }

    if (pendingScore !== null && pendingScore !== undefined) {
      const res = await submitScore(pendingScore, trimmed);
      if (!res.ok) {
        setFormError(res.error || "Unable to save score.");
        return;
      }
      submittedKeyRef.current = `${editionId}:${gameId}:${pendingScore}:${trimmed}`;
    } else {
      setDisplayName(trimmed);
    }

    setNameInput("");
    setIsEditingName(false);
  };

  const isDark = variant === "dark";
  const textPrimary = isDark ? "text-[#FAF5ED]" : "text-ink-earth";
  const textMuted = isDark ? "text-[#CBBBA8]" : "text-ink-umber";
  const textAccent = isDark ? "text-[#E5B869]" : "text-accent-bronze";
  const hairlineBorder = isDark
    ? "border-[rgba(229,184,105,0.16)]"
    : "border-[rgba(74,37,116,0.15)]";
  const activeTabText = isDark ? "text-[#FAF5ED]" : "text-brand-purple";
  const activeRailBg = isDark ? "bg-[#E5B869]" : "bg-brand-purple";

  const showInlinePrompt =
    isEditingName || (pendingScore !== null && pendingScore !== undefined && !player.displayName);

  const isCurrentInTop10 =
    currentPlayer !== null && entries.some((entry) => entry.playerId === currentPlayer.playerId);

  return (
    <section
      aria-label={title}
      className={`w-full ${className}`}
    >
      {/* Header row: Title + Player Pass trigger */}
      <div className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b ${hairlineBorder}`}>
        <div className="flex items-center gap-2">
          <span className={`size-1.5 rotate-45 ${isDark ? "bg-[#E5B869]" : "bg-accent-zari"}`} aria-hidden="true" />
          <h3 className={`font-mono text-[11px] font-semibold uppercase tracking-[0.16em] ${textPrimary}`}>
            {title}
          </h3>
        </div>

        <div className="flex items-center gap-3">
          {player.displayName ? (
            <button
              type="button"
              onClick={() => {
                setNameInput(player.displayName);
                setIsEditingName((v) => !v);
                setFormError(null);
              }}
              className={`font-mono text-[10px] uppercase tracking-[0.12em] ${textMuted} hover:${textAccent} underline-offset-4 hover:underline transition-colors cursor-pointer`}
            >
              {isEditingName ? "Cancel" : `${player.displayName} · Change Name`}
            </button>
          ) : (
            !showInlinePrompt && (
              <button
                type="button"
                onClick={() => {
                  setIsEditingName(true);
                  setFormError(null);
                }}
                className={`font-mono text-[10px] uppercase tracking-[0.12em] ${textAccent} underline-offset-4 hover:underline transition-colors cursor-pointer`}
              >
                Set Name
              </button>
            )
          )}
        </div>
      </div>

      {/* Inline Name Entry / Edit */}
      {showInlinePrompt && (
        <form
          onSubmit={handleSaveName}
          className={`py-3 border-b ${hairlineBorder}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 min-w-0">
              <label
                htmlFor={`${railId}-name`}
                className={`block font-mono text-[10px] uppercase tracking-[0.14em] ${textMuted} mb-1`}
              >
                {pendingScore !== null && pendingScore !== undefined
                  ? "Enter display name to record score"
                  : "Display name (max 16 chars)"}
              </label>
              <input
                id={`${railId}-name`}
                type="text"
                maxLength={16}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="ENTER DISPLAY NAME"
                className={`w-full bg-transparent border-b ${
                  isDark
                    ? "border-[#E5B869]/50 text-[#FAF5ED] placeholder:text-[#CBBBA8]/40 focus:border-[#E5B869]"
                    : "border-brand-purple/40 text-ink-earth placeholder:text-ink-umber/40 focus:border-brand-purple"
                } py-1.5 font-mono text-base sm:text-xs uppercase tracking-[0.08em] focus:outline-none`}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`sangam-chamfer-sm shrink-0 px-4 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors cursor-pointer disabled:opacity-50 ${
                isDark
                  ? "bg-[#E5B869] text-[#140C20] hover:bg-[#efd092]"
                  : "bg-brand-purple text-ink-alabaster hover:bg-brand-purple/90"
              }`}
            >
              {submitting ? "Saving..." : pendingScore !== null && pendingScore !== undefined ? "Save Score" : "Save Name"}
            </button>
          </div>
          {formError && (
            <p className="mt-1.5 font-mono text-[10px] text-[#E06D58]">{formError}</p>
          )}
        </form>
      )}

      {/* Unboxed Typographic Scope Tabs */}
      {!overallOnly && (
        <div role="tablist" aria-label="Leaderboard scope" className={`flex items-center gap-6 border-b ${hairlineBorder}`}>
          {(
            [
              { id: "game", label: "THIS EDITION" },
              { id: "overall", label: "OVERALL" },
            ] as const
          ).map((tab) => {
            const active = scope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScope(tab.id)}
                className={`relative py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                  active ? activeTabText : `${textMuted} opacity-70 hover:opacity-100`
                }`}
              >
                {tab.label}
                {active && (
                  <motion.span
                    layoutId={`ledger-rail-${railId}`}
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 -bottom-px h-[2px] ${activeRailBg}`}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Rows */}
      <div className="divide-y divide-transparent">
        {loading && entries.length === 0 ? (
          <div className={`py-5 text-center font-mono text-[11px] uppercase tracking-[0.12em] ${textMuted}`}>
            Loading ledger...
          </div>
        ) : !configured ? (
          <div className={`py-5 text-center font-mono text-[11px] tracking-[0.06em] ${textMuted}`}>
            Leaderboard syncing offline — connect Upstash Redis in Vercel to publish campus ranks.
          </div>
        ) : entries.length === 0 ? (
          <div className={`py-5 text-center font-mono text-[11px] tracking-[0.06em] ${textMuted}`}>
            No scores recorded yet. Be the first on the ledger.
          </div>
        ) : (
          <ol className="m-0 list-none p-0">
            {entries.map((entry) => {
              const isSelf = player.playerId && entry.playerId === player.playerId;
              return (
                <li
                  key={entry.playerId}
                  className={`flex items-center justify-between gap-3 py-2.5 border-b ${hairlineBorder} ${
                    isSelf ? (isDark ? "text-[#E5B869]" : "text-brand-purple font-medium") : textPrimary
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`font-mono text-xs tabular-nums w-6 shrink-0 ${isSelf ? textAccent : textMuted}`}>
                      {String(entry.rank).padStart(2, "0")}
                    </span>
                    {isSelf && (
                      <span
                        className={`size-1.5 rotate-45 shrink-0 ${isDark ? "bg-[#E5B869]" : "bg-accent-zari"}`}
                        aria-label="You"
                      />
                    )}
                    <span className="truncate font-sans text-xs sm:text-sm">
                      {entry.name}
                    </span>
                  </div>

                  <span className={`font-mono text-xs sm:text-sm tabular-nums shrink-0 ${isSelf ? textAccent : textMuted}`}>
                    {entry.score.toLocaleString()}
                  </span>
                </li>
              );
            })}

            {/* Pinned bottom row if current player is outside Top 10 */}
            {currentPlayer && !isCurrentInTop10 && (
              <li
                className={`mt-1 flex items-center justify-between gap-3 py-2.5 border-t border-b ${
                  isDark ? "border-[#E5B869]/35 text-[#E5B869]" : "border-brand-purple/35 text-brand-purple"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs tabular-nums w-6 shrink-0">
                    {String(currentPlayer.rank).padStart(2, "0")}
                  </span>
                  <span
                    className={`size-1.5 rotate-45 shrink-0 ${isDark ? "bg-[#E5B869]" : "bg-accent-zari"}`}
                    aria-label="Your Rank"
                  />
                  <span className="truncate font-sans text-xs sm:text-sm font-medium">
                    {currentPlayer.name} (You)
                  </span>
                </div>

                <span className="font-mono text-xs sm:text-sm tabular-nums shrink-0 font-semibold">
                  {currentPlayer.score.toLocaleString()}
                </span>
              </li>
            )}
          </ol>
        )}
      </div>
    </section>
  );
}
