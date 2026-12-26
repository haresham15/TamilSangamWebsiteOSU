// src/gl/art/PlanarReflectionPass.tsx
"use client";

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { heroFxEnabled } from "@/config/heroCinematicFlags";
import { useRenderMode } from "@/components/providers/useRenderMode";
import { qualityGovernor, reflectionScaleFor } from "@/engine/qualityGovernor";
import { mirrorCamera, type PlanarReflection } from "./planarReflection";

interface PlanarReflectionPassProps {
  reflection: PlanarReflection;
  /** World plane that reflects, normal toward the viewer. */
  normal?: readonly [number, number, number];
  /** Distance of the plane from the origin along its normal. */
  height?: number;
  strength?: number;
  /** Fade per metre from the camera. */
  fade?: number;
}

/**
 * Objects with userData={NO_REFLECT}, and all they contain, are left out of planar reflections. The
 * reflecting floor itself must carry it. Never put it on a group that holds lights.
 */
export const NO_REFLECT = { reflectHidden: true } as const;

/**
 * Draws the scene mirrored in a floor, at a quarter of the resolution, before the main render.
 * Tier A only, every other frame: the texture keeps the matrix it was drawn with, so it stays locked
 * to the floor in between. Objects are skipped by hiding them for the pass, never by layers: a layer mask
 * would also drop lights, and a different light count recompiles every shader.
 */
export function PlanarReflectionPass({ reflection, normal = [0, 1, 0], height = 0, strength = 1, fade = 0.03 }: PlanarReflectionPassProps) {
  const { mode } = useRenderMode();
  const [fx] = useState(heroFxEnabled);
  const on = fx && mode === "A";
  const res = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearMipmapLinearFilter,
      generateMipmaps: true,
    });
    return { target, camera: new THREE.PerspectiveCamera(), hidden: [] as THREE.Object3D[], odd: false, clear: new THREE.Color() };
  }, []);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    scene.userData.reflects = on; // useWarmup builds the shaders this pass needs
    return () => {
      scene.userData.reflects = false;
    };
  }, [scene, on]);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(...normal), -height), [normal, height]);
  useEffect(
    () => () => {
      reflection.uniforms.uPlanar.value.x = 0;
      reflection.uniforms.tPlanar.value = null;
      res.target.dispose();
    },
    [res, reflection]
  );

  useFrame(({ gl, scene, camera, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const u = reflection.uniforms;
    const scale = on ? reflectionScaleFor(qualityGovernor.getLevel()) : 0;
    const seen = reflection.seen;
    reflection.seen = false;
    if (!seen || !Number.isFinite(dt) || scale === 0 || plane.distanceToPoint(camera.position) <= 0.01) {
      u.uPlanar.value.x = 0;
      return;
    }
    // Hold the last image for one frame; a new view always draws.
    res.odd = !res.odd;
    if (!res.odd && u.uPlanar.value.x > 0) return;
    const k = scale * gl.getPixelRatio();
    const w = Math.max(4, Math.round(size.width * k));
    const h = Math.max(4, Math.round(size.height * k));
    if (res.target.width !== w || res.target.height !== h) res.target.setSize(w, h);
    camera.updateMatrixWorld();
    const lens = camera as THREE.PerspectiveCamera;
    if (Math.abs(lens.aspect - size.width / size.height) > 1e-3) {
      lens.aspect = size.width / size.height;
      lens.updateProjectionMatrix();
    }
    mirrorCamera(lens, plane, res.camera, u.uPlanarMatrix.value);

    scene.traverseVisible((o) => {
      // Points are sized in pixels, so they would be four times too large here.
      if ((o as THREE.Points).isPoints || o.userData.reflectHidden) res.hidden.push(o);
    });
    for (const o of res.hidden) o.visible = false;
    const prevTarget = gl.getRenderTarget();
    const { autoUpdate, needsUpdate } = gl.shadowMap;
    const autoClear = gl.autoClear;
    const autoMatrix = scene.matrixWorldAutoUpdate;
    const alpha = gl.getClearAlpha();
    gl.getClearColor(res.clear);
    // Shadow maps are drawn from the objects visible in the first render, so leave them to the main one.
    scene.matrixWorldAutoUpdate = false; // the main render updates them; last frame's will do here
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = false;
    gl.autoClear = true;
    gl.setClearColor(0x000000, 0);
    gl.setScissorTest(false);
    gl.setRenderTarget(res.target);
    gl.render(scene, res.camera);
    gl.setRenderTarget(prevTarget);
    gl.setClearColor(res.clear, alpha);
    gl.autoClear = autoClear;
    scene.matrixWorldAutoUpdate = autoMatrix;
    gl.shadowMap.autoUpdate = autoUpdate;
    gl.shadowMap.needsUpdate = needsUpdate;
    for (const o of res.hidden) o.visible = true;
    res.hidden.length = 0;

    u.tPlanar.value = res.target.texture;
    u.uPlanar.value.set(strength, fade);
  }, 1.75);

  return null;
}
