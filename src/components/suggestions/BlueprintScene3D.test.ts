import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { PROP_LAYOUT } from "./blueprintProps";
import { CINEMATIC_V2_FLAGS } from "@/config/heroCinematicFlags";
import { createCinemaCameraDamper, smootherstep } from "@/lib/cinemaCameraDamper";
import { proceduralPbrMaps } from "@/lib/proceduralPbrMaps";
import * as THREE from "three";

describe("SuggestionsHero Cinematic Elevation (Hero 7: Kaththi Blueprint War Room)", () => {
  // These animation internals are protected and private to the R3F scene.
  it("keeps the axonometric path, scan timing and pin activation thresholds", () => {
    const scene = readFileSync(new URL("./BlueprintSceneGL.tsx", import.meta.url), "utf8")
      .replace(/\s+/g, "");
    for (const cue of [
      "SCAN_START=-12.5;", "SCAN_REST=-3.0;", "SCAN_END=10.5;", "INTRO_SECONDS=2.6;",
      "smoothstep(smoothP.current,0.02,0.66)",
      "smoothstep(scanZ,front+0.2,front+1.6)",
      "uPinReveal.value.getComponent(i)>0.5)onSelectPin?.(BLUEPRINT_PINS[i])",
      "uPinReveal.value.getComponent(i)>0.5)setHover(i)",
      "smoothstep(raw,0.6,1.0)",
      "lerp(17.0,15.0,p)", "lerp(19.0,21.5,p)", "lerp(21.5,21.5,p)",
      "camera.filmOffset=aspect>1.2?-6.5:0;",
      "position={[14.5,17.5,17]}fov={30}",
    ]) expect(scene).toContain(cue);
  });

  it("keeps the coin at the feeder junction and the plotted pipeline order", () => {
    expect(PROP_LAYOUT.coin).toEqual({ position: [3.6, 0.014, 6.2], yaw: 0.42, scale: 1.5 });
    const scene = readFileSync(new URL("./BlueprintSceneGL.tsx", import.meta.url), "utf8");
    const pipes = scene.match(/const PIPE_RUNS:.*?= \[([\s\S]*?)\];/)?.[1];
    expect(pipes?.match(/-?\d+(?:\.\d+)?/g)?.map(Number)).toEqual([
      -4.9, -0.2, 4.9, -0.2,
      0.4, -3.1, 0.4, 3.1,
      -4.9, -2.2, -1.6, -2.2,
      -1.6, -2.2, 0.4, -0.2,
      2.6, -0.2, 2.6, 2.8,
      2.6, 2.8, 4.9, 2.8,
      -3.2, -0.2, -3.2, 3.1,
    ]);
  });

  it("exports 'suggestions' key in CINEMATIC_V2_FLAGS as enabled", () => {
    expect("suggestions" in CINEMATIC_V2_FLAGS).toBe(true);
    expect(CINEMATIC_V2_FLAGS.suggestions).toBe(true);
  });

  it("evaluates smootherstep continuity for the Ohio Stadium construction elevation", () => {
    expect(smootherstep(0)).toBe(0);
    expect(smootherstep(1)).toBe(1);
    expect(smootherstep(0.5)).toBeCloseTo(0.5, 4);

    let prev = 0;
    for (let t = 0.05; t <= 1.0; t += 0.05) {
      const cur = smootherstep(t);
      expect(cur).toBeGreaterThanOrEqual(prev);
      prev = cur;
    }
  });

  it("verifies dual-channel camera damper convergence for axonometric CAD sweep", () => {
    const damper = createCinemaCameraDamper({
      lambdaPos: 5.5,
      lambdaLook: 9.0,
      enableBreathing: true,
      breathingAmplitude: 0.002,
      breathingRoll: 0.001,
      breathFreqPrimary: 0.14,
    });

    const initPos = new THREE.Vector3(16.0, 13.5, 18.5);
    const initLook = new THREE.Vector3(0.0, 1.4, -1.2);
    damper.init(initPos, initLook, 0);

    // Target elevated vantage point
    const targetPos = new THREE.Vector3(14.8, 14.5, 17.2);
    const targetLook = new THREE.Vector3(0.0, 2.0, -1.5);

    let result = { position: initPos, lookAt: initLook, roll: 0, smoothProgress: 0 };
    for (let f = 0; f < 60; f++) {
      result = damper.update(targetPos, targetLook, 1.0, 1 / 60);
    }

    // Camera position should have smoothly damped toward targetPos
    expect(result.position.x).toBeLessThan(16.0);
    expect(result.position.x).toBeGreaterThan(14.5);
    expect(result.position.y).toBeGreaterThan(13.5);
    expect(result.position.y).toBeLessThanOrEqual(14.6);
    expect(result.position.z).toBeLessThan(18.5);
    expect(result.position.z).toBeGreaterThan(17.0);

    // LookAt target should have elevated toward 2.0
    expect(result.lookAt.y).toBeGreaterThan(1.4);
    expect(result.lookAt.y).toBeLessThanOrEqual(2.0);
  });

  it("silences breathing and rolls cleanly under reduced motion", () => {
    const damperActive = createCinemaCameraDamper({
      lambdaPos: 5.5,
      lambdaLook: 9.0,
      enableBreathing: true,
      breathingAmplitude: 0.002,
    });
    damperActive.init(new THREE.Vector3(16.0, 13.5, 18.5), new THREE.Vector3(0, 1.4, -1.2), 0);

    const resActive = damperActive.update(
      new THREE.Vector3(16.0, 13.5, 18.5),
      new THREE.Vector3(0, 1.4, -1.2),
      0.5,
      1 / 60,
      { isReducedMotion: false, additionalRoll: 0.03 }
    );
    expect(Math.abs(resActive.roll)).toBeGreaterThan(0);

    const damperReduced = createCinemaCameraDamper({
      lambdaPos: 5.5,
      lambdaLook: 9.0,
      enableBreathing: true,
      breathingAmplitude: 0.002,
    });
    damperReduced.init(new THREE.Vector3(16.0, 13.5, 18.5), new THREE.Vector3(0, 1.4, -1.2), 0);

    const resReduced = damperReduced.update(
      new THREE.Vector3(16.0, 13.5, 18.5),
      new THREE.Vector3(0, 1.4, -1.2),
      0.5,
      1 / 60,
      { isReducedMotion: true, additionalRoll: 0 }
    );
    expect(resReduced.roll).toBe(0);
  });

  it("manages procedural brushed brass and paper roughness maps with reference-counted cleanup", () => {
    const keyNormal = "test-suggestions-brass-normal";
    const keyRough = "test-suggestions-paper-rough";

    const normalMap = proceduralPbrMaps.getBrushedMetalNormal(keyNormal, 128, 128);
    const roughMap = proceduralPbrMaps.getNoiseRoughness(keyRough, 128, 128, 0.2, 0.4);

    expect(normalMap).toBeDefined();
    expect(roughMap).toBeDefined();
    expect(normalMap.format).toBe(THREE.RGBAFormat);
    expect(normalMap.colorSpace).toBe(THREE.LinearSRGBColorSpace);

    proceduralPbrMaps.release(keyNormal);
    proceduralPbrMaps.release(keyRough);
  });
});
