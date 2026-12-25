import { describe, expect, it } from "vitest";
import { WINDOW_X, rolling, windowGlow } from "./passingWindows";

describe("passing windows", () => {
  it("covers fifteen windows on three coaches", () => {
    expect(WINDOW_X).toHaveLength(15);
    expect(new Set(WINDOW_X).size).toBe(15);
  });
  it("lights a spot fully as each window passes and leaves dark between them", () => {
    expect(windowGlow(-0.52, -0.52)).toBeCloseTo(1, 5);
    expect(windowGlow(-0.52, -0.52 - 2.55)).toBeCloseTo(1, 5);
    expect(windowGlow(0, -1.3)).toBeLessThan(0.25);
  });
  it("does nothing while the train stands still", () => {
    expect(rolling(0)).toBe(0);
    expect(rolling(-5)).toBe(1);
  });
});
