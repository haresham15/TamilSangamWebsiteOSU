import { describe, expect, it } from "vitest";
import { shouldDismiss } from "./swipeDismiss";

describe("shouldDismiss", () => {
  it("closes on a downward flick or a long pull", () => {
    expect(shouldDismiss(40, 300)).toBe(true);
    expect(shouldDismiss(200, 0)).toBe(true);
  });
  it("stays open for taps, slow short drags, upward drags and a pull that turns back", () => {
    expect(shouldDismiss(6, 900)).toBe(false);
    expect(shouldDismiss(80, 40)).toBe(false);
    expect(shouldDismiss(-90, -600)).toBe(false);
    expect(shouldDismiss(200, -400)).toBe(false);
  });
});
