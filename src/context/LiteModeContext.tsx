"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

/** Keeps html.sangam-fallback (set before paint in app/layout.tsx) in step when Lite, tier or motion changes later. */
export function syncFallbackClass() {
  const still =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    localStorage.getItem("sangam_lite_mode") === "true" ||
    localStorage.getItem("sangam_tier") === "C";
  document.documentElement.classList.toggle("sangam-fallback", still);
}

interface LiteModeContextType {
  isLiteMode: boolean;
  toggleLiteMode: () => void;
  setLiteMode: (enabled: boolean) => void;
}

const LiteModeContext = createContext<LiteModeContextType | undefined>(undefined);

export function LiteModeProvider({ children }: { children: React.ReactNode }) {
  const [isLiteMode, setIsLiteModeState] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sangam_lite_mode");
      if (saved !== null) {
        setIsLiteModeState(saved === "true");
        return;
      }
      const media = window.matchMedia("(prefers-reduced-motion: reduce)");
      const connection = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
      setIsLiteModeState(media.matches || Boolean(connection?.saveData));
    } catch {}
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateAutoPreference = () => {
      syncFallbackClass();
      const saved = localStorage.getItem("sangam_lite_mode");
      if (saved !== null) {
        setIsLiteModeState(saved === "true");
        return;
      }
      const connection = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
      setIsLiteModeState(media.matches || Boolean(connection?.saveData));
    };

    queueMicrotask(updateAutoPreference);
    media.addEventListener("change", updateAutoPreference);
    return () => media.removeEventListener("change", updateAutoPreference);
  }, []);

  const setLiteMode = (enabled: boolean) => {
    setIsLiteModeState(enabled);
    localStorage.setItem("sangam_lite_mode", String(enabled));
    syncFallbackClass();
  };

  const toggleLiteMode = () => {
    setLiteMode(!isLiteMode);
  };

  return (
    <LiteModeContext.Provider value={{ isLiteMode, toggleLiteMode, setLiteMode }}>
      {children}
    </LiteModeContext.Provider>
  );
}

export function useLiteMode() {
  const context = useContext(LiteModeContext);
  if (!context) {
    throw new Error("useLiteMode must be used within a LiteModeProvider");
  }
  return context;
}
