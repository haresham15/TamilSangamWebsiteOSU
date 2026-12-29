import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { CATWALK_Y, SPEAKERS, STAGE_PROPS, TOWERS, buildChain, buildStageGear, AISLE_FROM_Z, AISLE_HALF_WIDTH, DECK_Y, PLINTH_H, STAGE_RADIUS, buildStageDrum, buildSteelwork, buildWalls, layoutCrowd } from "./forgeGeometry";

function allFinite(g: THREE.BufferGeometry) {
  const a = g.attributes.position.array as Float32Array;
  for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false;
  return true;
}

describe("Events forge arena geometry", () => {
  it("merges the hall steel into one finite geometry with baked creases", () => {
    const full = buildSteelwork(0);
    const lean = buildSteelwork(2);
    expect(allFinite(full)).toBe(true);
    expect(full.attributes.aCavity.count).toBe(full.attributes.position.count);
    // Rivets only at higher quality; structure-only stays well under the full build.
    expect(lean.attributes.position.count).toBeLessThan(full.attributes.position.count);
    full.computeBoundingBox();
    expect(full.boundingBox!.min.y).toBeGreaterThanOrEqual(-0.01);
    full.dispose();
    lean.dispose();
  });

  it("builds the stage drum around the origin with the deck at DECK_Y", () => {
    const g = buildStageDrum(0);
    g.computeBoundingBox();
    const box = g.boundingBox!;
    expect(allFinite(g)).toBe(true);
    // The deck plus the coin's plinth.
    expect(box.max.y).toBeCloseTo(DECK_Y + PLINTH_H, 2);
    expect(box.max.x).toBeLessThan(STAGE_RADIUS + 0.5);
    g.dispose();
  });

  it("builds the three walls as one geometry", () => {
    const g = buildWalls();
    expect(g.attributes.position.count).toBe(18);
    g.dispose();
  });

  it("lays out a deterministic crowd that keeps the camera aisle and the stage clear", () => {
    const a = layoutCrowd(1);
    const b = layoutCrowd(1);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(150);
    for (const s of a) {
      if (s.z > AISLE_FROM_Z) expect(Math.abs(s.x)).toBeGreaterThanOrEqual(AISLE_HALF_WIDTH);
      expect(s.kind).toBeGreaterThanOrEqual(0);
      expect(s.kind).toBeLessThan(8);
      expect(Math.hypot(s.x, s.z)).toBeGreaterThan(STAGE_RADIUS + 0.5);
    }
    expect(layoutCrowd(0.7).length).toBeLessThan(a.length);
    expect(a.map((s) => s.z)).toEqual(a.map((s) => s.z).sort((x, y) => x - y));
  });

  it("puts people on the floor and catwalks only, clear of the speakers, towers, drums and lamps", () => {
    const crowd = layoutCrowd(1);
    const heights = new Set(crowd.map((s) => s.y));
    expect(heights.has(CATWALK_Y)).toBe(true);
    expect(crowd.filter((s) => s.y > 0 && s.y !== CATWALK_Y)).toEqual([]);
    for (const s of crowd.filter((s) => s.y === 0)) {
      for (const c of [...SPEAKERS.filter((c) => c.y === 0), ...TOWERS]) expect(Math.abs(s.x - c.x) < 0.7 && Math.abs(s.z - c.z) < 0.7).toBe(false);
      for (const c of STAGE_PROPS) expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeGreaterThan(0.6);
    }
  });

  it("maps every piece of stage gear inside its texture and hangs the chain between its ends", () => {
    const goods = buildStageGear();
    const uv = goods.attributes.uv.array as Float32Array;
    for (let i = 0; i < uv.length; i += 2) expect(uv[i] >= 0 && uv[i] <= 1).toBe(true);
    const chain = buildChain(7, 3);
    chain.computeBoundingBox();
    expect(chain.boundingBox!.max.y).toBeLessThan(7.12);
    expect(chain.boundingBox!.min.y).toBeLessThan(3.1);
    goods.dispose();
    chain.dispose();
  });
});
