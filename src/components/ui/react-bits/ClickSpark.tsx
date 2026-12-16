"use client";

import React, { useRef, useEffect } from "react";
import { useReducedMotion } from "framer-motion";

export interface ClickSparkProps {
  children?: React.ReactNode;
  sparkColor?: string;
  sparkCount?: number;
  sparkRadius?: number;
  duration?: number;
  className?: string;
}

interface Spark {
  x: number;
  y: number;
  angle: number;
  startTime: number;
}

/**
 * ClickSpark Primitive (Inspired by reactbits.dev/animations/click-spark)
 * Emits a subtle, geometric 8-point Kolam gold spark burst at the exact pointer click coordinates.
 */
export function ClickSpark({
  children,
  sparkColor = "#C79347",
  sparkCount = 8,
  sparkRadius = 18,
  duration = 420,
  className = "",
}: ClickSparkProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparksRef = useRef<Spark[]>([]);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) return;
    if (typeof window !== "undefined" && !window.matchMedia("(pointer: fine)").matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let isRunning = false;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const render = (time: number) => {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const remaining: Spark[] = [];

      for (const spark of sparksRef.current) {
        const elapsed = time - spark.startTime;
        if (elapsed < duration) {
          remaining.push(spark);
          const progress = elapsed / duration;
          const easeOut = 1 - Math.pow(1 - progress, 3);
          const distance = easeOut * sparkRadius;
          const opacity = 1 - progress;

          const currentX = spark.x + Math.cos(spark.angle) * distance;
          const currentY = spark.y + Math.sin(spark.angle) * distance;

          ctx.save();
          ctx.beginPath();
          ctx.arc(currentX, currentY, 1.2 * (1 - progress * 0.5), 0, Math.PI * 2);
          ctx.fillStyle = sparkColor;
          ctx.globalAlpha = opacity;
          ctx.shadowColor = sparkColor;
          ctx.shadowBlur = 4;
          ctx.fill();
          ctx.restore();
        }
      }

      sparksRef.current = remaining;
      if (remaining.length > 0) {
        animId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        isRunning = false;
      }
    };

    const handleClick = (e: MouseEvent) => {
      const now = performance.now();
      for (let i = 0; i < sparkCount; i++) {
        const angle = (i * 2 * Math.PI) / sparkCount;
        sparksRef.current.push({
          x: e.clientX,
          y: e.clientY,
          angle,
          startTime: now,
        });
      }
      if (!isRunning) {
        isRunning = true;
        animId = requestAnimationFrame(render);
      }
    };

    window.addEventListener("click", handleClick, { passive: true });

    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("click", handleClick);
    };
  }, [shouldReduceMotion, sparkColor, sparkCount, sparkRadius, duration]);

  return (
    <>
      {children ? <div className={className}>{children}</div> : null}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[100] w-full h-full select-none motion-reduce:hidden"
      />
    </>
  );
}
