"use client";

// Cinematic About hero: a dusk ascent through five tala gateways toward a gopuram in the
// haze. The stucco gateways and the distant tower are one instanced Blender
// module; the five cast-bronze Brahma Mudi medallions are two instanced draws.

import React, { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { useShadowUpdates } from "@/gl/shadows";
import { useDisposeOnUnmount } from "@/gl/dispose";
import { applyInstanceTransforms, type Transform } from "@/gl/art/geometry";
import { createSurfaceMaterial, withEdgeLight, withSurfaceDetail } from "@/gl/art/surface";
import { StudioRig, useStudioReflections, type StudioStrip } from "@/gl/art/StudioRig";
import { preloadHeroAsset, useHeroAsset } from "@/gl/art/heroAsset";
import { DustMotes, HazeLayer } from "@/gl/art/Atmosphere";
import { ContactShadows, type ContactSpot } from "@/gl/art/ContactShadow";
import { SceneHold, useWarmup } from "@/components/gl/useWarmup";
import type { RenderMode } from "@/components/providers/useRenderMode";
import { createCinemaCameraDamper } from "@/lib/cinemaCameraDamper";
import { createHeroKineticsTracker } from "@/lib/heroKinetics";
import {
  TALA_COUNT,
  visiblePortalCount,
  OPENING_HALF,
  buildStoneworks,
  cameraBeat,
  patternBeat,
  crownTransforms,
  kalasamGeometry,
  kalasamTransforms,
  portalTransforms,
  ringTransforms,
  talaY,
  talaZ,
  terraceHeight,
  towerTransforms,
  towerLampTransforms,
  cachedGeometry,
  pavingTransforms,
  slabGeometry,
} from "./gopuramArt";

/** Low sun from the right, a little in front of the facades: it rakes across every moulding. */
const SUN_DIR = new THREE.Vector3(1, 0.45, 0.32).normalize().toArray() as [number, number, number];
const SKY = { zenith: "#262447", mid: "#83567c", horizon: "#f09a62", sun: "#ffc890" };
const FOG = "#8a6a72";

const GATEWAY_URL = "/models/about/gateway.glb";
const MEDALLION_URL = "/models/about/medallion.glb";
preloadHeroAsset(GATEWAY_URL);
preloadHeroAsset(MEDALLION_URL);

interface SceneProps {
  scrollProgressRef: React.RefObject<number>;
  isMobile: boolean;
  mode: Exclude<RenderMode, "static">;
  qualityLevel: number;
}

function GopuramWarmup() {
  useWarmup("about-gopuram");
  return null;
}

// ---------------------------------------------------------------------------------------

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const SKY_FRAG = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 uZenith, uMid, uHorizon, uSun, uSunDir;
  uniform float uDrift;
  float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float cloud(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03; a *= 0.5; }
    return s;
  }
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = mix(uHorizon, uMid, smoothstep(-0.02, 0.2, h));
    col = mix(col, uZenith, smoothstep(0.18, 0.62, h));
    float s = max(dot(d, uSunDir), 0.0);
    // Two decks of long dusk cloud on a flat ceiling: shadowed bellies, edges lit toward the sun.
    float up = max(h, 0.0) + 0.09;
    vec2 q = d.xz / up;
    float low = cloud(q * vec2(0.34, 1.05) + vec2(uDrift, 3.0));
    float lit = cloud(q * vec2(0.34, 1.05) + vec2(uDrift, 3.0) + normalize(uSunDir.xz) * 0.22);
    float body = smoothstep(0.50, 0.74, low) * smoothstep(0.02, 0.12, h) * smoothstep(0.85, 0.35, h);
    float edge = clamp((low - lit) * 3.2 + 0.28, 0.0, 1.0);
    vec3 belly = mix(uHorizon * vec3(0.62, 0.42, 0.46), uZenith * 0.95, smoothstep(0.05, 0.40, h));
    vec3 rim = mix(uSun * 1.15, uHorizon, 0.35) * (0.55 + 0.9 * pow(s, 2.0));
    col = mix(col, mix(belly, rim, edge), body * 0.86);
    float veil = smoothstep(0.45, 0.85, cloud(q * vec2(0.9, 3.4) + 9.0)) * smoothstep(0.10, 0.30, h);
    col += uHorizon * veil * 0.16;
    col += uSun * (pow(s, 5.0) * 0.32 + pow(s, 48.0) * 0.5) * smoothstep(-0.2, 0.1, h);
    col = mix(col, uHorizon * 0.45, smoothstep(0.0, -0.3, h));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** A tower doorway seen from far off: dark passage, oil lamps glowing low in the middle. */
const LAMP_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;
const LAMP_FRAG = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vec2 q = (vUv - vec2(0.5, 0.16)) * vec2(1.5, 1.0);
    float d = length(q);
    vec3 col = vec3(0.10, 0.045, 0.05) + vec3(0.95, 0.30, 0.06) * exp(-d * 3.6) + vec3(3.2, 1.7, 0.6) * exp(-d * d * 260.0);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Dusk dome that rides with the camera (one draw, no texture). */
function DuskSky() {
  const ref = useRef<THREE.Mesh>(null);
  const { geometry, material } = useMemo(() => {
    const geometry = new THREE.SphereGeometry(240, 32, 16);
    const material = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: {
        uZenith: { value: new THREE.Color(SKY.zenith) },
        uMid: { value: new THREE.Color(SKY.mid) },
        uHorizon: { value: new THREE.Color(SKY.horizon) },
        uSun: { value: new THREE.Color(SKY.sun) },
        uSunDir: { value: new THREE.Vector3(...SUN_DIR) },
        uDrift: { value: 0 },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    return { geometry, material };
  }, []);
  useDisposeOnUnmount(geometry, material);
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0 || !ref.current) return;
    ref.current.position.copy(camera.position);
    material.uniforms.uDrift.value += dt * 0.006;
  });
  return <mesh ref={ref} geometry={geometry} material={material} renderOrder={-10} frustumCulled={false} />;
}

/** What the bronze mirrors: a long low sun, a thin bright cloud line, violet sky, dark ground. */
const DUSK_STRIPS: StudioStrip[] = [
  { position: [9, 1.5, 2], size: [10, 1.6], color: "#ffb468", intensity: 11 },
  { position: [4, 6, 6], size: [12, 0.7], color: "#ffe0b8", intensity: 7 },
  { position: [0, 9, 0], size: [16, 16], color: "#8a78b8", intensity: 0.9 },
  { position: [-9, 2, 3], size: [1.2, 9], color: "#a99be0", intensity: 2.4 },
  { position: [0, -7, 0], size: [16, 6], color: "#7a5238", intensity: 0.35 },
];

// ---------------------------------------------------------------------------------------

const KEY_OFFSET = new THREE.Vector3(...SUN_DIR).multiplyScalar(70);

function ShadowRefresh({ onReady }: { onReady: (invalidate: () => void) => void }) {
  const invalidate = useShadowUpdates({ mode: "onChange" });
  useEffect(() => onReady(invalidate), [invalidate, onReady]);
  return null;
}

/**
 * Light hierarchy: the sun key (sole shadow caster, its frustum stepping along with the
 * camera), a dim indigo sky fill and a cool mint rim from behind the tower.
 */
function TempleLight({ shadowSize }: { shadowSize: number }) {
  const key = useRef<THREE.DirectionalLight>(null);
  const lastStep = useRef(Number.NaN);
  const invalidateRef = useRef<() => void>(() => {});
  const onReady = React.useCallback((fn: () => void) => {
    invalidateRef.current = fn;
  }, []);

  useEffect(() => {
    const light = key.current;
    if (!light) return;
    const cam = light.shadow.camera;
    cam.left = -26;
    cam.right = 26;
    cam.top = 26;
    cam.bottom = -26;
    cam.near = 20;
    cam.far = 140;
    cam.updateProjectionMatrix();
  }, []);

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05);
    const light = key.current;
    if (dt <= 0 || !light) return;
    // Centre the shadow frustum ahead of the lens, in 6 m steps so the map does not swim.
    const step = Math.round((camera.position.z - 12) / 6);
    if (step === lastStep.current) return;
    lastStep.current = step;
    const cz = step * 6;
    const cy = terraceHeight(cz) + 6;
    light.target.position.set(0, cy, cz);
    light.position.set(KEY_OFFSET.x, cy + KEY_OFFSET.y, cz + KEY_OFFSET.z);
    light.target.updateMatrixWorld();
    invalidateRef.current();
  });

  return (
    <>
      <directionalLight
        ref={key}
        color="#ffb066"
        intensity={10}
        castShadow={shadowSize > 0}
        shadow-mapSize={[shadowSize || 1, shadowSize || 1]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        userData={{ gradeRole: "key" }}
      />
      <hemisphereLight args={["#7f8ed6", "#6b4530", 0.95]} userData={{ gradeRole: "fill" }} />
      <directionalLight position={[-30, 26, -60]} color="#8f7fe0" intensity={1.6} userData={{ gradeRole: "rim" }} />
      {shadowSize > 0 && <ShadowRefresh onReady={onReady} />}
    </>
  );
}

// ---------------------------------------------------------------------------------------

function useInstances(ref: React.RefObject<THREE.InstancedMesh | null>, transforms: Transform[], ready: unknown = true) {
  useEffect(() => {
    if (ref.current) applyInstanceTransforms(ref.current, transforms);
  }, [ref, transforms, ready]);
}

/** Baked stucco: relief and dirt come from the GLB, large-scale staining from the detail layer. */
function useStucco(source: THREE.MeshStandardMaterial) {
  const material = useMemo(() => {
    const m = withSurfaceDetail(source.clone(), {
      scale: 1.6, albedoVariation: 0.22, tint: "#8d6f55", tintAmount: 0.5, roughnessVariation: 0.08, bump: 0,
      grimeColor: "#2a1d16", grimeAmount: 0.35, grimeTo: 1.6,
      wrapColor: "#ff9a66", wrapStrength: 0.4,
    });
    m.normalScale.set(1.35, 1.35);
    return m;
  }, [source]);
  useDisposeOnUnmount(material);
  return material;
}

/** Gateways, tower tiers, crowns, kalasams and the granite terraces. */
function Architecture({ shadows, lean }: { shadows: boolean; lean: boolean }) {
  const { gateway, crown } = useHeroAsset(GATEWAY_URL, ["gateway", "crown"]);
  const plaster = useStucco(gateway.material);
  const lampRef = useRef<THREE.InstancedMesh>(null);
  const moduleRef = useRef<THREE.InstancedMesh>(null);
  const towerRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);
  const kalasamRef = useRef<THREE.InstancedMesh>(null);
  const slabRef = useRef<THREE.InstancedMesh>(null);

  const geometries = useMemo(
    () => ({
      kalasam: kalasamGeometry(),
      stone: cachedGeometry("stone", () => buildStoneworks()),
      slab: slabGeometry(),
      lamp: new THREE.PlaneGeometry(1, 1),
    }),
    []
  );
  const materials = useMemo(
    () => ({
      // `lean` (Tier B / phones) drops the micro-normal: the bump pass is the costliest part of
      // the detail shader and reads as noise at that pixel density anyway.
      stone: createSurfaceMaterial("stone", { color: "#6b6259" }, { grimeAmount: 0.0, scale: 3, bump: lean ? 0 : 0.006 }),
      // Separate material for the instanced slabs: sharing one material between a Mesh and an
      // InstancedMesh makes three re-resolve its program every frame.
      paving: createSurfaceMaterial("stone", { color: "#6b6259" }, { grimeAmount: 0.0, scale: 3, bump: lean ? 0 : 0.006 }),
      gilt: createSurfaceMaterial("agedBrass", { color: "#d09a45", roughness: 0.27 }, { tintAmount: 0.1 }),
      lamp: new THREE.ShaderMaterial({ vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG }),
    }),
    [lean]
  );
  useDisposeOnUnmount(geometries, materials);

  const transforms = useMemo(
    () => ({ modules: portalTransforms().reverse(), tower: towerTransforms().tiers, crowns: crownTransforms(), kalasams: kalasamTransforms(), slabs: pavingTransforms(), lamps: towerLampTransforms() }),
    []
  );
  useInstances(moduleRef, transforms.modules);
  useInstances(lampRef, transforms.lamps);
  // Far to near, so passed gateways drop off the end without uploading new matrices.
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt > 0 && moduleRef.current) moduleRef.current.count = visiblePortalCount(camera.position.z);
  });
  useInstances(towerRef, transforms.tower);
  useInstances(slabRef, transforms.slabs);
  useInstances(crownRef, transforms.crowns);
  useInstances(kalasamRef, transforms.kalasams);

  const spots = useMemo<ContactSpot[]>(() => {
    const out: ContactSpot[] = [];
    for (let i = 0; i < TALA_COUNT; i++) {
      for (const s of [-1, 1]) out.push({ position: [s * (OPENING_HALF + 1.8), talaY(i), talaZ(i) - 1.6], size: [5.2, 4.8], opacity: 0.6 });
      out.push({ position: [0, talaY(i), talaZ(i) - 1.6], size: [10, 4.2], opacity: 0.35 });
    }
    return out;
  }, []);

  return (
    <>
      <instancedMesh
        ref={moduleRef}
        args={[gateway.geometry, plaster, transforms.modules.length]}
        castShadow={shadows}
        receiveShadow={shadows}
        matrixAutoUpdate={false}
      />
      {/* The tower stands far outside the shadow frustum: kept out of the shadow pass. */}
      <instancedMesh ref={towerRef} args={[gateway.geometry, plaster, transforms.tower.length]} matrixAutoUpdate={false} />
      <instancedMesh ref={lampRef} args={[geometries.lamp, materials.lamp, transforms.lamps.length]} matrixAutoUpdate={false} />
      <instancedMesh ref={crownRef} args={[crown.geometry, plaster, transforms.crowns.length]} castShadow={shadows} receiveShadow={shadows} matrixAutoUpdate={false} />
      <instancedMesh ref={kalasamRef} args={[geometries.kalasam, materials.gilt, transforms.kalasams.length]} castShadow={shadows} matrixAutoUpdate={false} />
      <mesh geometry={geometries.stone} material={materials.stone} castShadow={shadows} receiveShadow={shadows} matrixAutoUpdate={false} />
      <instancedMesh ref={slabRef} args={[geometries.slab, materials.paving, transforms.slabs.length]} receiveShadow={shadows} matrixAutoUpdate={false} />
      <ContactShadows spots={spots} color="#0a0608" />
    </>
  );
}

// ---------------------------------------------------------------------------------------

/** Five Brahma Mudi medallions: static prabha frames, knots turning with the scroll. */
const PATTERN_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uLevel, uTurn;
  float line(float d, float w) { return 1.0 - smoothstep(w - 0.01, w + 0.07, abs(d)); }
  void main() {
    vec2 q = (vUv - 0.5) * 2.0;
    float r = length(q);
    float a = atan(q.y, q.x);
    // The Brahma Mudi knot: two strands weaving around each other, inside the flame ring.
    float k = a - uTurn;
    float wave = 0.17 * sin(k * 4.0);
    float bars = max(line(r - 0.44 - wave, 0.03), line(r - 0.44 + wave, 0.03));
    bars = max(bars, line(r - 0.78, 0.035));
    bars = max(bars, smoothstep(0.62, 0.8, cos(a * 24.0)) * smoothstep(0.8, 0.83, r));
    bars = max(bars, 1.0 - smoothstep(0.07, 0.1, r));
    float pool = 1.0 - smoothstep(0.5, 1.0, r);
    gl_FragColor = vec4(vec3(1.0, 0.42, 0.12) * pool * (1.0 - 0.94 * bars) * uLevel, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const PATTERN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

/**
 * Aayirathil Oruvan: the low sun throws each medallion's pattern on the paving ahead, marking the
 * way. One mesh serves all five terraces; it moves on only while it is dark.
 */
function MedallionPattern({ scrollProgressRef }: { scrollProgressRef: React.RefObject<number> }) {
  const ref = useRef<THREE.Mesh>(null);
  const { geometry, material } = useMemo(
    () => ({
      geometry: new THREE.PlaneGeometry(5.6, 5.6).rotateX(-Math.PI / 2),
      material: new THREE.ShaderMaterial({
        vertexShader: PATTERN_VERT,
        fragmentShader: PATTERN_FRAG,
        uniforms: { uLevel: { value: 0 }, uTurn: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    }),
    []
  );
  useDisposeOnUnmount(geometry, material);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0 || !ref.current) return;
    const p = scrollProgressRef.current ?? 0;
    const { tala, level } = patternBeat(p);
    material.uniforms.uLevel.value = 0.3 * level;
    material.uniforms.uTurn.value = (tala * Math.PI) / 4 + p * Math.PI * 0.9;
    // Slides in from the sun's side as it gains strength.
    ref.current.position.set(1.8 * (1 - level), talaY(tala) + 0.1, talaZ(tala) + 2.6);
  });
  return <mesh ref={ref} geometry={geometry} material={material} renderOrder={4} frustumCulled={false} />;
}

function Medallions({ scrollProgressRef, shadows }: { scrollProgressRef: React.RefObject<number>; shadows: boolean }) {
  const frameRef = useRef<THREE.InstancedMesh>(null);
  const knotRef = useRef<THREE.InstancedMesh>(null);
  const { frame, knot } = useHeroAsset(MEDALLION_URL, ["frame", "knot"]);
  // One skin, two materials: only the frame carries baked vertex occlusion.
  const materials = useMemo(() => {
    const make = (mesh: typeof frame) => {
      const m = mesh.material.clone();
      m.normalScale.set(1.4, 1.4);
      return withEdgeLight(m, { rimColor: "#a596ff", rimStrength: 0.5, rimPower: 3, rimFrom: [-0.4, 0.5, -0.8] });
    };
    return { frame: make(frame), knot: make(knot) };
  }, [frame, knot]);
  useDisposeOnUnmount(materials);
  useStudioReflections(materials.frame, 1.9);
  useStudioReflections(materials.knot, 2.3);

  const rings = useMemo(() => ringTransforms(), []);
  useInstances(frameRef, rings);

  const scratch = useMemo(() => ({ obj: new THREE.Object3D(), tilt: new Float32Array(TALA_COUNT * 2) }), []);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const mesh = knotRef.current;
    if (dt <= 0 || !mesh) return;
    const p = scrollProgressRef.current ?? 0;
    // Knots settle coplanar with their frames as the ascent completes (mandala alignment).
    const align = 1 - THREE.MathUtils.smoothstep(p, 0.7, 0.92);
    const { obj, tilt } = scratch;
    for (let i = 0; i < TALA_COUNT; i++) {
      const t = rings[i];
      tilt[i * 2] = THREE.MathUtils.damp(tilt[i * 2], 0.32 * align * (i % 2 ? -1 : 1), 4, dt);
      tilt[i * 2 + 1] = THREE.MathUtils.damp(tilt[i * 2 + 1], -0.26 * align, 4, dt);
      obj.position.set(...t.position);
      obj.rotation.set(tilt[i * 2], tilt[i * 2 + 1], (i * Math.PI) / 4 + p * Math.PI * 0.9);
      obj.scale.setScalar(t.scale as number);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={frameRef} args={[frame.geometry, materials.frame, TALA_COUNT]} castShadow={shadows} matrixAutoUpdate={false} />
      <instancedMesh ref={knotRef} args={[knot.geometry, materials.knot, TALA_COUNT]} frustumCulled={false} matrixAutoUpdate={false} />
    </>
  );
}

// ---------------------------------------------------------------------------------------

const HOLD_DISTANCE = 14;

/** Processional camera: holds before each gateway, climbs the stairs through it, then cranes up. */
function AscentCamera({ scrollProgressRef, isMobile, fov }: { scrollProgressRef: React.RefObject<number>; isMobile: boolean; fov: number }) {
  const damper = useRef(createCinemaCameraDamper({ lambdaPos: 5.4, lambdaLook: 8.5, breathingAmplitude: 0.004, breathingRoll: 0.0012 }));
  const kinetics = useRef(createHeroKineticsTracker(7.5, 5.0, 4.0));
  const target = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3() }), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;
    const k = kinetics.current.update(scrollProgressRef.current ?? 0, state.pointer, dt);
    const p = k.smoothProgress;
    const { pos, exit } = cameraBeat(p);
    const hold = isMobile ? HOLD_DISTANCE + 6 : HOLD_DISTANCE;
    const eye = isMobile ? 2.3 : 2.6;
    const zWalk = talaZ(pos) + hold;
    const z = zWalk - exit * 8;
    const ground = terraceHeight(z);
    const px = isMobile ? 0 : k.smoothPointerX * 0.35;
    const py = -k.smoothPointerY * 0.18;
    const travel = Math.sin(Math.PI * (pos - Math.floor(pos)));
    // While passing under a medallion, ease toward the far jamb so it clears the frame.
    const x = (isMobile ? 0 : -2.6 - travel * 0.7) * (1 - exit) + px;
    const y = ground + eye - travel * 0.35 * (1 - exit) + exit * 19 + py;
    target.pos.set(x, y, z);
    const lookZ = z - 14 - exit * 50;
    // Pitch down while climbing so the medallion overhead leaves the frame cleanly; on
    // mobile aim lower so the medallion sits in the upper half, clear of the copy.
    const lookUp = (isMobile ? 2.4 : 4.4) - travel * 3.6;
    target.look.set(x * (1 - exit * 0.8), terraceHeight(lookZ) + lookUp + exit * 26, lookZ);
    const out = damper.current.update(target.pos, target.look, p, dt, { additionalRoll: k.velocityBank * 0.25 });
    state.camera.position.copy(out.position);
    state.camera.lookAt(out.lookAt);
    state.camera.rotation.z += out.roll;
  });

  return <PerspectiveCamera makeDefault position={[-2.6, 2.6, HOLD_DISTANCE]} fov={fov} near={0.1} far={420} />;
}

// ---------------------------------------------------------------------------------------

/** Incense haze hanging in each doorway and pooling on each terrace. */
function IncenseAir({ full }: { full: boolean }) {
  return (
    <>
      {Array.from({ length: TALA_COUNT }, (_, i) => (
        <React.Fragment key={i}>
          <HazeLayer position={[0, talaY(i) + 3.6, talaZ(i) - 5]} size={[16, 7.5]} color="#f0c090" intensity={0.13} />
          {full && <HazeLayer position={[0.8, talaY(i) + 1.3, talaZ(i) + 5]} size={[16, 3.4]} color="#e0b090" intensity={0.08} />}
        </React.Fragment>
      ))}
    </>
  );
}

export function GopuramArtScene({ scrollProgressRef, isMobile, mode, qualityLevel }: SceneProps) {
  const tierA = mode === "A";
  const shadowSize = tierA ? (qualityLevel === 0 && !isMobile ? 2048 : 1024) : 0;
  return (
    <>
      <SceneHold />
      <AscentCamera scrollProgressRef={scrollProgressRef} isMobile={isMobile} fov={isMobile ? 62 : 48} />
      <color attach="background" args={[SKY.zenith]} />
      <fogExp2 attach="fog" args={[FOG, 0.008]} />
      <DuskSky />
      <StudioRig strips={DUSK_STRIPS} ambient="#1a1220" drift={0.35} intensity={0.5} />
      {/* One boundary: the set, its shadows and the warm-up all wait for the models, so nothing
          appears half-built. */}
      <Suspense fallback={null}>
        <TempleLight shadowSize={shadowSize} />
        <Architecture shadows={shadowSize > 0} lean={!tierA || isMobile} />
        <Medallions scrollProgressRef={scrollProgressRef} shadows={shadowSize > 0} />
        <MedallionPattern scrollProgressRef={scrollProgressRef} />
        <IncenseAir full={tierA} />
        <GopuramWarmup />
      </Suspense>
      {qualityLevel < 2 && !(isMobile && !tierA) && (
        <DustMotes
          position={[0, 6, -40]}
          size={[12, 10, 110]}
          count={tierA && qualityLevel === 0 && !isMobile ? 700 : 300}
          color="#ffd6a8"
          intensity={0.38}
          pointSize={22}
          drift={[-0.02, 0.05, 0]}
          seed={31}
        />
      )}
    </>
  );
}

export default GopuramArtScene;
