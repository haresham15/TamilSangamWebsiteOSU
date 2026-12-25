"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useDisposeOnUnmount } from "@/gl/dispose";
import type { Vec3 } from "@/gl/art/geometry";

/**
 * The couple of the window shot, sculpted and lit in Blender (scripts/blender/guide_figures.py).
 * The card stores light: R on the front of the figure, G from behind and above, B a soft fill.
 * They stay silhouettes; the fill only lets folds and hair surface out of the dark.
 */
const FIGURES = {
  // On the platform: the window warms his face and coat front, the blue hour edges his back.
  man: { map: "/guide/figure-man.webp", size: [0.9, 1.75], front: [0.42, 0.21, 0.075], back: [0.045, 0.11, 0.22], neck: 0.80, order: 20 },
  // In the compartment: lit from behind by its own lamp; her face catches the platform's blue.
  woman: { map: "/guide/figure-woman.webp", size: [1.1, 1.1], front: [0.05, 0.07, 0.10], back: [0.75, 0.36, 0.11], neck: 0.58, order: 2 },
} as const;

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform vec3 uFront;
  uniform vec3 uBack;
  uniform float uNeck;
  uniform float uTilt;
  uniform float uBreath;
  uniform float uAspect;
  uniform float uPass;
  #include <fog_pars_fragment>
  void main() {
    // Head turns about the neck and the chest rises: bends the card, so nothing cross-fades.
    vec2 uv = vUv;
    float head = smoothstep(uNeck - 0.05, uNeck + 0.06, uv.y);
    vec2 p = (uv - vec2(0.5, uNeck)) * vec2(uAspect, 1.0);
    float a = uTilt * head;
    p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
    uv = p / vec2(uAspect, 1.0) + vec2(0.5, uNeck);
    uv.x += (uv.x - 0.5) * uBreath * smoothstep(0.15, uNeck - 0.12, uv.y) * (1.0 - head);
    vec4 t = texture2D(uMap, uv);
    if (t.a < 0.01) discard;
    vec3 light = t.rgb / max(t.a, 0.05);
    vec3 col = vec3(0.0035, 0.0045, 0.0070) + vec3(0.009, 0.012, 0.019) * light.b;
    // Only the most grazing surfaces take light, so it stays a thin edge on a dark figure.
    float front = smoothstep(0.45, 1.0, light.r);
    float back = smoothstep(0.30, 0.95, light.g);
    col += uFront * front * front + uBack * back * back;
    // A lit window going by: the front edge flares and the folds surface for a moment.
    col += uPass * (uFront * front * 1.9 + vec3(0.05, 0.025, 0.009) * light.b);
    gl_FragColor = vec4(col, smoothstep(0.02, 0.98, t.a));
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function StationFigure({ kind, position, scale, passing }: { kind: keyof typeof FIGURES; position: Vec3; scale: number; /** 0..1 light of a passing train window, read each frame. */ passing?: () => number }) {
  const figure = FIGURES[kind];
  const ref = useRef<THREE.Mesh>(null);
  const time = useRef(0);
  const map = useTexture(figure.map, (t) => {
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = 4;
  });
  const [still, setStill] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: true,
        uniforms: {
          ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
          uMap: { value: map },
          uFront: { value: new THREE.Color(...figure.front) },
          uBack: { value: new THREE.Color(...figure.back) },
          uNeck: { value: figure.neck },
          uTilt: { value: 0 },
          uBreath: { value: 0 },
          uPass: { value: 0 },
          uAspect: { value: figure.size[0] / figure.size[1] },
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
      }),
    [map, figure]
  );
  useDisposeOnUnmount(material);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt > 0 && passing) material.uniforms.uPass.value = passing();
    if (dt <= 0 || still || !ref.current) return;
    const t = (time.current += dt);
    material.uniforms.uBreath.value = Math.sin(t * 1.5) * 0.012;
    // Slow, uneven glances: two sines that rarely peak together.
    material.uniforms.uTilt.value = (Math.sin(t * 0.43) + 0.6 * Math.sin(t * 0.27 + 1.3)) * 0.022;
    if (kind === "man") ref.current.rotation.z = Math.sin(t * 0.8) * 0.005;
  });

  return (
    <mesh ref={ref} name={`Figure-${kind}`} position={position} scale={scale} material={material} renderOrder={figure.order}>
      <planeGeometry args={[figure.size[0], figure.size[1]]} />
    </mesh>
  );
}
