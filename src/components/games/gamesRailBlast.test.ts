import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { FIREBALLS, blastEnergy, blastWatts, evaluateCameraRail, fireballThermal, heroProjection, lensGlint } from "@/components/games-hero/gamesRail";

it.each([375 / 812, 1.299, 1.3, 16 / 9, 2, 2.39, 32 / 9])(
  "locks the beach plate through focus, impact and reverse scroll at aspect %s",
  (aspect) => {
    const portrait = aspect < 1.3;
    const x = portrait ? 6.7 : 0;
    const fov = portrait ? 2 * Math.atan(Math.tan(22 * Math.PI / 180) / aspect) * 180 / Math.PI : 34;
    expect(heroProjection(aspect).aspect).toBe(!portrait && aspect < 2 ? 2.39 : aspect);
    for (const [time, progress] of [0, 0.25, 0.42, 0.52, 0.6, 0.75, 1, 0.52, 0].entries()) {
      const shot = evaluateCameraRail(progress, time, aspect);
      expect(shot.position.toArray()).toEqual([x, 1.65, 6]);
      expect(shot.lookAt.toArray()).toEqual([x, 1.65, -31]);
      expect(shot.fov).toBeCloseTo(fov, 10);
      expect(shot.lensShift).toBe(portrait ? -0.12 : -0.35);
      expect(shot.cameraShake).toBe(0);
    }
  },
);

/** The GamesFocusScene loop (pre-extraction) that blastEnergy must reproduce. */
function reference(p: number, at: THREE.Vector3) {
  const direction = new THREE.Vector3();
  let irradiance = 0;
  for (const blast of FIREBALLS) {
    if (p < blast.hit) continue;
    const age = (p - blast.hit) / 0.2;
    const watts = 24000 * Math.exp(-age / 0.035) + 9000 * Math.exp(-age * 2.8);
    const step = new THREE.Vector3(blast.x, 1.5, -30).sub(at);
    const energy = (2 * Math.PI * watts) / (4 * Math.PI * step.lengthSq());
    direction.addScaledVector(step.normalize(), energy);
    irradiance += energy;
  }
  return { irradiance, direction: irradiance > 0 ? direction.normalize() : direction };
}

describe("gamesRail blast light", () => {
  it("is dark before the first impact", () => {
    expect(blastWatts(0.639, 0)).toBe(0);
    expect(blastEnergy(0.5, { x: 0, y: 1.65, z: 6 })).toBe(0);
  });

  it("matches the focus scene's irradiance and direction", () => {
    const at = new THREE.Vector3(0.3, 1.7, 5.6);
    const out = new THREE.Vector3();
    for (const p of [0.64, 0.645, 0.657, 0.66, 0.674, 0.7, 0.8, 1]) {
      const expected = reference(p, at);
      const irradiance = blastEnergy(p, at, out);
      expect(irradiance).toBeCloseTo(expected.irradiance, 9);
      expect(out.distanceTo(expected.direction)).toBeLessThan(1e-9);
    }
  });

  it("flashes at impact and decays", () => {
    expect(blastWatts(0.64, 0)).toBeCloseTo(33000, 6);
    expect(blastWatts(0.7, 0)).toBeLessThan(blastWatts(0.65, 0));
  });
});

describe("fireballThermal (py:571-573)", () => {
  it("stays fully hot until age .48, then cools toward 2200 K", () => {
    expect(fireballThermal(0)).toEqual({ cooling: 1, temperature: 5500, heatGain: 7.5 });
    expect(fireballThermal(0.48).temperature).toBe(5500);
    const late = fireballThermal(1);
    expect(late.cooling).toBeCloseTo(Math.exp(-0.52 * 4.8), 12);
    expect(late.temperature).toBeCloseTo(2200 + 3300 * late.cooling, 9);
    expect(late.heatGain).toBeCloseTo(7.5 * late.cooling, 12);
    expect(fireballThermal(5).temperature).toBeGreaterThan(2200);
  });

  it("reuses the out object", () => {
    const out = { cooling: 0, temperature: 0, heatGain: 0 };
    expect(fireballThermal(0.7, out)).toBe(out);
  });
});

it("sends one glint across the lenses and ends it before the first blast", () => {
  const out = { x: 0, y: 0 };
  expect(lensGlint(0.58, out).y).toBeCloseTo(0, 9);
  expect(lensGlint(0.61, out).y).toBeCloseTo(0.7, 5);
  expect(lensGlint(Math.min(...FIREBALLS.map((f) => f.hit)), out).y).toBeCloseTo(0, 9);
  expect(blastEnergy(0.61, { x: 0, y: 1.65, z: 5.6 })).toBe(0);
});
