// src/gl/grade/RendererLook.tsx
"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { applySangamLook } from "./sangamLook";

/** Gives a hero without a GradePass the site's film look, through the renderer's tone mapping. */
export function RendererLook() {
  const gl = useThree((s) => s.gl);
  useEffect(() => applySangamLook(gl), [gl]);
  return null;
}
