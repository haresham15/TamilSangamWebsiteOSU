// src/components/ui/KolamLoader.tsx
"use client";

import React from "react";
import { useReducedMotion } from "framer-motion";

export interface KolamLoaderProps {
  size?: number;
  route?: string;
  chapterBadge?: string;
  titleEn?: string;
  titleTa?: string;
  fullScreen?: boolean;
  className?: string;
  isExpanding?: boolean;
}

// 5-Pulli Matrix (Auspicious Tamil household entrance Brahmamudi Kolam)
const PULLIS = [
  { id: "center", x: 60, y: 60, r: 2.8, center: true }, // Sacred Bindu Center
  { id: "north", x: 60, y: 34, r: 2.0, center: false }, // North
  { id: "east", x: 86, y: 60, r: 2.0, center: false },  // East
  { id: "south", x: 60, y: 86, r: 2.0, center: false }, // South
  { id: "west", x: 34, y: 60, r: 2.0, center: false },  // West
];

export const ROUTE_INFO_MAP: Record<
  string,
  { titleEn: string; titleTa: string; subtitleEn: string }
> = {
  "/": {
    titleEn: "OSU Tamil Sangam",
    titleTa: "முகப்பு · கோலம்",
    subtitleEn: "Columbus, OH",
  },
  "/events": {
    titleEn: "Events & Festivals",
    titleTa: "நிகழ்வுகள்",
    subtitleEn: "Gathering the Calendar",
  },
  "/about": {
    titleEn: "About & Heritage",
    titleTa: "அறிமுகம் · வரலாறு",
    subtitleEn: "Unfolding the History",
  },
  "/board": {
    titleEn: "Executive Board",
    titleTa: "நிர்வாக அவை",
    subtitleEn: "Calling the Assembly",
  },
  "/gallery": {
    titleEn: "Photo Vaults",
    titleTa: "புகைப்படங்கள்",
    subtitleEn: "Opening the Archives",
  },
  "/games": {
    titleEn: "Sangam Arcade",
    titleTa: "அரங்கம்",
    subtitleEn: "Preparing Daily Words",
  },
  "/dance": {
    titleEn: "Dance Space",
    titleTa: "நடன அரங்கம்",
    subtitleEn: "Setting the Stage",
  },
  "/guide": {
    titleEn: "Student Guide",
    titleTa: "வழிகாட்டி",
    subtitleEn: "Mapping Columbus",
  },
  "/suggestions": {
    titleEn: "Ideas & Suggestions",
    titleTa: "கருத்துக்களம்",
    subtitleEn: "Opening the Floor",
  },
  "/join": {
    titleEn: "Join Sangam",
    titleTa: "உறுப்பினர் பதிவு",
    subtitleEn: "Preparing Registration",
  },
  "/links": {
    titleEn: "Linktree & Hub",
    titleTa: "இணைப்புகள்",
    subtitleEn: "Connecting Links",
  },
  "/faq": {
    titleEn: "Questions & Answers",
    titleTa: "கேள்வி-பதில்",
    subtitleEn: "Indexing Insights",
  },
};

export const KolamLoader: React.FC<KolamLoaderProps> = ({
  size = 120,
  route,
  titleEn,
  titleTa,
  fullScreen = false,
  className = "",
  isExpanding = false,
}) => {
  const reducedMotion = useReducedMotion();

  const cleanRoute = (route || "").split("?")[0].split("#")[0].replace(/\/+$/, "") || "/";
  const meta = ROUTE_INFO_MAP[cleanRoute] || {
    titleEn: "Tamil Sangam",
    titleTa: "தமிழ்ச்சங்கம்",
    subtitleEn: "Entering Sanctuary",
  };

  const english = titleEn || meta.titleEn;
  const tamil = titleTa || meta.titleTa;

  const content = (
    <div
      className={`relative z-10 flex flex-col items-center justify-center select-none text-center px-4 max-w-full transition-all duration-300 ${
        isExpanding ? "opacity-0 scale-95" : "opacity-100 scale-100"
      }`}
    >
      {/* 1. GPU-Accelerated Kolam Weaving Motif (Runs off main JS thread: never freezes or hitches) */}
      <div
        className="relative flex items-center justify-center kolam-breathing-group"
        style={{ width: size, height: size, maxWidth: "70vw", maxHeight: "70vw" }}
      >
        <svg
          viewBox="0 0 120 120"
          width={size}
          height={size}
          className="overflow-visible w-full h-full"
          aria-hidden="true"
        >
          {/* 5-Pulli Dot Lattice: Center Bindu + 4 Cardinal Dots */}
          {PULLIS.map((p) => (
            <circle
              key={p.id}
              cx={p.x}
              cy={p.y}
              r={p.center ? 2.4 : 1.7}
              fill={p.center ? "#C79347" : "#CBBBA8"}
              opacity={p.center ? 0.9 : 0.55}
            />
          ))}

          {/* Base Ghost Path: Quietly outlines the Brahmamudi knotwork */}
          <path
            d="
              M 60 16
              C 76 16, 78 40, 64 52
              C 76 38, 104 40, 104 60
              C 104 80, 76 82, 64 68
              C 78 80, 76 104, 60 104
              C 44 104, 42 80, 56 68
              C 44 82, 16 80, 16 60
              C 16 40, 44 38, 56 52
              C 42 40, 44 16, 60 16 Z
            "
            fill="none"
            stroke="#C79347"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.18"
          />

          {/* Continuous Sacred 4-Petal Sikku Knotwork (Brahmamudi Loop) */}
          <path
            d="
              M 60 16
              C 76 16, 78 40, 64 52
              C 76 38, 104 40, 104 60
              C 104 80, 76 82, 64 68
              C 78 80, 76 104, 60 104
              C 44 104, 42 80, 56 68
              C 44 82, 16 80, 16 60
              C 16 40, 44 38, 56 52
              C 42 40, 44 16, 60 16 Z
            "
            pathLength={100}
            fill="none"
            stroke="#C79347"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={reducedMotion ? undefined : "kolam-weave-flow"}
          />
        </svg>
      </div>

      {/* 2. Bilingual Editorial Title */}
      <div className="mt-5 flex flex-col items-center justify-center">
        <h2 className="h-7 flex items-center font-serif text-lg sm:text-xl tracking-[0.06em] text-[#FAF5ED]/95 font-normal leading-none">
          {english}
        </h2>
        <span
          lang="ta"
          style={{ letterSpacing: 0 }}
          className="h-5 flex items-center font-tamil text-xs sm:text-sm text-[#C79347]/85 font-normal mt-1.5 leading-none"
        >
          {tamil}
        </span>
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div
        className={`fixed inset-0 z-[9990] flex items-center justify-center bg-[var(--color-bg,#140C20)] text-[#FAF5ED] overflow-hidden select-none ${className}`}
        aria-live="polite"
        aria-busy="true"
        role="progressbar"
      >
        {/* Soft Ambient Courtyard Radial Glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 700px 450px at 50% 50%, rgba(199, 147, 71, 0.08) 0%, rgba(43, 181, 168, 0.03) 45%, transparent 75%)",
          }}
          aria-hidden="true"
        />
        {content}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full flex items-center justify-center bg-transparent text-[#FAF5ED] py-6 select-none ${className}`}
      aria-live="polite"
      aria-busy="true"
      role="progressbar"
    >
      {content}
    </div>
  );
};

export default KolamLoader;
