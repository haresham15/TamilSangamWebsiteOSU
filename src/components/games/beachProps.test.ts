import { describe, expect, it } from "vitest";
import { Matrix4, Vector3 } from "three";
import { blastGust, blastSwing, palmMatrix, truckMatrix } from "../games-hero/beach/beachWorldBuild";
import { PALMS, SUV_XS, SUV_Z } from "../games-hero/beach/beachLayout";
import { FIREBALLS } from "../games-hero/gamesRail";

const at = (m: Matrix4) => new Vector3().setFromMatrixPosition(m);

describe("beach props", () => {
  it("parks each truck on its missile target and keeps it still until the hit", () => {
    SUV_XS.forEach((x, i) => {
      const parked = truckMatrix(i).clone();
      expect(at(parked).x).toBeCloseTo(x);
      expect(at(parked).z).toBeCloseTo(SUV_Z);
      expect(truckMatrix(i, FIREBALLS[i].hit - 0.001).equals(parked)).toBe(true);
      expect(truckMatrix(i, FIREBALLS[i].hit + 0.01).equals(parked)).toBe(false);
    });
  });

  it("rocks gently, settles, and depends on progress alone", () => {
    const hit = FIREBALLS[0].hit;
    for (let p = hit; p < 1; p += 0.002) expect(Math.abs(blastSwing(p, hit, 16, 18))).toBeLessThanOrEqual(1);
    expect(Math.abs(blastSwing(1, hit, 16, 18))).toBeLessThan(0.005);
    expect(truckMatrix(0, 0.95).equals(truckMatrix(0).clone())).toBe(true);
    const there = truckMatrix(1, 0.7).clone();
    truckMatrix(1, 0.9);
    expect(truckMatrix(1, 0.7).equals(there)).toBe(true);
  });

  it("blows the palms only after the first blast, and calms by the end", () => {
    expect(blastGust(FIREBALLS[0].hit)).toBe(0);
    expect(blastGust(0.69)).toBeGreaterThan(0.8);
    expect(blastGust(1)).toBeLessThan(0.15);
    PALMS.forEach((palm, i) => expect(at(palmMatrix(i)).x).toBeCloseTo(palm.x));
  });
});
