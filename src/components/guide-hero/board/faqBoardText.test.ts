import { describe, expect, it } from "vitest";
import { FAQS } from "@/data/faq";
import { charToGlyph } from "./atlas";
import { wrapText } from "./layout";

describe("departure board text", () => {
  const text = FAQS.find((faq) => faq.id === "faq-02")!.boardText;

  it("has a real comma flap", () => {
    expect(charToGlyph(",")).toBeGreaterThan(0);
  });

  it.each([
    [22, 3],
    [18, 4],
    [14, 7],
  ])("fits %i columns by %i rows with nothing cut off", (cols, rows) => {
    expect(wrapText(text, cols, rows).join(" ")).toBe("DO I HAVE TO SPEAK TAMIL? NO, ALL STUDENTS ARE WELCOME");
  });
});
