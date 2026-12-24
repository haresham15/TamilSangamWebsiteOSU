// src/gl/art/heroAsset.ts
"use client";

import { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

/** Self-hosted Draco decoder; drei's default would fetch it from a Google CDN. */
const DRACO_PATH = "/decoders/draco/";

export type HeroMeshes<K extends string> = Record<K, THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>>;

/**
 * Loads a hero GLB built by scripts/blender and returns its meshes by name. Suspends, so mount
 * it (and the scene's useWarmup) inside one <Suspense>: the hero is revealed only once complete.
 * A failed load or a missing mesh throws to the SceneView boundary, which shows the poster.
 *
 * GPU memory is released on unmount. The decoded file stays in drei's cache, so coming back to
 * the page re-uploads without another download. Clone materials before patching them.
 */
export function useHeroAsset<K extends string>(url: string, names: readonly K[]): HeroMeshes<K> {
  const { scene } = useGLTF(url, DRACO_PATH, false);
  const meshes = useMemo(() => {
    const found = {} as HeroMeshes<K>;
    for (const name of names) {
      const mesh = scene.getObjectByName(name);
      if (!(mesh instanceof THREE.Mesh)) throw new Error(`${url} has no mesh "${name}"`);
      found[name] = mesh as HeroMeshes<K>[K];
      for (const map of materialMaps(mesh.material)) map.anisotropy = 4;
    }
    return found;
    // `names` is a constant list at every call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, url]);

  useEffect(() => () => releaseHeroMeshes(meshes), [meshes]);
  return meshes;
}

/** Starts a download early, so a scene's assets load side by side instead of one per suspend. */
export function preloadHeroAsset(url: string) {
  useGLTF.preload(url, DRACO_PATH, false);
}

/** Frees the GPU buffers and textures behind a set of hero meshes. */
export function releaseHeroMeshes(meshes: Record<string, THREE.Mesh>) {
  for (const mesh of Object.values(meshes)) {
    mesh.geometry.dispose();
    for (const map of materialMaps(mesh.material)) map.dispose();
  }
}

function materialMaps(material: THREE.Material | THREE.Material[]): THREE.Texture[] {
  return [material].flat().flatMap((m) => Object.values(m).filter((v): v is THREE.Texture => v instanceof THREE.Texture));
}
