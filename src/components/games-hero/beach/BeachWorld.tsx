// src/components/games-hero/beach/BeachWorld.tsx
"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useHeroAsset, type HeroMeshes } from "@/gl/art/heroAsset";
import { useDisposeOnUnmount } from "@/gl/dispose";
import { ContactShadows, type ContactSpot } from "@/gl/art/ContactShadow";
import { FOUNTAIN, GROUND_TOP, PALMS, PARASOL, SUV_XS, SUV_Z } from "./beachLayout";
import {
  BEACH_PROPS_URL,
  BEACH_PROP_NAMES,
  FOG_COLOR,
  FOG_DENSITY,
  SUN_COLOR,
  SUN_DIRECTION,
  SUN_INTENSITY,
  TRUCK_BODY_PARTS,
  TRUCK_WHEEL_PARTS,
  bakeSkyEnvironment,
  blastGust,
  buildCanopy,
  buildFence,
  buildOcean,
  buildPlaster,
  buildSand,
  buildStone,
  createBeachMaterials,
  palmMatrix,
  prepareBeachProps,
  truckMatrix,
  truckSwing,
} from "./beachWorldBuild";

export type BeachQuality = 0 | 1 | 2;

/**
 * Waits for the prop file before mounting the hero scene. Suspending inside the scene instead would
 * throw away the render targets it had just allocated.
 */
export function BeachPropsGate({ children }: { children: ReactNode }) {
  useHeroAsset(BEACH_PROPS_URL, BEACH_PROP_NAMES);
  return children;
}

export interface BeachWorldProps {
  /** 0 best (animated sea and palms, 2K shadow map) → 2 mobile (1K shadow map, no sand ripples or glints). */
  quality: BeachQuality;
  /** Hero scroll progress: the blast rocks the trucks and blows the palms, the same in both directions. */
  progressRef: RefObject<number>;
  /** Holds ambient motion at t = 0 for deterministic captures (?debug). */
  frozen?: boolean;
}

/** Soft ground contact under the SUVs and garden props (the sun shadow falls behind them). */
const CONTACT_SPOTS: ContactSpot[] = [
  ...SUV_XS.map((x): ContactSpot => ({ position: [x, GROUND_TOP, SUV_Z], size: [2.9, 5.1], opacity: 0.6 })),
  { position: [FOUNTAIN.x, GROUND_TOP, FOUNTAIN.z], size: [2.4, 2.4], opacity: 0.45 },
  { position: [PARASOL.x, GROUND_TOP, PARASOL.z], size: [0.45, 0.45], opacity: 0.4 },
];

type Props = HeroMeshes<(typeof BEACH_PROP_NAMES)[number]>;
type Materials = ReturnType<typeof createBeachMaterials>;

/** Three trucks (body and wheels apart, so only the body rocks) and five palms: eight draws. */
function createInstances(props: Props, m: Materials) {
  const geometry = Object.fromEntries(BEACH_PROP_NAMES.map((name) => [name, props[name].geometry])) as Record<keyof Props, THREE.BufferGeometry>;
  prepareBeachProps(geometry);
  const material: Partial<Record<keyof Props, THREE.Material>> = {
    TruckBody: m.suvBody, TruckGlass: m.suvGlass, TruckTrim: m.suvDark, TruckChrome: m.suvChrome,
    TruckTyres: m.suvDark, TruckRims: m.suvChrome, PalmTrunk: m.bark, PalmFronds: m.fronds,
  };
  const make = (name: keyof Props, count: number, place: (i: number) => THREE.Matrix4) => {
    const mesh = new THREE.InstancedMesh(geometry[name], material[name], count);
    mesh.name = name;
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, place(i));
    mesh.castShadow = name === "TruckBody" || name === "TruckTrim" || name === "TruckTyres";
    mesh.receiveShadow = mesh.castShadow;
    return mesh;
  };
  const bodies = TRUCK_BODY_PARTS.map((name) => make(name, SUV_XS.length, (i) => truckMatrix(i)));
  const wheels = TRUCK_WHEEL_PARTS.map((name) => make(name, SUV_XS.length, (i) => truckMatrix(i)));
  const palms = (["PalmTrunk", "PalmFronds"] as const).map((name) => make(name, PALMS.length, palmMatrix));
  // The four body parts of a truck move as one, so they read one buffer.
  const rocking = bodies[0].instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (const mesh of bodies) mesh.instanceMatrix = rocking;
  return { rocking, all: [...bodies, ...wheels, ...palms] };
}

/** Shadow maps are rendered for the first few frames (materials still compiling), then held. */
const SHADOW_WARMUP_FRAMES = 3;

/**
 * The sunlit beach compound behind the Games hero: sky, sand, sea, breached wall, iron fence,
 * three SUVs, palms and the garden fountain, laid out from beachLayout (the Blender scene).
 *
 * Owns its scene's `fog` and `environment` (a baked sky PMREM) while mounted, so mount it in its
 * own scene. Output is scene-linear HDR, calibrated on the offline plates (Blender AgX at
 * −0.7 EV) and tone mapped with ACES by LayeredFocusCompositor. One shadow-casting light, rendered once.
 */
export function BeachWorld({ quality, progressRef, frozen = false }: BeachWorldProps) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  const time = useMemo(() => ({ value: 0 }), []);
  const sway = useMemo(() => ({ value: 0 }), []);
  const geometries = useMemo(
    () => ({
      dome: new THREE.SphereGeometry(1, 32, 16),
      sand: buildSand(),
      ocean: buildOcean(),
      plaster: buildPlaster(),
      stone: buildStone(),
      fence: buildFence(),
      canopy: buildCanopy(),
    }),
    []
  );
  const gust = useMemo(() => ({ value: 0 }), []);
  const props = useHeroAsset(BEACH_PROPS_URL, BEACH_PROP_NAMES);
  const materials = useMemo(() => createBeachMaterials(time, sway, gust, quality < 2), [time, sway, gust, quality]);
  const instances = useMemo(() => createInstances(props, materials), [props, materials]);
  const fog = useMemo(() => new THREE.FogExp2(FOG_COLOR, FOG_DENSITY), []);
  const sun = useMemo(() => {
    const light = new THREE.DirectionalLight(SUN_COLOR, SUN_INTENSITY);
    light.name = "BeachSun";
    light.target.position.set(2, 0, -29);
    light.position.copy(light.target.position).addScaledVector(SUN_DIRECTION, 60);
    light.castShadow = true;
    const size = quality === 0 ? 2048 : 1024;
    light.shadow.mapSize.set(size, size);
    Object.assign(light.shadow.camera, { left: -22, right: 22, top: 20, bottom: -20, near: 20, far: 110 });
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.bias = -0.0004;
    light.shadow.normalBias = 0.03;
    light.shadow.autoUpdate = false;
    light.shadow.needsUpdate = true;
    return light;
  }, [quality]);
  useDisposeOnUnmount(geometries, materials, sun);
  // Instance buffers only: the prop geometry belongs to the cached file, which useHeroAsset releases.
  useEffect(() => () => instances.all.forEach((mesh) => mesh.dispose()), [instances]);

  // Sky reflections and fill: bake before the first frame so nothing renders unlit.
  useLayoutEffect(() => {
    const environment = bakeSkyEnvironment(gl, geometries.dome);
    const previousEnvironment = scene.environment;
    const previousFog = scene.fog;
    scene.environment = environment.texture;
    scene.fog = fog;
    return () => {
      if (scene.environment === environment.texture) scene.environment = previousEnvironment;
      if (scene.fog === fog) scene.fog = previousFog;
      environment.dispose();
    };
  }, [gl, scene, geometries.dome, fog]);

  const warmup = useRef(SHADOW_WARMUP_FRAMES);
  useEffect(() => {
    warmup.current = SHADOW_WARMUP_FRAMES;
    sun.shadow.needsUpdate = true;
  }, [sun]);

  const posed = useRef(NaN);
  const swings = useRef([0, 0, 0]);
  useEffect(() => { posed.current = NaN; swings.current.fill(0); }, [instances]);
  const animated = quality === 0 && !frozen;
  useEffect(() => {
    sway.value = quality === 0 ? 1 : 0;
    if (frozen) time.value = 0;
  }, [quality, frozen, sway, time]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (warmup.current > 0) {
      warmup.current--;
      sun.shadow.needsUpdate = true;
    }
    if (animated && dt > 0) time.value += dt;
    const p = progressRef.current ?? 0;
    if (p !== posed.current) {
      posed.current = p;
      gust.value = blastGust(p);
      // Upload only while a truck rocks: rewriting a buffer the GPU still reads stalls the frame.
      let moved = false;
      for (let i = 0; i < SUV_XS.length; i++) {
        const swing = truckSwing(i, p);
        if (swing === swings.current[i]) continue;
        swings.current[i] = swing;
        truckMatrix(i, p).toArray(instances.rocking.array, i * 16);
        moved = true;
      }
      if (moved) instances.rocking.needsUpdate = true;
    }
  });

  return (
    <group name="BeachWorld">
      <mesh name="BeachSky" geometry={geometries.dome} material={materials.sky} frustumCulled={false} renderOrder={-1000} />
      <mesh name="BeachSand" geometry={geometries.sand} material={materials.sand} receiveShadow />
      <mesh name="BeachOcean" geometry={geometries.ocean} material={materials.ocean} />
      <mesh name="CompoundPlaster" geometry={geometries.plaster} material={materials.plaster} castShadow receiveShadow />
      <mesh name="CompoundStone" geometry={geometries.stone} material={materials.stone} castShadow receiveShadow />
      <mesh name="IronFence" geometry={geometries.fence} material={materials.iron} castShadow />
      {instances.all.map((mesh) => <primitive key={mesh.name} object={mesh} dispose={null} />)}
      <mesh name="Fountain" geometry={props.Fountain.geometry} material={materials.stone} position={[FOUNTAIN.x, GROUND_TOP, FOUNTAIN.z]} castShadow receiveShadow dispose={null} />
      <mesh name="ParasolCanvas" geometry={geometries.canopy} material={materials.canvas} castShadow receiveShadow />
      <ContactShadows spots={CONTACT_SPOTS} />
      <primitive object={sun} />
      <primitive object={sun.target} />
      <hemisphereLight args={["#8fa3cc", "#a8764c", 0.55]} />
    </group>
  );
}
