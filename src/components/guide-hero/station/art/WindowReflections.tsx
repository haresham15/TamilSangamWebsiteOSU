"use client";

// Window light lying on the wet platform. Lives in the train group, so it travels with the coaches.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useDisposeOnUnmount } from "@/gl/dispose";
import { PLATFORM } from "./layout";
import { WINDOW_X, rolling } from "./passingWindows";

const LENGTH = 3.4;

export function WindowReflections({ getWindowX }: { getWindowX: () => number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { geometry, material } = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uLevel: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec2 vWorld;
        void main() {
          vUv = uv;
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorld = w.xz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying vec2 vWorld;
        uniform float uLevel;
        void main() {
          // uv.y = 1 at the coach. The pane spreads and softens as it leaves the train.
          float away = 1.0 - vUv.y;
          float half_ = mix(0.24, 0.46, away);
          float soft = mix(0.05, 0.2, away);
          float x = abs(vUv.x - 0.5);
          float pane = 1.0 - smoothstep(half_ - soft, half_, x);
          // Ripples in the film of water break the reflection into streaks.
          float ripple = 0.72 + 0.28 * sin(vWorld.y * 21.0 + sin(vWorld.x * 7.0) * 1.6);
          float a = pane * ripple * exp(-away * 2.6) * smoothstep(1.0, 0.94, vUv.y) * uLevel;
          gl_FragColor = vec4(vec3(0.62, 0.30, 0.10) * a, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    return { geometry, material };
  }, []);
  useDisposeOnUnmount(geometry, material);

  React.useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    WINDOW_X.forEach((x, i) => mesh.setMatrixAt(i, m.makeScale(2.2, 1, LENGTH).setPosition(x, 0.014, PLATFORM.edgeZ + LENGTH / 2)));
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0 || !ref.current) return;
    const level = rolling(getWindowX());
    material.uniforms.uLevel.value = level;
    // Count, not visibility: the shader still compiles at load, so the first window never hitches.
    ref.current.count = level > 0 ? WINDOW_X.length : 0;
  });

  return <instancedMesh ref={ref} args={[geometry, material, WINDOW_X.length]} frustumCulled={false} renderOrder={3} name="WindowReflections" />;
}
