"use client";

// Events hero, art pass: a night celebration in a factory hall, after the "Naa Ready" song from
// Leo (docs/heroes/film-references.md). One sodium lamp array behind the stage is the key and
// the only shadow caster. Amber falls from above, crimson comes in from the sides, and cold
// steel is only a faint edge until the back doors open onto snow at the end of the scroll.
// The Sangam coin hangs over a riveted drum, hot from the furnace, and settles on its lion.
// Light hierarchy: backlight (key/rim) ≫ coin spots > crimson sides > sweeping heads > fill.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { NO_REFLECT, PlanarReflectionPass } from "@/gl/art/PlanarReflectionPass";
import { createPlanarReflection } from "@/gl/art/planarReflection";
import { StudioRig, type StudioStrip } from "@/gl/art/StudioRig";
import { useShadowUpdates } from "@/gl/shadows";
import { useDisposeOnUnmount } from "@/gl/dispose";
import { ContactShadows, type ContactSpot } from "@/gl/art/ContactShadow";
import { DustMotes, HazeLayer, LightShaft } from "@/gl/art/Atmosphere";
import type { Vec3 } from "@/gl/art/geometry";
import { PhoneTorches, type TorchSpot } from "../PhoneTorches";
import { Backlight } from "./Backlight";
import { StruckCoin } from "./StruckCoin";
import { ArenaCrowd } from "./ArenaCrowd";
import { SparkFountains } from "./SparkFountains";
import { Flurry, HeadlightBeams, LampStrings, LionBanner, SnowDoors, StackedGoods, useFlicker } from "./ForgeNight";
import { FORGE, doorsOpen } from "./forgeMood";
import { getScrollProgress } from "../useScrollCinematic";
import {
  BACKLIGHT,
  BAY_Z,
  COLUMN_X,
  DECK_Y,
  COIN_POS,
  COIN_RADIUS,
  LAMP_TILT,
  STAGE_RADIUS,
  TRUSS_LAMPS,
  TRUSS_Y,
  TRUSS_Z,
  buildHotSeam,
  buildStageDrum,
  buildSteelwork,
  buildWalls,
  layoutCrowd,
} from "./forgeGeometry";
import {
  createFloorMaterial,
  createHotSeamMaterial,
  createLensMaterial,
  createSteelMaterial,
  createWallMaterial,
  createWallTexture,
} from "./forgeMaterials";

export type ForgeQuality = 0 | 1 | 2;

/** What the metal reflects: the hot array behind, two tall front strips, crimson sides. */
const ARENA_STRIPS: StudioStrip[] = [
  { position: [0, 3, -8], size: [4.5, 4.5], color: "#ff9a48", intensity: 5 },
  { position: [-7, 3, 6], size: [1.4, 9], color: "#ffd9a0", intensity: 5 },
  { position: [6, 2, 8], size: [2.4, 8], color: "#ffc274", intensity: 3.2 },
  { position: [0, 6, 9], size: [9, 2], color: "#ffe6bd", intensity: 2.4 },
  { position: [0, 10, -2], size: [16, 5], color: "#ff7b2a", intensity: 0.9 },
  { position: [-10, 3, -1], size: [2, 7], color: "#ff1a2e", intensity: 3 },
  { position: [10, 3, -1], size: [2, 7], color: "#ff1a2e", intensity: 3 },
];

// Back corners of the deck: the fountains rise beside the coin, above the crowd's heads.
const GERBS: Vec3[] = [
  [-2.0, DECK_Y, -1.1],
  [2.0, DECK_Y, -1.1],
];

/** One moving head on the truss: a visible beam, with a real narrow spot when `lit`. */
function SweepingBeam({ source, phase, lit = false }: { source: Vec3; phase: number; lit?: boolean }) {
  const group = useRef<THREE.Group>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, -9, 0);
    return o;
  }, []);
  const time = useRef(phase * 10);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    time.current += dt;
    const g = group.current;
    if (!g) return;
    const t = time.current;
    g.rotation.z = Math.sign(source[0]) * (0.32 + 0.26 * Math.sin(t * 0.37 + phase));
    g.rotation.x = -0.55 + 0.16 * Math.sin(t * 0.29 + phase * 2.0);
    if (spot.current && spot.current.target !== target) spot.current.target = target;
  });
  return (
    <group ref={group} position={source}>
      <primitive object={target} />
      {lit && <spotLight ref={spot} color="#ff9a3c" intensity={90} angle={0.12} penumbra={0.65} decay={2} />}
      <LightShaft from={[0, 0, 0]} to={[0, -9, 0]} width={0.28} spread={5.2} color="#ff8f30" intensity={lit ? 0.52 : 0.4} />
    </group>
  );
}

/** The smoke clears as the doors part, so the snow shows through. */
const warmAir = () => 1 - 0.8 * doorsOpen(getScrollProgress());

const SIDE: Vec3 = [9, 5, 1];
const OUTSIDE = new THREE.Vector3(-3, 9, -14);
const COLD = new THREE.Color(FORGE.coldEdge);

/** Crimson from both sides, amber from the roof. The right side turns to snow light as the doors part. */
function HallLight() {
  const left = useRef<THREE.DirectionalLight>(null);
  const right = useRef<THREE.DirectionalLight>(null);
  useFlicker(left, 3.0, 11);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;
    if (!right.current) return;
    // One light, two jobs: every extra one makes each lit shader slower to compile on a first visit.
    const open = doorsOpen(getScrollProgress());
    right.current.position.set(...SIDE).lerp(OUTSIDE, open);
    right.current.color.set("#ff2a18").lerp(COLD, open);
    right.current.intensity = 2.4 + 1.6 * open;
  });
  return (
    <>
      <hemisphereLight args={["#d97a30", "#4a0a10", 1.15]} userData={{ gradeRole: "fill" }} />
      <directionalLight ref={left} position={[-9, 4, 3]} color={FORGE.crimson} intensity={3.0} />
      <directionalLight ref={right} position={SIDE} color="#ff2a18" intensity={2.4} />
    </>
  );
}

export function ForgeArena({ quality }: { quality: ForgeQuality }) {
  const geometries = useMemo(
    () => ({
      steel: buildSteelwork(quality),
      drum: buildStageDrum(quality),
      seam: buildHotSeam(),
      walls: buildWalls(),
      floor: new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
      lens: new THREE.CircleGeometry(0.17, 24).rotateX(Math.PI / 2),
    }),
    [quality]
  );
  const wallTexture = useMemo(() => createWallTexture(quality === 0 ? 1024 : 512), [quality]);
  const reflection = useMemo(() => createPlanarReflection(), []);
  const materials = useMemo(
    () => ({
      steel: createSteelMaterial(),
      floor: createFloorMaterial(reflection),
      wall: createWallMaterial(wallTexture, quality === 0 ? 8 : 4),
      seam: createHotSeamMaterial(),
      lens: createLensMaterial(),
    }),
    [wallTexture, quality, reflection]
  );
  useDisposeOnUnmount(geometries, materials, wallTexture);

  const crowd = useMemo(() => layoutCrowd(quality === 0 ? 0.68 : quality === 1 ? 0.6 : 0.5), [quality]);
  const torches = useMemo<TorchSpot[]>(() => {
    const spots: TorchSpot[] = [];
    crowd.forEach((s, i) => {
      // Roughly one in five holds a phone up, at raised-hand height.
      const h = Math.sin(i * 12.9898 + s.phase * 78.233) * 43758.5453;
      const r = h - Math.floor(h);
      if (r < 0.12) spots.push({ x: s.x + (r - 0.06) * 3, y: s.y + (1.95 + r * 2.5) * s.scale, z: s.z });
    });
    return spots;
  }, [crowd]);

  const contactSpots = useMemo<ContactSpot[]>(() => {
    const spots: ContactSpot[] = [{ position: [0, 0, 0], size: [(STAGE_RADIUS + 0.6) * 2.2, (STAGE_RADIUS + 0.6) * 2.2], opacity: 0.75 }];
    for (const z of BAY_Z) for (const x of [-COLUMN_X, COLUMN_X]) spots.push({ position: [x, 0, z], size: [1.3, 1.1], opacity: 0.7 });
    for (const sx of [-1, 1]) spots.push({ position: [BACKLIGHT[0] + sx * 2.07, 0, BACKLIGHT[2] - 0.2], size: [1.1, 1.0], opacity: 0.7 });
    // The coin's plinth on the deck, and a dark footprint under every member of the crowd.
    spots.push({ position: [0, DECK_Y + 0.12, 0], size: [1.2, 0.7], opacity: 0.7 });
    // One soft pool per three people (they overlap anyway); every-member decals cost real overdraw.
    crowd.forEach((s, i) => {
      if (i % 3 === 0 && s.y === 0) spots.push({ position: [s.x, 0, s.z], size: [1.6 * s.scale, 1.1 * s.scale], opacity: 0.55 });
    });
    return spots;
  }, [crowd]);

  // One caster (the backlight). Moving casters are small, so refresh every few frames.
  useShadowUpdates({ mode: "everyN", n: quality === 0 ? 3 : 5 });

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    materials.seam.uniforms.uTime.value += dt;
  });

  const shadowMapSize = quality === 0 ? 1024 : 512;

  return (
    <>
      <color attach="background" args={[FORGE.void]} />
      <fogExp2 attach="fog" args={[FORGE.fog, 0.03]} />

      <StudioRig strips={ARENA_STRIPS} ambient="#140807" />

      {/* Light hierarchy */}
      <HallLight />
      <Backlight shadowMapSize={shadowMapSize} />
      <spotLight
        position={[0, TRUSS_Y - 0.6, TRUSS_Z + 0.3]}
        target-position={COIN_POS}
        color="#ffb45c"
        intensity={46}
        angle={0.36}
        penumbra={0.85}
        decay={2}
        userData={{ gradeRole: "rim" }}
      />
      {/* Front key on the coin face (untagged: the grade's tier-B tint leaves it alone). */}
      <spotLight position={[0, 5.2, 7.5]} target-position={COIN_POS} color="#ffe0a0" intensity={120} angle={0.16} penumbra={0.6} decay={2} />
      {quality < 2 && <SweepingBeam source={[-4.9, TRUSS_Y - 0.3, TRUSS_Z]} phase={0} lit />}
      {quality < 2 && <SweepingBeam source={[4.9, TRUSS_Y - 0.3, TRUSS_Z]} phase={1.7} lit />}
      {quality === 0 && <SweepingBeam source={[-2.6, TRUSS_Y - 0.3, TRUSS_Z]} phase={3.1} />}
      {quality === 0 && <SweepingBeam source={[2.6, TRUSS_Y - 0.3, TRUSS_Z]} phase={4.4} />}

      {/* Hall */}
      <mesh geometry={geometries.floor} material={materials.floor} receiveShadow userData={NO_REFLECT} />
      <PlanarReflectionPass reflection={reflection} fade={0.03} />
      <mesh geometry={geometries.walls} material={materials.wall} />
      <SnowDoors wall={materials.wall} />
      {/* Out of the floor's mirror pass: the crowd hides that floor, and it would draw all this twice. */}
      <group userData={NO_REFLECT}>
        <LionBanner />
        <StackedGoods />
        <LampStrings />
        {quality < 2 && <HeadlightBeams />}
      </group>
      {/* The hall steel only receives: its shadows fell off-frame and cost a full pass. */}
      <mesh geometry={geometries.steel} material={materials.steel} receiveShadow />
      <ContactShadows spots={contactSpots} softness={0.8} />

      {/* Stage */}
      <mesh geometry={geometries.drum} material={materials.steel} castShadow receiveShadow />
      <mesh geometry={geometries.seam} material={materials.seam} />
      {TRUSS_LAMPS.map((p, i) => (
        <mesh key={i} geometry={geometries.lens} material={materials.lens} position={p} rotation={[LAMP_TILT, 0, 0]} />
      ))}
      <StruckCoin position={COIN_POS} radius={COIN_RADIUS} />

      {/* Audience */}
      <group userData={NO_REFLECT}>
        <ArenaCrowd slots={crowd} />
      </group>
      <PhoneTorches spots={torches} />
      <SparkFountains emitters={GERBS} perEmitter={quality === 0 ? 320 : quality === 1 ? 200 : 120} />

      <group userData={NO_REFLECT}>
      {/* Embers between the bursts; snow once the doors part. */}
      <Flurry position={[0, 3.6, 0]} box={[15, 7, 13]} flow={[0.1, 0.55, 0.05]} sway={0.28} count={quality === 0 ? 170 : 80} size={34} colors={[FORGE.amber, FORGE.gold]} intensity={2.4} seed={91} />
      <Flurry position={[0, 3.2, -2]} box={[15, 7, 17]} flow={[0.25, -0.7, 1.5]} sway={0.35} count={quality === 0 ? 420 : 200} size={40} colors={["#dcebff", "#9fc4ff"]} intensity={1.1} seed={37} amount={doorsOpen} />

      {/* Air: two smoke depths drifting against each other, crimson behind, amber on the floor. */}
      {/* Kit layers output colour·a with alpha a (≈ intensity² on screen), so values look high. */}
      <HazeLayer position={[BACKLIGHT[0], BACKLIGHT[1], BACKLIGHT[2] + 0.9]} size={[12, 8]} color="#ff7420" intensity={0.36} level={warmAir} />
      <HazeLayer position={[0, 6.6, -7.2]} size={[27, 10]} color="#b80c1c" intensity={0.62} flow={-3} level={warmAir} />
      {/* Lit air over the stage and crowd: fills the mid frame the beams cut through. */}
      <HazeLayer position={[0, 4.8, -1.2]} size={[23, 8]} color="#d65a18" intensity={0.42} flow={-2} level={warmAir} />
      <HazeLayer position={[0, 1.9, 3.4]} size={[22, 4.5]} color="#e8741c" intensity={0.36} flow={4} level={warmAir} />
      <DustMotes position={[0, 3.2, -1]} size={[8, 5.5, 7]} count={quality === 0 ? 380 : 180} color="#ffb060" intensity={0.55} pointSize={22} drift={[0.015, 0.03, 0]} />
      {TRUSS_LAMPS.filter((_, i) => quality === 0 || i === 1 || i === 2).map(([x, y, z], i) => (
        <LightShaft key={i} from={[x, y - 0.05, z]} to={[x * 0.3, DECK_Y, -0.3]} width={0.42} spread={3.6} color="#ff9c44" intensity={0.36} />
      ))}
      </group>
    </>
  );
}
