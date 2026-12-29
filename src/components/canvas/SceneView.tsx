"use client";

import React, { ComponentProps, useEffect, useId, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { useThree } from "@react-three/fiber";
import { View } from "@react-three/drei";
import { SceneRegistrar } from "@/director/wireframe";
import { governor } from "@/engine/governor";
import { getRenderer, setSceneVisible, subscribeRenderer } from "@/engine/renderer";
import { isHeroCinematicEnabled, type HeroCinematicKey } from "@/config/heroCinematicFlags";
import { useRenderMode } from "@/components/providers/useRenderMode";
import { HERO_GRADE_PROFILES, type HeroGradeProfileName } from "@/gl/grade/gradeConfig";
import { GradePass, type GradeMode } from "@/gl/grade/GradePass";
import { supportsHdrTargets } from "@/gl/grade/gradeTargets";
import { coveredRows, heldMarker } from "@/gl/heldCover";
import { useGradeLut } from "@/gl/grade/useGradeLut";
import { SceneErrorBoundary } from "@/components/gl/SceneErrorBoundary";

export interface SceneGrade {
  hero: HeroCinematicKey;
  profile: HeroGradeProfileName;
}

type SceneViewProps = ComponentProps<typeof View> & {
  /** Cinematic grade (LUT, bloom, vignette, grain). Off with ?grade=0 or ?cinematic_<hero>=0. */
  grade?: SceneGrade;
  /** Called once if the scene throws; the hero should swap to its static poster. */
  onSceneError?: () => void;
};

function gradeDisabledByUrl(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return new URLSearchParams(window.location.search).get("grade") === "0";
  } catch {
    return false;
  }
}

const hdrSnapshot = () => {
  const gl = getRenderer();
  return gl ? supportsHdrTargets(gl) : false;
};
const hdrServer = () => false;

/** Tells useWarmup where this scene will be drawn, so it builds the right shaders. */
function GradeTarget({ linear, pending }: { linear: boolean; pending: boolean }) {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    Object.assign(scene.userData, { gradeLinear: linear, gradePending: pending });
  }, [scene, linear, pending]);
  return null;
}

/** drei draws the whole view to the canvas; skip the rows the content sheet covers. GradePass does its own. */
function CoverClip({ element }: { element: HTMLElement | null }) {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const marker = heldMarker(element);
    if (!element || !marker) return;
    const previous = scene.onBeforeRender;
    scene.onBeforeRender = (gl, _scene, _camera, target) => {
      if (target) return; // reflections and grade targets
      const rect = element.getBoundingClientRect();
      const hidden = coveredRows(marker, rect);
      if (!hidden) return;
      const canvas = gl.domElement.getBoundingClientRect();
      gl.setScissor(rect.left - canvas.left, canvas.bottom - rect.bottom + hidden, rect.width, rect.height - hidden);
    };
    return () => {
      scene.onBeforeRender = previous;
    };
  }, [scene, element]);
  return null;
}

export function SceneView({ children, index = 2, visible = true, grade, onSceneError, ...props }: SceneViewProps) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [intersecting, setIntersecting] = useState(true);
  const key = useId();
  const { mode: renderMode } = useRenderMode();
  const hdr = useSyncExternalStore(subscribeRenderer, hdrSnapshot, hdrServer);
  const gradeWanted = Boolean(grade) && renderMode !== "static" && isHeroCinematicEnabled(grade!.hero) && !gradeDisabledByUrl();
  const profile = grade ? HERO_GRADE_PROFILES[grade.profile] : null;
  const lut = useGradeLut(profile?.lutPath ?? "", profile?.lutSize ?? 33, gradeWanted && renderMode === "A");
  const gradeMode: GradeMode | null = !gradeWanted ? null : renderMode === "A" && hdr && lut ? "full" : "overlay";

  useEffect(() => {
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.rootBounds && entry.target.isConnected) {
        const r = entry.target.getBoundingClientRect();
        const isIn = r.width > 0 && r.height > 0 && r.bottom > -200 && r.top < window.innerHeight + 200;
        setIntersecting(isIn);
        return;
      }
      if (!entry.isIntersecting && entry.target.isConnected) {
        const r = entry.target.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.bottom > -200 && r.top < window.innerHeight + 200) {
          setIntersecting(true);
          return;
        }
      }
      setIntersecting(entry.isIntersecting);
    }, { rootMargin: "200px 0px" });
    // A held hero stays on screen under the content sheet: its story marker says when it is covered.
    observer.observe(heldMarker(element) ?? element);
    return () => observer.disconnect();
  }, [element, visible]);
  const active = visible && intersecting;
  useEffect(() => {
    setSceneVisible(key, active);
    governor.request(key, active ? 2 : 0);
    return () => { governor.request(key, 0); setSceneVisible(key, false); };
  }, [active, key]);
  return (
    <View
      index={index}
      {...props}
      ref={(node) => {
        if (typeof HTMLElement !== "undefined" && node instanceof HTMLElement) {
          setElement(node);
        } else if (!node) {
          setElement(null);
        }
      }}
      // In full grade mode GradePass renders the portal scene; drei keeps rect + events.
      visible={active && gradeMode !== "full"}
    >
      <SceneRegistrar />
      {gradeMode !== "full" && <CoverClip element={element} />}
      <GradeTarget linear={gradeMode === "full"} pending={gradeWanted && renderMode === "A" && hdr && !lut} />
      <SceneErrorBoundary label={grade?.hero ?? "SceneView"} onError={onSceneError}>
        {children}
        {grade && gradeMode && (
          <GradePass element={element} active={active} mode={gradeMode} profile={grade.profile} lut={lut} index={index} />
        )}
      </SceneErrorBoundary>
    </View>
  );
}
