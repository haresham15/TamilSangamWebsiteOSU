import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MAX_SCORE = 10000;
const BAD_WORDS_RE = /\b(fuck|shit|bitch|asshole|cunt|nigger|nigga|faggot|retard|whore|slut)\b/i;

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) {
    return null;
  }
  return new Redis({ url, token });
}

function sanitizeKeySegment(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleaned || cleaned.length > 48) return null;
  return cleaned;
}

function sanitizeDisplayName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const stripped = value.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
  if (!stripped || BAD_WORDS_RE.test(stripped)) return null;
  return stripped;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  score: number;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const editionId = sanitizeKeySegment(body?.editionId);
    const gameId = sanitizeKeySegment(body?.gameId);
    const playerId = sanitizeKeySegment(body?.playerId);
    const cleanName = sanitizeDisplayName(body?.displayName);
    const rawScore = body?.score;

    if (
      !editionId ||
      !gameId ||
      !playerId ||
      !cleanName ||
      typeof rawScore !== "number" ||
      !Number.isFinite(rawScore) ||
      rawScore < 0 ||
      rawScore > MAX_SCORE
    ) {
      return NextResponse.json({ error: "Invalid leaderboard payload" }, { status: 400 });
    }

    const score = Math.round(rawScore);
    const redis = getRedisClient();

    if (!redis) {
      return NextResponse.json({
        ok: true,
        rank: null,
        overallRank: null,
        improved: false,
        configured: false,
      });
    }

    const boardKey = `lb:edition:${editionId}:${gameId}`;
    const prevBest = await redis.zscore(boardKey, playerId);
    const prevVal = prevBest !== null && prevBest !== undefined ? Number(prevBest) : 0;
    const delta = score > prevVal ? score - prevVal : 0;

    await Promise.all([
      redis.hset("lb:players", { [playerId]: cleanName }),
      redis.zadd(boardKey, { gt: true }, { score, member: playerId }),
    ]);

    if (delta > 0) {
      await redis.zincrby("lb:overall", delta, playerId);
    }

    const [rank, overallRank] = await Promise.all([
      redis.zrevrank(boardKey, playerId),
      redis.zrevrank("lb:overall", playerId),
    ]);

    return NextResponse.json({
      ok: true,
      rank: rank !== null && rank !== undefined ? rank + 1 : null,
      overallRank: overallRank !== null && overallRank !== undefined ? overallRank + 1 : null,
      improved: delta > 0,
      configured: true,
    });
  } catch (err) {
    console.error("[api/leaderboard] POST error:", err);
    return NextResponse.json({ error: "Failed to record score" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope") === "overall" ? "overall" : "game";
    const editionId = sanitizeKeySegment(searchParams.get("editionId") ?? "default");
    const gameId = sanitizeKeySegment(searchParams.get("gameId") ?? "default");
    const playerId = sanitizeKeySegment(searchParams.get("playerId"));

    const redis = getRedisClient();
    if (!redis) {
      return NextResponse.json(
        {
          entries: [] as LeaderboardEntry[],
          currentPlayer: null as LeaderboardEntry | null,
          configured: false,
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const boardKey =
      scope === "overall" ? "lb:overall" : `lb:edition:${editionId ?? "default"}:${gameId ?? "default"}`;

    const raw = await redis.zrange(boardKey, 0, 9, { rev: true, withScores: true });
    const topIds: string[] = [];
    const topScores: number[] = [];

    for (let i = 0; i < raw.length; i += 2) {
      const id = String(raw[i]);
      const sc = Number(raw[i + 1]);
      topIds.push(id);
      topScores.push(Number.isFinite(sc) ? sc : 0);
    }

    const idsToLookup = [...topIds];
    if (playerId && !idsToLookup.includes(playerId)) {
      idsToLookup.push(playerId);
    }

    const names = idsToLookup.length
      ? await redis.hmget<Record<string, string | null>>("lb:players", ...idsToLookup)
      : {};

    const entries: LeaderboardEntry[] = topIds.map((id, idx) => ({
      rank: idx + 1,
      playerId: id,
      name: names?.[id] || "Anonymous",
      score: topScores[idx],
    }));

    let currentPlayer: LeaderboardEntry | null = null;
    if (playerId) {
      const inTop = entries.find((entry) => entry.playerId === playerId);
      if (inTop) {
        currentPlayer = inTop;
      } else {
        const [rank, score] = await Promise.all([
          redis.zrevrank(boardKey, playerId),
          redis.zscore(boardKey, playerId),
        ]);
        if (rank !== null && rank !== undefined && score !== null && score !== undefined) {
          currentPlayer = {
            rank: rank + 1,
            playerId,
            name: names?.[playerId] || "Anonymous",
            score: Number(score),
          };
        }
      }
    }

    return NextResponse.json(
      {
        entries,
        currentPlayer,
        configured: true,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[api/leaderboard] GET error:", err);
    return NextResponse.json({
      entries: [] as LeaderboardEntry[],
      currentPlayer: null as LeaderboardEntry | null,
      configured: false,
    });
  }
}
