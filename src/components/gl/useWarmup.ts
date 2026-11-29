// src/components/gl/useWarmup.ts
"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import type * as THREE from "three";
import { useBootStore } from "@/engine/bootStore";
import { getMasterSimTime } from "@/engine/masterTick";
import { getRendererClock, rendererAdvance } from "@/engine/renderer";

/**
 * useWarmup (§6.3)
 * Non-blocking asynchronous shader compilation & texture pre-warming inside a View.
 * - Compiles shaders against production lights, fog, and tone mapping
 * - Uploads textures into WebGL via gl.initTexture to eliminate first-render stutter
 * - Records compilation duration in bootStore for debug HUD monitoring
 * - Marks the scene as ready for route transitions and the boot slate
 */
export function useWarmup(sceneId: string) {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    let live = true;

    (async () => {
      const startTime = performance.now();

      // Wait for all web fonts so typography/textures dependent on fonts don't shift
      if (typeof document !== "undefined" && document.fonts) {
        try {
          await document.fonts.ready;
        } catch {
          // Ignore font error
        }
      }

      if (!live) return;

      try {
        // Temporarily disable frustum culling so off-camera hero meshes also compile & upload
        const culledStates: Array<{ obj: THREE.Object3D; prev: boolean }> = [];
        scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            culledStates.push({ obj: mesh, prev: mesh.frustumCulled });
            mesh.frustumCulled = false;

            if (mesh.material) {
              const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              for (const mat of materials) {
                const stdMat = mat as THREE.MeshStandardMaterial;
                const texKeys = [
                  "map",
                  "normalMap",
                  "roughnessMap",
                  "metalnessMap",
                  "emissiveMap",
                  "aoMap",
                  "bumpMap",
                  "alphaMap",
                ] as const;
                for (const key of texKeys) {
                  const tex = stdMat[key];
                  if (tex && typeof gl.initTexture === "function") {
                    gl.initTexture(tex);
                  }
                }
              }
            }
          }
        });

        // Asynchronous compilation walks all scene objects (§6.3)
        if (typeof gl.compileAsync === "function") {
          await gl.compileAsync(scene, camera);
        } else {
          gl.compile(scene, camera);
        }

        // Flush at least 2 completed rAF renders of the compiled scene before unveiling
        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (!settled) {
              settled = true;
              resolve();
            }
          };
          const fallbackTid = window.setTimeout(finish, 200);
          requestAnimationFrame(() => {
            const r3fClock = getRendererClock();
            const simTime1 = Math.max(getMasterSimTime(), r3fClock?.elapsedTime ?? 0);
            rendererAdvance(simTime1, false);
            requestAnimationFrame(() => {
              const simTime2 = Math.max(getMasterSimTime(), r3fClock?.elapsedTime ?? 0);
              rendererAdvance(simTime2, false);
              window.clearTimeout(fallbackTid);
              finish();
            });
          });
        });

        // Restore original frustum culling states after warmup frames complete
        for (const entry of culledStates) {
          entry.obj.frustumCulled = entry.prev;
        }

        const durationMs = Math.round(performance.now() - startTime);

        if (live) {
          useBootStore.getState().markReady(sceneId, durationMs);
        }
      } catch (err) {
        console.warn(`[useWarmup] Error during warm-up of scene "${sceneId}":`, err);
        // Guarantee markReady is called even on failure so the transition is never hung
        if (live) {
          useBootStore.getState().markReady(sceneId, 0);
        }
      }
    })();

    return () => {
      live = false;
      useBootStore.getState().markUnready(sceneId);
    };
  }, [gl, scene, camera, sceneId]);
}
