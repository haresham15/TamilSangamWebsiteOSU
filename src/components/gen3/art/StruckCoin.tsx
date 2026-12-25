"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useHeroAsset } from "@/gl/art/heroAsset";
import { withEdgeLight } from "@/gl/art/surface";
import { useDisposeOnUnmount } from "@/gl/dispose";
import { createHeroKineticsTracker } from "@/lib/heroKinetics";
import type { Vec3 } from "@/gl/art/geometry";
import { getScrollProgress } from "../useScrollCinematic";
import { TRUSS_Y, buildChain } from "./forgeGeometry";
import { coinHeat } from "./forgeMood";

/** Heat left in the metal: grooves and rim glow orange while the raised letters stay gold. */
function withFurnaceHeat(material: THREE.MeshStandardMaterial, uniforms: Record<string, THREE.IUniform>) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCoinPos;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCoinPos = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCoinPos;\nuniform float uHeat;\nuniform float uHeatTime;")
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        {
          float low = 1.0 - smoothstep(0.012, 0.075, dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)));
          float rim = smoothstep(0.93, 1.0, length(vCoinPos.xy));
          float crawl = 0.8 + 0.2 * sin(vCoinPos.x * 7.0 + uHeatTime * 0.7) * sin(vCoinPos.y * 6.0 - uHeatTime * 0.5);
          // The rim is thinnest where it cools first; the grooves hold their heat longest.
          float h = max(low * smoothstep(0.0, 0.5, uHeat), rim * smoothstep(0.2, 1.0, uHeat) * 0.7) * crawl;
          totalEmissiveRadiance += mix(vec3(0.5, 0.03, 0.004), vec3(2.1, 0.42, 0.04), h * uHeat) * h;
        }`
      );
  };
  material.customProgramCacheKey = () => "forge-coin-heat";
  return material;
}

const smooth = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b);

/**
 * The Sangam coin hung over the stage (scripts/blender/events_coin.py): TAMIL SANGAM on the
 * front, the lion on the reverse, gold foil peeled back from a chocolate coin. It turns freely, then comes to rest on the lion at the climax.
 */
export function StruckCoin({ position, radius }: { position: Vec3; radius: number }) {
  const { coin, chocolate } = useHeroAsset("/models/events/coin.glb", ["coin", "chocolate"]);
  const ref = useRef<THREE.Group>(null);
  const kinetics = useRef(createHeroKineticsTracker(6.0, 4.2, 3.5));
  const elapsed = useRef(0);

  const heat = useMemo(() => ({ uHeat: { value: 1 }, uHeatTime: { value: 0 } }), []);
  const chain = useMemo(() => buildChain(TRUSS_Y - 0.3, position[1] + radius), [position, radius]);
  const chainMaterial = useMemo(
    // Same features as the chocolate, so both compile to one shader program.
    () => withEdgeLight(new THREE.MeshStandardMaterial({ color: "#3a2c22", metalness: 0.85, roughness: 0.42, envMapIntensity: 1.6 }), { rimColor: "#ff9a50", rimStrength: 0.2, rimPower: 3 }),
    []
  );
  const material = useMemo(() => {
    const m = coin.material.clone();
    m.envMapIntensity = 2;
    // The baked colour doubles as a low glow: the raised letters are the brightest metal on the
    // map, so the name stays readable while the coin is edge-on to its key light.
    m.emissive.set("#ffc970");
    m.emissiveMap = m.map;
    m.emissiveIntensity = 1.1;
    return withEdgeLight(withFurnaceHeat(m, heat), { rimColor: "#ffdf9c", rimStrength: 0.6, rimPower: 3 });
  }, [coin, heat]);
  // The coin inside the wrapper: dark, wet-looking while the furnace heat is in it.
  const melted = useMemo(
    () => withEdgeLight(new THREE.MeshStandardMaterial({ color: "#4a2210", metalness: 0, roughness: 0.2, envMapIntensity: 1.5 }), { rimColor: "#ff9a50", rimStrength: 0.35, rimPower: 3 }),
    []
  );
  useDisposeOnUnmount(material, melted, chain, chainMaterial);

  useFrame(({ pointer }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (dt <= 0 || !ref.current) return;
    const t = (elapsed.current += dt);
    const p = getScrollProgress();
    const k = kinetics.current.update(p, pointer, dt);
    heat.uHeat.value = coinHeat(p);
    heat.uHeatTime.value = t;
    melted.roughness = 0.34 - 0.18 * heat.uHeat.value;
    // Two sines out of step, so the hover never visibly loops.
    ref.current.position.y = position[1] + Math.sin(t * 1.3) * 0.028 + Math.sin(t * 2.17 + 0.8) * 0.012;
    const settle = smooth(p, 0.72, 0.84);
    // Lingers on its faces and slips quickly past edge-on, so the name is readable most of the time.
    const spin = 0.24 + 1.3 * Math.sin(ref.current.rotation.y) ** 2;
    const yaw = ref.current.rotation.y + (dt * spin + k.smoothVelocity * 0.08) * (1 - settle);
    // Nearest half turn that shows the reverse.
    const lion = Math.round((yaw - Math.PI) / (Math.PI * 2)) * Math.PI * 2 + Math.PI;
    ref.current.rotation.y = THREE.MathUtils.damp(yaw, lion, settle * 4.5, dt);
    ref.current.rotation.x = Math.sin(t * 0.8) * 0.04 + k.velocityPitch * 0.3 - k.smoothPointerY * 0.10;
    ref.current.rotation.z = -k.smoothPointerX * 0.07;
  });

  return (
    <>
      <group ref={ref} position={position} scale={radius}>
        <mesh geometry={coin.geometry} material={material} receiveShadow />
        <mesh geometry={chocolate.geometry} material={melted} />
      </group>
      <mesh geometry={chain} material={chainMaterial} position={[position[0], 0, position[2]]} />
    </>
  );
}
