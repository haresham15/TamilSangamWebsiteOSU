import { describe, it, expect } from "vitest";
import {
  TALA_COUNT,
  visiblePortalCount,
  buildStoneworks,
  cameraBeat,
  TOWER_Z,
  towerTransforms,
  towerLampTransforms,
  kalasamTransforms,
  crownKalasamOffsets,
  crownTransforms,
  terraceHeight,
  talaY,
  talaZ,
} from "./gopuramArt";

describe("gopuram art geometry", () => {
  it("retains one full portal spacing behind the camera for shadows and reverse travel", () => {
    expect(visiblePortalCount(14)).toBe(5);
    expect(visiblePortalCount(-19)).toBe(5);
    expect(visiblePortalCount(-21)).toBe(4);
    expect(visiblePortalCount(-66)).toBe(2);
    expect(visiblePortalCount(-19)).toBe(5);
  });

  it("keeps the tower's filler core behind every tier and below the crown", () => {
    const stone = buildStoneworks();
    const pos = stone.getAttribute("position");
    const { tiers, crown } = towerTransforms();
    let top = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getZ(i) > TOWER_Z + 8) continue;
      top = Math.max(top, pos.getY(i));
      for (const t of tiers) {
        const h = 12.95 * (t.scale as number[])[1];
        const y = pos.getY(i) - t.position[1];
        if (y > 1 && y < h) expect(pos.getZ(i)).toBeLessThan(t.position[2]);
      }
    }
    expect(top).toBeLessThan(crown.position[1]);
    expect(towerLampTransforms().length).toBe(tiers.length);
    stone.dispose();
  });

  it("walks the terraces continuously from tala 0 to tala 4", () => {
    expect(terraceHeight(20)).toBe(0);
    expect(terraceHeight(talaZ(2))).toBe(talaY(2));
    expect(terraceHeight(-500)).toBe(talaY(TALA_COUNT - 1));
    let prev = terraceHeight(30);
    for (let z = 30; z > -120; z -= 0.25) {
      const h = terraceHeight(z);
      expect(h).toBeGreaterThanOrEqual(prev);
      expect(h - prev).toBeLessThan(0.2);
      prev = h;
    }
  });

  it("holds the camera on each tala at its chapter centre and only moves forward", () => {
    for (let k = 0; k < TALA_COUNT; k++) {
      expect(cameraBeat(0.16 * k + 0.08).pos).toBeCloseTo(k, 6);
    }
    let prev = 0;
    for (let p = 0; p <= 1; p += 0.005) {
      const { pos, exit } = cameraBeat(p);
      expect(pos).toBeGreaterThanOrEqual(prev - 1e-9);
      expect(exit).toBeGreaterThanOrEqual(0);
      expect(exit).toBeLessThanOrEqual(1);
      prev = pos;
    }
    expect(cameraBeat(0.79).exit).toBe(0);
    expect(cameraBeat(1).exit).toBeCloseTo(1, 9);
  });

  it("shows a medallion pattern at every hold and never moves it while lit", async () => {
    const { patternBeat } = await import("./gopuramArt");
    for (let k = 0; k < TALA_COUNT; k++) expect(patternBeat(0.16 * k + 0.08)).toEqual({ tala: k, level: 1 });
    let prev = patternBeat(0);
    for (let p = 0; p <= 1; p += 0.0005) {
      const cur = patternBeat(p);
      if (cur.tala !== prev.tala) expect(Math.max(cur.level, prev.level)).toBeLessThan(0.01);
      prev = cur;
    }
    expect(patternBeat(1).level).toBe(0);
  });

  it("places a kalasam on every crown socket", () => {
    expect(kalasamTransforms().length).toBe(crownTransforms().length * crownKalasamOffsets().length);
  });
});

describe("bake cache and paving", () => {
  it("reuses baked arrays across mounts without rebuilding", async () => {
    const { cachedGeometry, kalasamGeometry, pavingTransforms } = await import("./gopuramArt");
    let builds = 0;
    const build = () => { builds++; return kalasamGeometry(); };
    const a = cachedGeometry("test-crown", build);
    const b = cachedGeometry("test-crown", build);
    expect(builds).toBe(1);
    expect(b.getAttribute("position").array).toBe(a.getAttribute("position").array);
    a.dispose();
    b.dispose();
    expect(pavingTransforms().length).toBeGreaterThan(100);
  });
});
