"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { SceneView } from "@/components/canvas/SceneView";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** One surface: spotlight, stage floor and a parai whose skin moves on each beat. */
const fragmentShader = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uAspect;
  uniform vec3 uDusk;
  uniform vec3 uFloor;
  uniform vec3 uGold;
  uniform vec3 uSkin;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  // Seconds since the most recent hit in a 2.4 s bar: strong, light, light.
  float sinceBeat(float t) {
    float bar = mod(t, 2.4);
    if (bar < 0.9) return bar;
    if (bar < 1.5) return bar - 0.9;
    return bar - 1.5;
  }

  void main() {
    // Height is 1 unit; x is scaled so circles stay round at any window shape.
    float wide = step(1.0, uAspect);
    vec2 p = vec2(vUv.x * uAspect, vUv.y);
    vec2 c = vec2(uAspect * mix(0.5, 0.74, wide), mix(0.74, 0.5, wide));
    float radius = mix(min(0.15, uAspect * 0.32), 0.23, wide);

    float beat = sinceBeat(uTime);
    float strength = mod(uTime, 2.4) < 0.9 ? 1.0 : 0.55;
    float hit = strength * exp(-beat * 4.5);

    float floorLine = c.y - radius * 1.35;
    float onFloor = smoothstep(floorLine + 0.01, floorLine - 0.01, p.y);
    vec3 color = mix(uDusk, uFloor, onFloor * smoothstep(floorLine - 0.45, floorLine, p.y) * 0.5);

    // Spotlight from above, and its pool on the floor.
    float drop = clamp((1.12 - p.y) / (1.12 - floorLine), 0.0, 1.2);
    float halfWidth = mix(0.03, radius * 1.7, drop);
    float cone = smoothstep(halfWidth, halfWidth * 0.35, abs(p.x - c.x)) * (1.0 - onFloor);
    float pool = smoothstep(1.0, 0.0, length((p - vec2(c.x, floorLine - 0.04)) / vec2(radius * 2.1, 0.09))) * onFloor;
    color += uGold * (cone * 0.13 + pool * 0.3) * (0.9 + 0.1 * hit);

    // Drum.
    vec2 d = p - c;
    float r = length(d) / radius;
    float px = fwidth(r) + 1e-4;
    float angle = atan(d.y, d.x);
    float disc = 1.0 - smoothstep(1.0 - px, 1.0 + px, r);
    float skinMask = 1.0 - smoothstep(0.88 - px, 0.88 + px, r);
    float ripple = sin(r * 34.0 - beat * 26.0) * hit * smoothstep(0.88, 0.2, r);
    vec3 skin = uSkin * (0.62 + 0.24 * (1.0 - r) + 0.08 * d.y / radius + 0.07 * ripple);
    skin *= 1.0 - 0.18 * smoothstep(0.3, 0.0, r);
    // Rim sheen: two soft highlights that drift around the metal and lift on each hit.
    float sheen = pow(0.5 + 0.5 * cos(angle * 2.0 - 1.9 - uTime * 0.22), 5.0);
    vec3 rim = uGold * (0.3 + 0.85 * sheen + 0.25 * hit);
    color = mix(color, mix(rim, skin, skinMask), disc);
    color += uGold * 0.14 * hit * exp(-max(r - 1.0, 0.0) * 5.0) * (1.0 - disc);

    color *= 0.985 + 0.03 * hash(gl_FragCoord.xy + floor(uTime * 12.0));
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

function Stage() {
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uTime: { value: 0 },
          uAspect: { value: 1 },
          uDusk: { value: new THREE.Color("#1C122B") },
          uFloor: { value: new THREE.Color("#9A6B3E") },
          uGold: { value: new THREE.Color("#C79347") },
          uSkin: { value: new THREE.Color("#F0E6D6") },
        },
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    material.uniforms.uTime.value += dt;
    material.uniforms.uAspect.value = width / Math.max(1, height);
  });

  return (
    <mesh frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

/** Decorative dance hero on the shared canvas. The section behind it carries the static fallback. */
export default function DanceStageScene({ onSceneError }: { onSceneError: () => void }) {
  return (
    <SceneView className="absolute inset-0" onSceneError={onSceneError}>
      <Stage />
    </SceneView>
  );
}
