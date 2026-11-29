"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { LeaderboardEntry } from "@/app/api/leaderboard/route";

export const PLAYER_STORAGE_KEY = "osu_tamil_sangam_player_v1";
const PLAYER_UPDATED_EVENT = "sangam-player-updated";

export interface PlayerPass {
  playerId: string;
  displayName: string;
}

export interface UseLeaderboardOptions {
  editionId: string;
  gameId: string;
  scope?: "game" | "overall";
  enabled?: boolean;
}

export interface SubmitScoreResult {
  ok: boolean;
  needsName?: boolean;
  rank?: number | null;
  overallRank?: number | null;
  improved?: boolean;
  error?: string;
}

function generatePlayerId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `player-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readPlayerPass(): PlayerPass {
  if (typeof window === "undefined") {
    return { playerId: "", displayName: "" };
  }
  try {
    const raw = window.localStorage.getItem(PLAYER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerPass>;
      if (parsed.playerId && typeof parsed.playerId === "string") {
        return {
          playerId: parsed.playerId,
          displayName: typeof parsed.displayName === "string" ? parsed.displayName : "",
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }
  const fresh: PlayerPass = {
    playerId: generatePlayerId(),
    displayName: "",
  };
  try {
    window.localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage write errors
  }
  return fresh;
}

function writePlayerPass(next: PlayerPass): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(PLAYER_UPDATED_EVENT, { detail: next }));
  } catch {
    // Ignore storage write errors
  }
}

export function useLeaderboard({
  editionId,
  gameId,
  scope = "game",
  enabled = true,
}: UseLeaderboardOptions) {
  const [player, setPlayer] = useState<PlayerPass>({ playerId: "", displayName: "" });
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [currentPlayer, setCurrentPlayer] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [configured, setConfigured] = useState<boolean>(true);
  const [lastSubmitResult, setLastSubmitResult] = useState<SubmitScoreResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Hydrate player pass after mount (SSR-safe) and sync across components when displayName changes
  useEffect(() => {
    queueMicrotask(() => {
      setPlayer(readPlayerPass());
    });
    const handleSync = (event: Event) => {
      const custom = event as CustomEvent<PlayerPass>;
      if (custom.detail?.playerId) {
        setPlayer(custom.detail);
      } else {
        setPlayer(readPlayerPass());
      }
    };
    window.addEventListener(PLAYER_UPDATED_EVENT, handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener(PLAYER_UPDATED_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const params = new URLSearchParams({ scope });
      if (scope === "game") {
        params.set("editionId", editionId);
        params.set("gameId", gameId);
      }
      if (player.playerId) {
        params.set("playerId", player.playerId);
      }

      const res = await fetch(`/api/leaderboard?${params.toString()}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        entries?: LeaderboardEntry[];
        currentPlayer?: LeaderboardEntry | null;
        configured?: boolean;
      };
      setEntries(Array.isArray(data.entries) ? data.entries : []);
      setCurrentPlayer(data.currentPlayer ?? null);
      setConfigured(data.configured !== false);
    } catch (err) {
      if ((err as { name?: string })?.name !== "AbortError") {
        console.error("[useLeaderboard] refresh failed:", err);
      }
    } finally {
      setLoading(false);
    }
  }, [enabled, scope, editionId, gameId, player.playerId]);

  useEffect(() => {
    refresh();
    return () => {
      abortRef.current?.abort();
    };
  }, [refresh]);

  const setDisplayName = useCallback(
    (name: string): PlayerPass => {
      const clean = name.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
      const current = player.playerId ? player : readPlayerPass();
      const updated: PlayerPass = {
        playerId: current.playerId || generatePlayerId(),
        displayName: clean,
      };
      setPlayer(updated);
      writePlayerPass(updated);
      return updated;
    },
    [player]
  );

  const submitScore = useCallback(
    async (score: number, overrideName?: string): Promise<SubmitScoreResult> => {
      const activePlayer = overrideName !== undefined ? setDisplayName(overrideName) : player.playerId ? player : readPlayerPass();

      if (!activePlayer.displayName) {
        const res: SubmitScoreResult = { ok: false, needsName: true };
        setLastSubmitResult(res);
        return res;
      }

      setSubmitting(true);
      try {
        const res = await fetch("/api/leaderboard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            editionId,
            gameId,
            playerId: activePlayer.playerId,
            displayName: activePlayer.displayName,
            score,
          }),
        });

        const data = (await res.json()) as {
          ok?: boolean;
          rank?: number | null;
          overallRank?: number | null;
          improved?: boolean;
          error?: string;
        };

        if (!res.ok) {
          const fail: SubmitScoreResult = { ok: false, error: data.error || "Unable to save score" };
          setLastSubmitResult(fail);
          return fail;
        }

        const success: SubmitScoreResult = {
          ok: true,
          rank: data.rank ?? null,
          overallRank: data.overallRank ?? null,
          improved: data.improved ?? false,
        };
        setLastSubmitResult(success);
        await refresh();
        return success;
      } catch {
        const fail: SubmitScoreResult = { ok: false, error: "Network error" };
        setLastSubmitResult(fail);
        return fail;
      } finally {
        setSubmitting(false);
      }
    },
    [editionId, gameId, player, setDisplayName, refresh]
  );

  return {
    player,
    setDisplayName,
    entries,
    currentPlayer,
    loading,
    submitting,
    configured,
    lastSubmitResult,
    submitScore,
    refresh,
  };
}
