import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import * as THREE from "three";
import {
  collapseTanglishPhonetics,
  isTamilScript,
  sanitizeInput,
} from "@/lib/aazhamNormalizer";
import { escapeIcsText, foldIcsLine } from "@/lib/calendar/ics";
import { extractTamilText } from "@/lib/tamilSpeech";
import {
  getGamesCaptionWeights,
  getGamesExitOpacity,
  mapGamesScrollProgress,
} from "@/components/games-hero/gamesScroll";
import { createCinemaCameraDamper } from "@/lib/cinemaCameraDamper";
import { qualityGovernor, type QualityLevel } from "@/engine/qualityGovernor";

const tamilAndAsciiArb = fc.string({
  unit: fc.oneof(
    fc.integer({ min: 0x20, max: 0x7e }).map((cp) => String.fromCodePoint(cp)),
    fc.integer({ min: 0x0b80, max: 0x0bff }).map((cp) => String.fromCodePoint(cp)),
    fc.constantFrom(" ", "-", "'", '"', "(", ")", "[", "]", ",", ";", "\\", "\n", "🔥", "🎉"),
  ),
  minLength: 0,
  maxLength: 120,
});

describe("Property Tests: Bug History & Implicit Invariants", () => {
  describe("ICS RFC 5545 folding & escaping (calendar)", () => {
    it("foldIcsLine never exceeds 75 UTF-8 octets per line and round-trips", () => {
      const encoder = new TextEncoder();
      fc.assert(
        fc.property(tamilAndAsciiArb, (line) => {
          const folded = foldIcsLine(line);
          if (line.length === 0) {
            expect(folded).toBe("");
            return;
          }
          const physicalLines = folded.split("\r\n");
          for (let i = 0; i < physicalLines.length; i++) {
            const phys = physicalLines[i];
            expect(encoder.encode(phys).length).toBeLessThanOrEqual(75);
            if (i > 0) {
              expect(phys.startsWith(" ")).toBe(true);
            }
          }
          const unfolded = physicalLines
            .map((l, i) => (i === 0 ? l : l.slice(1)))
            .join("");
          expect(unfolded).toBe(line);
        }),
        { numRuns: 500 },
      );
    });

    it("escapeIcsText leaves no raw newlines or unescaped commas/semicolons", () => {
      fc.assert(
        fc.property(tamilAndAsciiArb, (raw) => {
          const escaped = escapeIcsText(raw);
          expect(escaped).not.toMatch(/[\r\n]/);
          expect(escaped).not.toMatch(/(?<!\\)[,;]/);
        }),
        { numRuns: 500 },
      );
    });
  });

  describe("Aazham normalizer & Tamil text invariants", () => {
    it("sanitizeInput preserves NFC when Tamil script is present", () => {
      fc.assert(
        fc.property(tamilAndAsciiArb, (raw) => {
          const out = sanitizeInput(raw);
          if (isTamilScript(out)) {
            expect(out).toBe(out.normalize("NFC"));
          }
        }),
        { numRuns: 500 },
      );
    });

    it("collapseTanglishPhonetics is idempotent on pure Tanglish tokens", () => {
      const tanglishWord = fc.stringMatching(/^[a-zA-Z]{1,16}$/);
      fc.assert(
        fc.property(tanglishWord, (word) => {
          const once = collapseTanglishPhonetics(word);
          const twice = collapseTanglishPhonetics(once);
          expect(twice).toBe(once);
        }),
        { numRuns: 1000 },
      );
    });

    it("extractTamilText strips quotes/brackets and is idempotent", () => {
      fc.assert(
        fc.property(tamilAndAsciiArb, (raw) => {
          const once = extractTamilText(raw);
          const twice = extractTamilText(once);
          expect(twice).toBe(once);
          expect(once).not.toMatch(/["“”'‘’]/);
        }),
        { numRuns: 500 },
      );
    });
  });

  describe("Games Hero scroll & caption invariants", () => {
    it("mapGamesScrollProgress is monotonic, finite, and clamped to [0, 1]", () => {
      fc.assert(
        fc.property(
          fc.double({ min: -5, max: 5, noNaN: true }),
          fc.double({ min: -5, max: 5, noNaN: true }),
          (a, b) => {
            const lo = Math.min(a, b);
            const hi = Math.max(a, b);
            const vLo = mapGamesScrollProgress(lo);
            const vHi = mapGamesScrollProgress(hi);
            expect(Number.isFinite(vLo)).toBe(true);
            expect(Number.isFinite(vHi)).toBe(true);
            expect(vLo).toBeGreaterThanOrEqual(0);
            expect(vHi).toBeLessThanOrEqual(1);
            expect(vLo).toBeLessThanOrEqual(vHi);
          },
        ),
        { numRuns: 1000 },
      );
    });

    it("getGamesCaptionWeights partitions unity across [0, 1]", () => {
      fc.assert(
        fc.property(fc.double({ min: -1, max: 2, noNaN: true }), (p) => {
          const weights = getGamesCaptionWeights(p);
          expect(weights).toHaveLength(4);
          for (const w of weights) {
            expect(w).toBeGreaterThanOrEqual(0);
            expect(w).toBeLessThanOrEqual(1);
          }
          const sum = weights.reduce((acc, w) => acc + w, 0);
          expect(sum).toBeCloseTo(1, 8);
        }),
        { numRuns: 500 },
      );
    });

    it("getGamesExitOpacity is monotonic and bounded in [0, 1]", () => {
      fc.assert(
        fc.property(
          fc.double({ min: -1, max: 2, noNaN: true }),
          fc.double({ min: -1, max: 2, noNaN: true }),
          (a, b) => {
            const lo = Math.min(a, b);
            const hi = Math.max(a, b);
            const oLo = getGamesExitOpacity(lo);
            const oHi = getGamesExitOpacity(hi);
            expect(oLo).toBeGreaterThanOrEqual(0);
            expect(oHi).toBeLessThanOrEqual(1);
            expect(oLo).toBeLessThanOrEqual(oHi);
          },
        ),
        { numRuns: 500 },
      );
    });
  });

  describe("CinemaCameraDamper delta-clamp & stability invariants", () => {
    it("remains finite and bounded under arbitrary frame deltas including tab-resume spikes", () => {
      const vecArb = fc.tuple(
        fc.double({ min: -50, max: 50, noNaN: true }),
        fc.double({ min: -50, max: 50, noNaN: true }),
        fc.double({ min: -50, max: 50, noNaN: true }),
      );
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              pos: vecArb,
              look: vecArb,
              progress: fc.double({ min: 0, max: 1, noNaN: true }),
              delta: fc.double({ min: 0, max: 60, noNaN: true }),
              reduced: fc.boolean(),
            }),
            { minLength: 1, maxLength: 25 },
          ),
          (frames) => {
            const damper = createCinemaCameraDamper();
            const targetPos = new THREE.Vector3();
            const targetLook = new THREE.Vector3();
            for (const f of frames) {
              targetPos.set(f.pos[0], f.pos[1], f.pos[2]);
              targetLook.set(f.look[0], f.look[1], f.look[2]);
              const out = damper.update(targetPos, targetLook, f.progress, f.delta, {
                isReducedMotion: f.reduced,
              });
              expect(Number.isFinite(out.position.x)).toBe(true);
              expect(Number.isFinite(out.position.y)).toBe(true);
              expect(Number.isFinite(out.position.z)).toBe(true);
              expect(Number.isFinite(out.lookAt.x)).toBe(true);
              expect(Number.isFinite(out.roll)).toBe(true);
              expect(out.smoothProgress).toBeGreaterThanOrEqual(0);
              expect(out.smoothProgress).toBeLessThanOrEqual(1);
            }
          },
        ),
        { numRuns: 200 },
      );
    });
  });

  describe("QualityGovernor stateful invariants", () => {
    it("never leaves {0, 1, 2, 3} and respects pin() across arbitrary command streams", () => {
      type Cmd =
        | { type: "frame"; dt: number; active: boolean }
        | { type: "longTask"; ms: number }
        | { type: "pin"; level: QualityLevel | null };

      const cmdArb: fc.Arbitrary<Cmd> = fc.oneof(
        fc.record({
          type: fc.constant("frame" as const),
          dt: fc.double({ min: 1, max: 250, noNaN: true }),
          active: fc.boolean(),
        }),
        fc.record({
          type: fc.constant("longTask" as const),
          ms: fc.double({ min: 0, max: 1000, noNaN: true }),
        }),
        fc.record({
          type: fc.constant("pin" as const),
          level: fc.constantFrom<QualityLevel | null>(null, 0, 1, 2, 3),
        }),
      );

      fc.assert(
        fc.property(fc.array(cmdArb, { minLength: 1, maxLength: 120 }), (cmds) => {
          qualityGovernor.reset();
          let now = 1000;
          let currentPin: QualityLevel | null = null;
          for (const cmd of cmds) {
            if (cmd.type === "frame") {
              now += cmd.dt;
              qualityGovernor.frame(now, cmd.active);
            } else if (cmd.type === "longTask") {
              qualityGovernor.recordLongTask(cmd.ms);
            } else {
              currentPin = cmd.level;
              qualityGovernor.pin(cmd.level);
            }
            const lvl = qualityGovernor.getLevel();
            expect([0, 1, 2, 3]).toContain(lvl);
            if (currentPin !== null) {
              expect(lvl).toBe(currentPin);
            }
          }
          qualityGovernor.pin(null);
          qualityGovernor.reset();
        }),
        { numRuns: 200 },
      );
    });
  });
});
