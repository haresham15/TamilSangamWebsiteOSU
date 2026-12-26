// src/gl/warmScene.ts
import * as THREE from "three";

/** Give up waiting after this long and draw anyway: a slow start beats a hero that never appears. */
const GIVE_UP_MS = 20000;

/**
 * Builds every shader a scene needs without blocking the page. Resolves when they are ready to draw.
 * Keep the scene undrawn until then: the first draw of an unfinished program waits for it, which is
 * the freeze this avoids.
 *
 * `linear` must say where the scene is drawn. three builds different programs for the canvas (tone
 * mapped, sRGB) and for a render target (linear), so warming for the wrong one is wasted work.
 */
export async function warmScene(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, linear: boolean): Promise<void> {
  const target = linear ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }) : null;
  const previous = gl.getRenderTarget();
  const { visible } = scene;
  let compiled: Promise<unknown>;
  try {
    // Programs are chosen while compileAsync runs; only the waiting is asynchronous.
    scene.visible = true; // lights in a hidden scene are not counted
    gl.setRenderTarget(target);
    compiled = gl.compileAsync(scene, camera);
  } finally {
    scene.visible = visible;
    gl.setRenderTarget(previous);
    target?.dispose();
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([compiled, new Promise((resolve) => { timer = setTimeout(resolve, GIVE_UP_MS); })]);
  clearTimeout(timer);
}

export function nextFrames(count: number): Promise<void> {
  return new Promise((resolve) => {
    const step = () => (count-- > 0 ? requestAnimationFrame(step) : resolve());
    step();
  });
}

/** The parts of PMREMGenerator used below. Private in three r186, so every use is checked. */
interface PmremInternals {
  _setSize?: (size: number) => void;
  _allocateTargets?: () => THREE.WebGLRenderTarget;
  _ggxMaterial?: THREE.ShaderMaterial | null;
  _lodMeshes?: THREE.Mesh[];
}

/**
 * Builds three's environment-blur shader ahead of a PMREM bake of cube size `size`. Baking first
 * would build it inside the frame (0.7 to 0.9 s on Windows). Call `release` after the bake: until
 * then the program stays cached for the bake to reuse.
 */
export function warmPmrem(gl: THREE.WebGLRenderer, size: number): { ready: Promise<void>; release: () => void } {
  const generator = new THREE.PMREMGenerator(gl);
  const internals = generator as unknown as PmremInternals;
  const scene = new THREE.Scene();
  let ready = Promise.resolve();
  if (internals._setSize && internals._allocateTargets) {
    internals._setSize(size);
    internals._allocateTargets().dispose();
    // three keys programs by the geometry's attributes too, so this must be one of its own meshes.
    const mesh = internals._lodMeshes?.[1];
    if (mesh && internals._ggxMaterial) {
      mesh.material = internals._ggxMaterial;
      scene.add(mesh);
      ready = warmScene(gl, scene, new THREE.OrthographicCamera(), true).catch(() => undefined);
    }
  }
  return { ready, release: () => generator.dispose() };
}
