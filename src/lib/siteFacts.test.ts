import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { CURRENT_BOARD } from "@/data/board";
import { SITE_CONFIG, SITE_FACTS } from "@/data/siteConfig";
import { ARCADE_GAMES_CATALOG } from "@/lib/games/storage";

describe("site facts", () => {
  it("match the data they describe", () => {
    expect(SITE_FACTS.officerCount).toBe(CURRENT_BOARD.length);
    expect(SITE_FACTS.dailyGameCount).toBe(ARCADE_GAMES_CATALOG.length);
    expect(SITE_CONFIG.informalFoundingYear).toBe("2021");
    expect(SITE_CONFIG.membershipMetricEn).toContain("120+");
  });

  it("spell Ohio one way in Tamil", () => {
    // Built from code points so this file does not match its own search.
    const variants = ["\u0b92\u0bb9\u0bbf\u0baf\u0bcb", "\u0b92\u0bb9\u0bc8\u0baf\u0bcb", "\u0b93\u0bb9\u0bc8\u0baf\u0bcb"];
    let hits = "";
    try {
      hits = execFileSync("git", ["grep", "-lF", ...variants.flatMap((v) => ["-e", v]), "--", "src", "facts.json", "public/*.txt"], { encoding: "utf8" });
    } catch {
      // git grep exits 1 when nothing matches.
    }
    expect(hits).toBe("");
  });
});
