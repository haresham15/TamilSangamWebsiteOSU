import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { ARCH } from "./ironwork";
import { buildHall } from "./hall";
import { buildCanopyCards } from "./foliage";
import { buildArchLetters } from "./CastLettering";
import { canopiesFor, TREES } from "./layout";

function allFinite(g: THREE.BufferGeometry) {
  const a = g.attributes.position.array as Float32Array;
  for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false;
  return true;
}

describe("Join art pass geometry", () => {
  it("builds the hall as finite geometry", () => {
    for (const geo of Object.values(buildHall())) {
      expect(geo.attributes.position.count).toBeGreaterThan(0);
      expect(allFinite(geo)).toBe(true);
    }
  });

  it("emits one card instance per requested canopy card", () => {
    const g = buildCanopyCards(canopiesFor(TREES, 12));
    expect(g.instanceCount).toBe(TREES.length * 12);
    expect(g.boundingSphere!.radius).toBeGreaterThan(10);
  });

  it("sets the eleven letters of TAMIL SANGAM symmetrically on the arch", () => {
    const g = buildArchLetters(ARCH.outer + 0.06, ARCH.centerY);
    g.computeBoundingBox();
    const bb = g.boundingBox!;
    expect(Math.abs(bb.min.x + bb.max.x)).toBeLessThan(0.25);
    expect(bb.min.y).toBeGreaterThan(ARCH.transomY);
  });
});
