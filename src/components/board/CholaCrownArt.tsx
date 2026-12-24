"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { mergeParts, type Vec3 } from "@/gl/art/geometry";
import { useStudioReflections } from "@/gl/art/StudioRig";
import { withEdgeLight } from "@/gl/art/surface";
import { useHeroAsset } from "@/gl/art/heroAsset";
import { useDisposeOnUnmount } from "@/gl/dispose";
import { ContactShadows, type ContactSpot } from "@/gl/art/ContactShadow";

/**
 * Chola karanda makuta (PRD §2.2) on its lotus pedestal and granite dais, modelled in
 * scripts/blender/board_crown.py.
 *
 * Draws: crown, pedestal with dais, gems, pearls and glints, one each. The crown hovers just
 * clear of its lotus seat and leans toward the pointer on a spring; it never spins on its own,
 * so the kirtimukha crest always faces the visitor.
 */

/** Stones that catch the light, in crown space: crest, diadem front pair, tier stones. */
const GLINTS: { position: Vec3; scale: number }[] = [
  { position: [0, 0.21, 0.65], scale: 1.5 },
  { position: [-0.145, 0.008, 0.555], scale: 1 },
  { position: [0.395, 0.008, 0.4], scale: 0.9 },
  { position: [-0.35, 0.2, 0.36], scale: 0.8 },
  { position: [0.21, 0.4, 0.37], scale: 0.7 },
  { position: [0.018, 1.24, 0.06], scale: 1.1 },
];

const DUMMY = new THREE.Object3D();
const MAX_YAW = 0.42;
const MAX_PITCH = 0.09;
/** Spring: a slow, slightly under-damped lean (about 0.7 Hz, one soft overshoot). */
const STIFFNESS = 20;
const DAMPING = 5.6;

export function CholaCrownArt({ position = [0, 0.65, 23.5] as Vec3, scale = 0.88 }: { position?: Vec3; scale?: number }) {
  const kit = useHeroAsset("/models/board/crown.glb", ["crown", "pedestal", "gems", "pearls"]);
  const groupRef = useRef<THREE.Group>(null);
  const crownRef = useRef<THREE.Group>(null);
  const glintRef = useRef<THREE.InstancedMesh>(null);
  const lean = useRef({ yaw: 0, pitch: 0, yawVel: 0, pitchVel: 0 });

  // Soft dark ring where the dais meets the floor.
  const contact = useMemo<ContactSpot[]>(
    () => [{ position: [position[0], 0.012, position[2]], size: [2.3 * scale, 2.3 * scale], opacity: 0.85 }],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const assets = useMemo(() => {
    const metal = withEdgeLight(kit.crown.material.clone(), { rimColor: "#ffc78a", rimStrength: 0.7, rimPower: 3.2, rimFrom: [0, 0.5, -1] });
    const gem = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.05,
      metalness: 0,
      ior: 1.76,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      flatShading: true,
    });
    // Light that has bounced inside the stone: brighter through the middle than at the edge.
    gem.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * (0.25 + 0.9 * pow(clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0));"
      );
    };
    gem.customProgramCacheKey = () => "board-gem-v2";
    const pearl = new THREE.MeshPhysicalMaterial({ color: "#e9dcc6", roughness: 0.24, metalness: 0, iridescence: 0.45, iridescenceIOR: 1.5 });
    const glint = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#fff1cc").multiplyScalar(2.4),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const glintGeo = mergeParts([
      { geometry: new THREE.PlaneGeometry(0.11, 0.007) },
      { geometry: new THREE.PlaneGeometry(0.007, 0.11) },
    ]);
    return { metal, gem, pearl, glint, glintGeo };
  }, [kit]);
  useDisposeOnUnmount(assets);
  useStudioReflections(assets.metal, 1.9);

  useFrame(({ clock, camera, pointer }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;
    const t = clock.elapsedTime;

    const s = lean.current;
    s.yawVel += ((pointer.x * MAX_YAW - s.yaw) * STIFFNESS - s.yawVel * DAMPING) * dt;
    s.pitchVel += ((-pointer.y * MAX_PITCH - s.pitch) * STIFFNESS - s.pitchVel * DAMPING) * dt;
    s.yaw += s.yawVel * dt;
    s.pitch += s.pitchVel * dt;
    const crown = crownRef.current;
    if (crown) {
      // Two slow sines out of step, so the hover never visibly loops.
      crown.position.y = 0.04 + Math.sin(t * 0.9) * 0.018 + Math.sin(t * 1.63 + 1.1) * 0.008;
      crown.rotation.set(s.pitch, s.yaw + Math.sin(t * 0.21) * 0.07, Math.sin(t * 0.7) * 0.008);
    }
    // Sparkles: brief and sharp, stronger while the crown is turning.
    const gl = glintRef.current;
    if (gl) {
      const stir = Math.min(1, Math.abs(s.yawVel) * 2.5);
      GLINTS.forEach((g, i) => {
        const flash = Math.pow(Math.max(0, Math.sin(t * 1.1 + s.yaw * 9 + i * 2.1)), 14);
        DUMMY.position.set(...g.position);
        DUMMY.rotation.set(0, 0, t * 0.25 + i);
        DUMMY.scale.setScalar(flash * g.scale * (0.55 + 0.6 * stir) + 1e-4);
        DUMMY.updateMatrix();
        gl.setMatrixAt(i, DUMMY.matrix);
      });
      gl.instanceMatrix.needsUpdate = true;
    }
    // Sink as the crane passes overhead so the camera never clips it.
    const group = groupRef.current;
    if (group) {
      const zDiff = camera.position.z - position[2];
      group.position.y = zDiff < 4 && zDiff > -4 ? position[1] - Math.max(0, (2.5 - zDiff) * 0.28) : position[1];
    }
  });

  return (
    <>
      <group ref={groupRef} position={position} scale={scale}>
        <mesh geometry={kit.pedestal.geometry} material={assets.metal} castShadow receiveShadow />
        <group ref={crownRef}>
          <mesh geometry={kit.crown.geometry} material={assets.metal} castShadow receiveShadow />
          <mesh geometry={kit.gems.geometry} material={assets.gem} />
          <mesh geometry={kit.pearls.geometry} material={assets.pearl} />
          <instancedMesh ref={glintRef} args={[assets.glintGeo, assets.glint, GLINTS.length]} frustumCulled={false} />
        </group>
      </group>
      <ContactShadows spots={contact} softness={0.7} />
    </>
  );
}
