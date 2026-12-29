"use client";

import React, { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { Volume2, VolumeX, Search } from "lucide-react";
import { useAudio } from "@/context/AudioContext";
import { useLocale } from "@/context/LocaleContext";
import { NanbaAvatar } from "@/components/chat/NanbaAvatar";
import { LiquidGlass } from "@/components/ui/LiquidGlass";

interface UnifiedFloatingDockProps {
  onOpenSearch: () => void;
  onToggleChat: () => void;
  isChatOpen: boolean;
}

export const UnifiedFloatingDock: React.FC<UnifiedFloatingDockProps> = ({
  onOpenSearch,
  onToggleChat,
  isChatOpen,
}) => {
  const pathname = usePathname();
  const { isSoundEnabled, toggleSound, playClick } = useAudio();
  const { locale } = useLocale();
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const darkHeroRoutes = ["/", "/events", "/about", "/board", "/gallery", "/games", "/guide", "/suggestions", "/join"];
  const isHeroRoute = darkHeroRoutes.includes(normalizedPath);
  const [isInHeroZone, setIsInHeroZone] = useState(() => isHeroRoute);
  const inHeroZoneRef = useRef(isHeroRoute);
  const [shortcutLabel, setShortcutLabel] = useState<string | null>(null);

  useEffect(() => {
    const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
    if (isCoarse) {
      setShortcutLabel(null);
      return;
    }
    const isMac = /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
    setShortcutLabel(isMac ? "⌘K" : "Ctrl K");
  }, []);

  useEffect(() => {
    let ticking = false;
    let cachedSheet: HTMLElement | null = null;
    let sheetCheckTime = 0;

    const evaluateScroll = () => {
      if (!isHeroRoute) {
        if (inHeroZoneRef.current) {
          inHeroZoneRef.current = false;
          setIsInHeroZone(false);
        }
        return;
      }

      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const scrollY = window.scrollY;
        const now = performance.now();
        if (!cachedSheet || !cachedSheet.isConnected || now - sheetCheckTime > 1500) {
          cachedSheet = document.querySelector<HTMLElement>("[data-editorial-sheet]");
          sheetCheckTime = now;
        }

        let pastHero = false;
        if (cachedSheet) {
          pastHero = cachedSheet.getBoundingClientRect().top <= 80;
        } else {
          const heroEl = document.querySelector<HTMLElement>(
            "[data-hero-pinned], [data-hero-stage], [data-hero-container], .hero-scroll-stage"
          );
          if (heroEl) {
            pastHero = heroEl.getBoundingClientRect().bottom <= 80;
          } else {
            const vh = window.innerHeight || 800;
            const threshold = pathname === "/" ? vh * 3.8 : vh * 2.0;
            pastHero = scrollY >= threshold;
          }
        }

        const nextInHero = !pastHero;
        if (inHeroZoneRef.current !== nextInHero) {
          inHeroZoneRef.current = nextInHero;
          setIsInHeroZone(nextInHero);
        }
      });
    };

    evaluateScroll();
    window.addEventListener("scroll", evaluateScroll, { passive: true });
    window.addEventListener("resize", evaluateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", evaluateScroll);
      window.removeEventListener("resize", evaluateScroll);
    };
  }, [pathname, isHeroRoute]);

  // Step back while the reader scrolls down; return on scroll up or once scrolling stops.
  const dockRef = useRef<HTMLElement>(null);
  useEffect(() => {
    let lastY = window.scrollY;
    let idle = 0;
    const recede = (on: boolean) => dockRef.current?.toggleAttribute("data-receding", on);
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < 4) return;
      recede(y > lastY);
      lastY = y;
      window.clearTimeout(idle);
      idle = window.setTimeout(() => recede(false), 700);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(idle);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const shouldHideDock = isHeroRoute && isInHeroZone && !isChatOpen;

  return (
    <aside
      ref={dockRef}
      aria-label="Quick tools dock"
      className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 sm:bottom-6 sm:right-6 z-40 select-none transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        shouldHideDock ? "translate-y-24 opacity-0 pointer-events-none" : "translate-y-0 opacity-100 pointer-events-auto data-receding:opacity-55 hover:opacity-100! focus-within:opacity-100!"
      }`}
    >
      <LiquidGlass
        enabled={!shouldHideDock}
        variant="solid-dark"
        intensity="subtle"
        frost="dusted"
        pulliReveal
        interactive
        className="sangam-bracket text-ink-alabaster h-12 px-2 sm:px-2.5 flex items-center gap-1 overflow-hidden"
      >
        {/* 1. Ask Nanba Trigger */}
        <button
          type="button"
          onClick={() => {
            playClick();
            onToggleChat();
          }}
          aria-label="Ask Nanba - OSU Tamil Sangam AI Assistant"
          aria-expanded={isChatOpen}
          className="group flex h-12 min-w-11 items-center gap-2 px-2 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-ink-alabaster hover:text-accent-zari transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-zari"
        >
          <NanbaAvatar size={16} className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
          <span {...(locale === "ta" ? { lang: "ta", className: "font-tamil normal-case tracking-normal text-xs" } : {})}>
            {locale === "ta" ? "நண்பா" : "Ask Nanba"}
          </span>
        </button>

        {/* Vertical Hairline Divider */}
        <span className="w-px h-4 bg-accent-zari/25 shrink-0" aria-hidden="true" />

        {/* 2. Audio Wave / Hearth Synth Toggle */}
        <button
          type="button"
          onClick={toggleSound}
          aria-label={isSoundEnabled ? "Mute interactive audio" : "Enable interactive audio"}
          title={isSoundEnabled ? "Mute sound" : "Unmute sound"}
          className={`flex items-center justify-center w-11 h-12 hover:text-accent-zari transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-zari ${
            isSoundEnabled ? "text-brand-teal-dark" : "text-ink-sand"
          }`}
        >
          {isSoundEnabled ? (
            <Volume2 className="w-3.5 h-3.5" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Vertical Hairline Divider */}
        <span className="w-px h-4 bg-accent-zari/25 shrink-0" aria-hidden="true" />

        {/* 3. Command Palette Search Badge */}
        <button
          type="button"
          onClick={() => {
            playClick();
            onOpenSearch();
          }}
          aria-label="Open command search"
          title={shortcutLabel ? `Search (${shortcutLabel})` : "Search"}
          className="flex h-12 min-w-11 items-center justify-center gap-1.5 px-2 font-mono text-xs text-ink-sand hover:text-accent-zari transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-zari"
        >
          <Search className="w-3.5 h-3.5 text-ink-sand" aria-hidden="true" />
          {shortcutLabel && (
            <span className="hidden md:inline-block text-xs tracking-widest font-semibold text-ink-sand">
              {shortcutLabel}
            </span>
          )}
        </button>
      </LiquidGlass>
    </aside>
  );
};
