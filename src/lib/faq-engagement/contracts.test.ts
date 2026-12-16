import { describe, it, expect } from "vitest";
import { runFaqEngagementUnitTests } from "./contracts.checks";

describe("FAQ Engagement Contracts", () => {
  it("passes all contract unit assertions", () => {
    const results = runFaqEngagementUnitTests();
    for (const r of results) {
      expect(r.passed, `${r.test}: ${r.message || ""}`).toBe(true);
    }
  });
});
