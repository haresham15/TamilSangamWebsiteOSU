import { describe, expect, it } from "vitest";
import { filmLook } from "./filmLook";

const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

describe("filmLook", () => {
  it("cools shadows and warms highlights of neutral stone", () => {
    const shadow = filmLook([0.15, 0.15, 0.15]);
    const highlight = filmLook([0.9, 0.9, 0.9]);
    expect(shadow[2]).toBeGreaterThan(shadow[0] * 1.1);
    expect(highlight[0]).toBeGreaterThan(highlight[2] * 1.03);
  });

  it("never reverses brightness and keeps black and white in range", () => {
    let previous = -1;
    for (let v = 0; v <= 1; v += 0.01) {
      const y = luma(filmLook([v, v, v]));
      expect(y).toBeGreaterThanOrEqual(previous - 1e-6);
      previous = y;
    }
    expect(luma(filmLook([0, 0, 0]))).toBeCloseTo(0, 3);
    expect(luma(filmLook([1, 1, 1]))).toBeGreaterThan(0.95);
  });

  it("keeps kumkum silk red", () => {
    const [r, g, b] = filmLook([0.45, 0.06, 0.04]);
    expect(r).toBeGreaterThan(0.38);
    expect((r - Math.max(g, b)) / r).toBeGreaterThan(0.75);
  });
});
