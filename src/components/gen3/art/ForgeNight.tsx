"use client";

// Set dressing for the Events hero's night: bulb strings, headlights, embers, snow, the lion
// banner, the stacked goods and the back doors. Each piece is one draw (the doors are three).
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { seeded, type Vec3 } from "@/gl/art/geometry";
import { LightShaft } from "@/gl/art/Atmosphere";
import { useDisposeOnUnmount } from "@/gl/dispose";
import { getScrollProgress } from "../useScrollCinematic";
import { buildGoods } from "./forgeGeometry";
import { createBannerTexture, createGoodsTexture } from "./forgeMaterials";
import { FORGE, doorsOpen, lampFlicker } from "./forgeMood";

// ---------------------------------------------------------------- bulbs

const GLOW_VERT = /* glsl */ `
  attribute vec2 aLamp; // size, seed
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vLevel;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float depth = max(-mv.z, 0.5);
    gl_PointSize = clamp(aLamp.x * 900.0 / depth, 3.0, 90.0) * uPixelRatio;
    float n = sin(uTime * 2.1 + aLamp.y) * 0.5 + sin(uTime * 5.3 + aLamp.y * 2.7) * 0.3 + sin(uTime * 8.9 + aLamp.y * 5.1) * 0.2;
    vLevel = (0.925 + 0.075 * n) * smoothstep(1.5, 4.0, depth);
    gl_Position = projectionMatrix * mv;
  }
`;
/** Filament core, gold bulb, and a red-orange outer bleed like overexposed film stock. */
const GLOW_FRAG = /* glsl */ `
  uniform vec3 uCore;
  uniform vec3 uHalo;
  varying float vLevel;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    vec3 c = uCore * exp(-d * d * 42.0) * 3.2 + uHalo * exp(-d * d * 5.0) * 0.6 * (1.0 - d);
    gl_FragColor = vec4(c * vLevel, 1.0);
  }
`;

function glowMaterial(core: string, halo: string) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uCore: { value: new THREE.Color(core) }, uHalo: { value: new THREE.Color(halo) } },
    vertexShader: GLOW_VERT,
    fragmentShader: GLOW_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

/** Drooping strings: end points and sag in metres. */
const STRINGS: { from: Vec3; to: Vec3; sag: number; bulbs: number }[] = [
  { from: [-10.8, 9.4, -3.4], to: [10.8, 9.0, -3.4], sag: 2.0, bulbs: 26 },
  { from: [-10.8, 8.2, 1.6], to: [4.4, 9.6, 1.6], sag: 1.5, bulbs: 18 },
  { from: [-3.6, 8.9, 4.8], to: [10.8, 7.6, 4.8], sag: 1.5, bulbs: 17 },
];
/** One old truck's headlights behind the crowd, stage right. */
const HEADLIGHTS: Vec3[] = [
  [-7.9, 1.15, -6.6],
  [-6.7, 1.15, -6.6],
];

export function LampStrings() {
  const { points, wires, material, wireMaterial } = useMemo(() => {
    const pos: number[] = [];
    const lamp: number[] = [];
    const wire: number[] = [];
    const rand = seeded(77);
    for (const { from, to, sag, bulbs } of STRINGS) {
      const at = (t: number): Vec3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2]];
      for (let i = 0; i < 40; i++) wire.push(...at(i / 40), ...at((i + 1) / 40));
      for (let i = 0; i < bulbs; i++) {
        const [x, y, z] = at((i + 0.5) / bulbs);
        pos.push(x, y - 0.1, z);
        lamp.push(0.55 + rand() * 0.14, rand() * 40);
      }
    }
    for (const h of HEADLIGHTS) {
      pos.push(...h);
      lamp.push(1.7, rand() * 40);
    }
    const points = new THREE.BufferGeometry();
    points.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    points.setAttribute("aLamp", new THREE.Float32BufferAttribute(lamp, 2));
    const wires = new THREE.BufferGeometry();
    wires.setAttribute("position", new THREE.Float32BufferAttribute(wire, 3));
    return { points, wires, material: glowMaterial(FORGE.gold, "#ff4a12"), wireMaterial: new THREE.LineBasicMaterial({ color: "#1a0d08" }) };
  }, []);
  useDisposeOnUnmount(points, wires, material, wireMaterial);
  useFrame(({ gl }, delta) => {
    const dt = Math.min(delta, 0.05);
    material.uniforms.uTime.value += dt;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });
  return (
    <>
      <lineSegments geometry={wires} material={wireMaterial} />
      <points geometry={points} material={material} frustumCulled={false} renderOrder={6} />
    </>
  );
}

export function HeadlightBeams() {
  return (
    <>
      {HEADLIGHTS.map((h, i) => (
        <LightShaft key={i} from={h} to={[h[0] + 8.6, 1.5, 7.5]} width={0.3} spread={7} color="#ffb26a" intensity={0.3} />
      ))}
    </>
  );
}

// ---------------------------------------------------------------- embers and snow

const FLURRY_VERT = /* glsl */ `
  attribute vec4 aSeed; // phase, speed, size, hue
  uniform float uTime;
  uniform float uAmount;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform vec3 uBox;
  uniform vec3 uFlow;
  uniform float uSway;
  varying float vAlpha;
  varying float vHue;
  void main() {
    vec3 p = position + uFlow * uTime * aSeed.y;
    p.x += sin(uTime * 1.1 * aSeed.y + aSeed.x * 6.283) * uSway;
    p.z += sin(uTime * 0.8 * aSeed.y + aSeed.x * 17.0) * uSway * 0.6;
    p = mod(p + uBox * 0.5, uBox) - uBox * 0.5;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float depth = -mv.z;
    gl_PointSize = clamp(uSize * aSeed.z / max(depth, 0.1), 1.0, 26.0) * uPixelRatio;
    vec3 edge = 1.0 - smoothstep(vec3(0.36), vec3(0.5), abs(p) / uBox);
    // Flakes and embers appear one after another as the amount rises.
    float here = smoothstep(aSeed.x, aSeed.x + 0.15, uAmount * 1.15);
    vAlpha = edge.x * edge.y * edge.z * here * smoothstep(0.4, 1.6, depth);
    vHue = aSeed.w;
    gl_Position = projectionMatrix * mv;
  }
`;
const FLURRY_FRAG = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uIntensity;
  varying float vAlpha;
  varying float vHue;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.1, d);
    gl_FragColor = vec4(mix(uColorA, uColorB, vHue) * a * a * vAlpha * uIntensity, 1.0);
  }
`;

interface FlurryProps {
  position: Vec3;
  box: Vec3;
  flow: Vec3;
  sway: number;
  count: number;
  size: number;
  colors: [string, string];
  intensity: number;
  seed: number;
  /** How much of it is in the air, 0–1, at this scroll position. */
  amount?: (p: number) => number;
}

export function Flurry({ position, box, flow, sway, count, size, colors, intensity, seed, amount }: FlurryProps) {
  const ref = useRef<THREE.Points>(null);
  const { geometry, material } = useMemo(() => {
    const rand = seeded(seed);
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      pos.set([(rand() - 0.5) * box[0], (rand() - 0.5) * box[1], (rand() - 0.5) * box[2]], i * 3);
      seeds.set([rand(), 0.6 + rand() * 0.8, 0.5 + rand() * rand() * 1.5, rand()], i * 4);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uAmount: { value: 1 }, uPixelRatio: { value: 1 }, uSize: { value: size }, uSway: { value: sway },
        uBox: { value: new THREE.Vector3(...box) }, uFlow: { value: new THREE.Vector3(...flow) },
        uColorA: { value: new THREE.Color(colors[0]) }, uColorB: { value: new THREE.Color(colors[1]) }, uIntensity: { value: intensity },
      },
      vertexShader: FLURRY_VERT,
      fragmentShader: FLURRY_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    return { geometry, material };
    // The layout is constant for a mount; only the count follows the quality level.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  useDisposeOnUnmount(geometry, material);
  useFrame(({ gl }, delta) => {
    const dt = Math.min(delta, 0.05);
    const u = material.uniforms;
    u.uTime.value += dt;
    u.uPixelRatio.value = gl.getPixelRatio();
    if (!amount) return;
    u.uAmount.value = amount(getScrollProgress());
    if (ref.current) ref.current.visible = u.uAmount.value > 0.001;
  });
  return <points ref={ref} geometry={geometry} material={material} position={position} frustumCulled={false} renderOrder={6} />;
}

// ---------------------------------------------------------------- lion banner, goods

/** The coin's lion, painted large on faded crimson cloth high on the back wall. */
export function LionBanner() {
  const stencil = useTexture("/events/lion-stencil.webp");
  const { map, geometry, material } = useMemo(() => {
    const map = createBannerTexture(stencil.image as HTMLImageElement);
    const geometry = new THREE.PlaneGeometry(5.4, 5.4);
    // Lit by the hall, plus a little of its own colour so it survives the haze in front of it.
    const material = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.95, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.5 });
    return { map, geometry, material };
  }, [stencil]);
  useDisposeOnUnmount(stencil, map, geometry, material);
  return <mesh geometry={geometry} material={material} position={[0, 8.0, -10.1]} />;
}

/** Crates and jute sacks stencilled COFFEE and COCOA. */
export function StackedGoods() {
  const { map, geometry, material } = useMemo(() => {
    const map = createGoodsTexture();
    return { map, geometry: buildGoods(), material: new THREE.MeshStandardMaterial({ map, roughness: 0.86, envMapIntensity: 0.5, emissive: "#ff9a50", emissiveMap: map, emissiveIntensity: 0.3 }) };
  }, []);
  useDisposeOnUnmount(map, geometry, material);
  return <mesh geometry={geometry} material={material} receiveShadow />;
}

// ---------------------------------------------------------------- back doors onto the snow

const DOOR_W = 3.1;
const DOOR_H = 5.2;

/** What is outside: pale blue dusk over a snow slope, brightest low down where it spills in. */
const OUTSIDE_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uOpen;
  void main() {
    float ridge = 0.34 + 0.10 * sin(vUv.x * 5.0 + 0.6) + 0.05 * sin(vUv.x * 13.0 + 2.0) + 0.02 * sin(vUv.x * 31.0);
    float slope = smoothstep(ridge + 0.012, ridge - 0.012, vUv.y);
    vec3 sky = mix(vec3(0.62, 0.80, 1.10), vec3(0.16, 0.27, 0.50), smoothstep(0.25, 1.0, vUv.y));
    vec3 snow = mix(vec3(0.95, 1.08, 1.25), vec3(0.42, 0.58, 0.86), smoothstep(0.0, ridge, vUv.y));
    gl_FragColor = vec4(mix(sky, snow, slope) * (0.7 + 1.6 * uOpen), 1.0);
  }
`;

export function SnowDoors({ wall }: { wall: THREE.Material }) {
  const left = useRef<THREE.Mesh>(null);
  const right = useRef<THREE.Mesh>(null);
  const outside = useRef<THREE.Mesh>(null);
  const { leaf, view, material } = useMemo(() => {
    const leaf = new THREE.BoxGeometry(DOOR_W, DOOR_H, 0.1);
    // Same sheet metal as the wall, drawn a little finer so the leaves read as doors.
    const uv = leaf.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.55, 0.3 + uv.getY(i) * 0.3);
    const view = new THREE.PlaneGeometry(DOOR_W * 2, DOOR_H);
    const material = new THREE.ShaderMaterial({
      uniforms: { uOpen: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: OUTSIDE_FRAG,
      toneMapped: false,
    });
    return { leaf, view, material };
  }, []);
  useDisposeOnUnmount(leaf, view, material);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;
    const open = doorsOpen(getScrollProgress());
    if (!left.current || !right.current || !outside.current) return;
    left.current.position.x = -DOOR_W / 2 - open * DOOR_W * 0.96;
    right.current.position.x = DOOR_W / 2 + open * DOOR_W * 0.96;
    outside.current.visible = open > 0;
    material.uniforms.uOpen.value = open;
  });
  return (
    <group position={[0, DOOR_H / 2, -10.3]}>
      <mesh ref={outside} geometry={view} material={material} position={[0, 0, -0.12]} visible={false} />
      <mesh ref={left} geometry={leaf} material={wall} position={[-DOOR_W / 2, 0, 0]} />
      <mesh ref={right} geometry={leaf} material={wall} position={[DOOR_W / 2, 0, 0]} />
    </group>
  );
}

/** Shared by the lights that flicker: seconds since mount. */
export function useFlicker(ref: React.RefObject<THREE.Light | null>, base: number, seed: number) {
  const t = useRef(0);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    t.current += dt;
    if (ref.current) ref.current.intensity = base * lampFlicker(t.current, seed);
  });
}
