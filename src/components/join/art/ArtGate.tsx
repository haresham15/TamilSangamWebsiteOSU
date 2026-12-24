"use client";

// Art-pass gate: limestone piers and forged-iron leaves from one Blender model, on the same
// hinge timing as the legacy CampusGate, the fixed overthrow, threshold stone and the
// pier's bronze plate.
import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { chamferedBox } from "@/gl/art/geometry";
import { applyInstanceTransforms } from "@/gl/art/geometry";
import { createSurfaceMaterial, withSurfaceDetail } from "@/gl/art/surface";
import { useDisposeOnUnmount } from "@/gl/dispose";
import { useHeroAsset } from "@/gl/art/heroAsset";
import { useStudioReflections } from "@/gl/art/StudioRig";
import { LEAF_BASE_Y, LEAF_WIDTH } from "./ironwork";
import { PIER_X } from "./masonry";

/** Painted iron for the perimeter railings: semi-gloss paint, rust blooming low and in patches. */
export function createIronMaterial(space: "world" | "local") {
  return withSurfaceDetail(new THREE.MeshStandardMaterial({ color: "#1a1817", roughness: 0.4, metalness: 0.38 }), {
    scale: 9,
    albedoVariation: 0.3,
    tint: "#7a3f1e",
    tintAmount: 0.32,
    roughnessVariation: 0.22,
    bump: 0.0012,
    grimeColor: "#5a321a",
    grimeAmount: 0.6,
    grimeFrom: 0,
    grimeTo: 0.65,
    space,
  });
}

// Same mechanical timing as CampusGate (right leaf leads, settle bounce at the end).
const MAX_ANGLE = Math.PI * 0.44;
const easeDoor = (t: number) => {
  const s = t * t * (3 - 2 * t);
  const bounce = t > 0.85 ? Math.sin(((t - 0.85) / 0.15) * Math.PI) * 0.026 : 0;
  return s + bounce;
};

export function ArtGate({ gateProgressRef }: { gateProgressRef: React.RefObject<number> }) {
  const leftHinge = useRef<THREE.Group>(null);
  const rightHinge = useRef<THREE.Group>(null);
  const piersRef = useRef<THREE.InstancedMesh>(null);

  const parts = useHeroAsset("/models/join/gate.glb", ["leaf", "lock", "overthrow", "plate", "pier"]);
  const geometries = useMemo(() => ({ threshold: chamferedBox(6.72, 0.08, 0.6, 0.02) }), []);
  const materials = useMemo(() => {
    const iron = parts.leaf.material.clone();
    iron.normalScale.set(1.3, 1.3);
    // World-space weathering over the baked tooling, so the two piers do not match.
    const limestone = withSurfaceDetail(parts.pier.material.clone(), {
      scale: 2.2, albedoVariation: 0.2, tint: "#f0dcae", tintAmount: 0.35, roughnessVariation: 0.1, bump: 0,
      // Rising damp: a green-grey stain fading up the plinth.
      grimeColor: "#3f4630", grimeAmount: 0.4, grimeFrom: 0, grimeTo: 1.3,
      wrapColor: "#ffb27a", wrapStrength: 0.35,
    });
    limestone.normalScale.set(1.2, 1.2);
    limestone.color.setScalar(1.55); // the front faces stand in the gate's own shade
    limestone.aoMapIntensity = 0.6;
    return {
      iron,
      limestone,
      granite: createSurfaceMaterial("stone", { color: "#7d776d", roughness: 0.7 }, { scale: 6, albedoVariation: 0.22, tintAmount: 0.1, grimeAmount: 0.3, grimeTo: 0.1 }),
    };
  }, [parts]);
  useDisposeOnUnmount(geometries, materials);
  // Paint and gilding live on what they mirror: well above the scene's own ambient level.
  useStudioReflections(materials.iron, 2.6);

  useEffect(() => {
    const mesh = piersRef.current;
    if (!mesh) return;
    applyInstanceTransforms(mesh, [
      { position: [-PIER_X, 0, 0] },
      { position: [PIER_X, 0, 0], rotation: [0, Math.PI, 0] },
    ]);
  }, [parts.pier]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = gateProgressRef.current ?? 0;
    const pRight = Math.max(0, Math.min(1, (p - 0.22) / 0.6));
    const pLeft = Math.max(0, Math.min(1, (p - 0.26) / 0.59));
    if (leftHinge.current) {
      leftHinge.current.rotation.y = THREE.MathUtils.damp(leftHinge.current.rotation.y, -easeDoor(pLeft) * MAX_ANGLE, 8, dt);
    }
    if (rightHinge.current) {
      rightHinge.current.rotation.y = THREE.MathUtils.damp(rightHinge.current.rotation.y, easeDoor(pRight) * MAX_ANGLE, 8, dt);
    }
  });

  return (
    <group name="ArtGate">
      <instancedMesh ref={piersRef} args={[parts.pier.geometry, materials.limestone, 2]} castShadow receiveShadow />
      <mesh geometry={parts.plate.geometry} material={materials.iron} position={[-PIER_X, 2.35, 0.565]} castShadow />
      <mesh geometry={parts.overthrow.geometry} material={materials.iron} castShadow />
      <mesh geometry={geometries.threshold} material={materials.granite} position={[0, 0.04, 0]} receiveShadow />

      <group ref={leftHinge} position={[-LEAF_WIDTH, LEAF_BASE_Y, 0]}>
        <mesh geometry={parts.leaf.geometry} material={materials.iron} castShadow receiveShadow />
        <mesh geometry={parts.lock.geometry} material={materials.iron} castShadow />
      </group>
      <group ref={rightHinge} position={[LEAF_WIDTH, LEAF_BASE_Y, 0]}>
        {/* The same leaf mirrored: three flips the winding for a negative scale. */}
        <mesh geometry={parts.leaf.geometry} material={materials.iron} scale={[-1, 1, 1]} castShadow receiveShadow />
      </group>
    </group>
  );
}
