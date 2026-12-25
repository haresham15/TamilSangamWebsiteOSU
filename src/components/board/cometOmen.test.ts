import { describe, expect, it } from "vitest";
import { cometLevel, lampLevel } from "./CometOmen";

describe("comet omen", () => {
  it("passes once, mid-scroll, and is gone at both ends", () => {
    expect(cometLevel(0)).toBe(0);
    expect(cometLevel(0.51)).toBeCloseTo(1, 5);
    expect(cometLevel(0.7)).toBe(0);
    expect(cometLevel(1)).toBe(0);
  });

  it("dips the lamps under the comet and raises them for the emblem", () => {
    expect(lampLevel(0)).toBe(1);
    expect(lampLevel(0.51)).toBeLessThan(0.5);
    expect(lampLevel(1)).toBeGreaterThan(1.3);
    for (let p = 0; p <= 1; p += 0.01) expect(lampLevel(p)).toBeGreaterThan(0.4);
  });
});
