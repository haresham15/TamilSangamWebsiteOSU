"use client";

// The "god light": a sodium lamp array in a steel ring behind the performer, the real spot
// that throws the performer's rim and shadow toward the camera, and the lens flare that
// swells into the blowout at the end of the scroll (PRD §3, p 0.82 → 1).
import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useDisposeOnUnmount } from "@/gl/dispose";
import { BACKLIGHT, BACKLIGHT_RADIUS } from "./forgeGeometry";
import { getScrollProgress } from "../useScrollCinematic";
import { doorsOpen, lampFlicker } from "./forgeMood";

const DISC_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uBoost;
  uniform float uIce;
  // Hex-packed lamp cells (a blinder array), each with its own hot core and flicker.
  vec2 hexCell(vec2 p, out vec2 id) {
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(p, r) - h;
    vec2 b = mod(p - h, r) - h;
    vec2 g = dot(a, a) < dot(b, b) ? a : b;
    id = p - g;
    return g;
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main() {
    vec2 c = (vUv - 0.5) * 2.0;
    float r = length(c);
    vec2 id;
    vec2 g = hexCell(c * 2.6, id);
    float d = length(g);
    float flick = 0.9 + 0.1 * sin(uTime * (7.0 + hash(id) * 5.0) + hash(id) * 30.0);
    float cell = exp(-d * d * 22.0) * flick;
    float reflector = smoothstep(0.5, 0.2, d) * 0.22;
    float body = cell + reflector;
    // Whole array falls off toward the rim of the housing.
    float edge = smoothstep(1.0, 0.82, r);
    vec3 hot = mix(vec3(5.6, 3.7, 1.7), vec3(3.6, 4.3, 5.2), uIce);
    vec3 amber = mix(vec3(2.9, 0.98, 0.16), vec3(0.8, 1.2, 1.9), uIce);
    vec3 col = mix(amber, hot, clamp(cell * 1.1, 0.0, 1.0)) * body * edge;
    col += vec3(0.5, 0.18, 0.04) * edge * 0.35; // warm haze glowing inside the ring
    col *= uBoost;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const FLARE_VERT = /* glsl */ `
  varying vec2 vUv;
  uniform vec2 uScale;
  void main() {
    vUv = uv;
    // Camera-facing quad centred on the object origin.
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += position.xy * uScale;
    gl_Position = projectionMatrix * mv;
  }
`;

const FLARE_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uIntensity;
  uniform float uIce;
  void main() {
    vec2 c = (vUv - 0.5) * 2.0;
    float r = length(c);
    float glow = exp(-r * r * 9.0) * 0.9 + exp(-r * 3.2) * 0.22;
    float a = glow * smoothstep(1.0, 0.7, r) * uIntensity;
    // Bright light burns toward cream, as film does; plain amber would clip to yellow.
    vec3 burn = mix(mix(vec3(1.0, 0.52, 0.2), vec3(1.0, 0.84, 0.62), clamp(a, 0.0, 1.0)), vec3(0.42, 0.68, 1.0), uIce);
    // Halation: the light bleeds red-orange well outside the lamp itself.
    float halo = exp(-r * 4.2) * smoothstep(1.0, 0.55, r) * min(uIntensity, 0.45) * (1.0 - 0.8 * uIce);
    gl_FragColor = vec4(burn * a + vec3(0.95, 0.13, 0.03) * halo * 0.9, 1.0);
  }
`;

/** Razor-thin horizontal streak across the frame, as an anamorphic lens draws a hot lamp. */
const STREAK_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uIntensity;
  uniform float uIce;
  void main() {
    vec2 c = abs(vUv - 0.5) * 2.0;
    float a = (exp(-c.y * c.y * 26.0) * 0.35 + exp(-c.y * 16.0)) * exp(-c.x * 2.6) * smoothstep(1.0, 0.6, c.x) * uIntensity;
    gl_FragColor = vec4(mix(vec3(1.0, 0.36, 0.1), vec3(0.5, 0.75, 1.0), uIce) * a, 1.0);
  }
`;

const smooth = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const WARM_LAMP = new THREE.Color("#ff9238");
const ICE_LAMP = new THREE.Color("#cfe4ff");

export function Backlight({ shadowMapSize }: { shadowMapSize: number }) {
  const spot = useRef<THREE.SpotLight>(null);
  const time = useRef(0);

  const { disc, discMaterial, flare, flareMaterial, streakMaterial, target } = useMemo(() => {
    const disc = new THREE.CircleGeometry(BACKLIGHT_RADIUS, 64);
    const discMaterial = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uBoost: { value: 1 }, uIce: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: DISC_FRAG,
      toneMapped: false,
    });
    const flare = new THREE.PlaneGeometry(1, 1);
    const flareMaterial = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: new THREE.Vector2(7, 7) }, uIntensity: { value: 0.3 }, uIce: { value: 0 } },
      vertexShader: FLARE_VERT,
      fragmentShader: FLARE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const streakMaterial = flareMaterial.clone();
    streakMaterial.fragmentShader = STREAK_FRAG;
    streakMaterial.uniforms.uScale.value.set(24, 0.5);
    const target = new THREE.Object3D();
    target.position.set(0, 2.6, 8);
    return { disc, discMaterial, flare, flareMaterial, streakMaterial, target };
  }, []);
  useDisposeOnUnmount(disc, discMaterial, flare, flareMaterial, streakMaterial);

  useEffect(() => {
    const light = spot.current;
    if (!light) return;
    light.target = target;
    target.updateMatrixWorld();
    const cam = light.shadow.camera;
    cam.near = 0.5;
    cam.far = 26;
    cam.updateProjectionMatrix();
  }, [target]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    time.current += dt;
    const p = getScrollProgress();
    // Blowout: the array and the flare swell together over the last stretch of the scroll.
    const blow = smooth(p, 0.8, 1.0);
    discMaterial.uniforms.uTime.value = time.current;
    const ice = doorsOpen(p);
    const lamp = lampFlicker(time.current);
    discMaterial.uniforms.uBoost.value = lamp * (1 + blow * blow * 1.6);
    flareMaterial.uniforms.uScale.value.setScalar(11 + blow * blow * blow * 30);
    flareMaterial.uniforms.uIntensity.value = lamp * (0.4 + blow * blow * blow * 0.75);
    streakMaterial.uniforms.uIntensity.value = lamp * (0.3 + blow * 0.25);
    for (const m of [discMaterial, flareMaterial, streakMaterial]) m.uniforms.uIce.value = ice;
    if (spot.current) {
      spot.current.intensity = 230 * lamp * (1 + blow * 1.6);
      spot.current.color.copy(WARM_LAMP).lerp(ICE_LAMP, ice);
    }
  });

  const [bx, by, bz] = BACKLIGHT;
  return (
    <group>
      <mesh geometry={disc} material={discMaterial} position={[bx, by, bz + 0.03]} />
      <mesh geometry={flare} material={flareMaterial} position={[bx, by, bz + 0.25]} renderOrder={8} frustumCulled={false} />
      <mesh geometry={flare} material={streakMaterial} position={[bx, by, bz + 0.3]} renderOrder={8} frustumCulled={false} />
      <primitive object={target} />
      <spotLight
        ref={spot}
        position={[bx, by, bz + 0.5]}
        color="#ff9238"
        intensity={230}
        angle={0.56}
        penumbra={0.55}
        decay={2}
        castShadow={shadowMapSize > 0}
        shadow-mapSize={[shadowMapSize || 1, shadowMapSize || 1]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        userData={{ gradeRole: "key" }}
      />
    </group>
  );
}
