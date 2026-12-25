// src/components/navigation/Navbar.tsx
"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useLocale } from "@/context/LocaleContext";
import { useAudio } from "@/context/AudioContext";
import { isEditionComplete } from "@/lib/gamesStorage";
import { Magnet } from "@/components/ui/react-bits";
import { NAV_ROUTES, PRIMARY_NAV_ROUTES, NavRoute } from "./navRoutes";
import { SikkuKolamToggle } from "./SikkuKolamToggle";
import { NavBilingualItem } from "./NavBilingualItem";
import { LiquidGlass } from "@/components/ui/LiquidGlass";
import { smoothScrollToY } from "@/lib/scrollTo";

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const { locale } = useLocale();
  const { playClick, playSilkSwish } = useAudio();

  const [isOpen, setIsOpen] = useState(false);
  const [gamesUnsolved, setGamesUnsolved] = useState(true);

  const navRef = useRef<HTMLDivElement>(null);
  const openScrollYRef = useRef<number>(0);

  // Check if games edition is completed
  useEffect(() => {
    setGamesUnsolved(!isEditionComplete("2026-10"));
  }, [pathname]);

  // Dark 3D Hero sections at the top of specific pages
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  const darkHeroRoutes = [
    "/",
    "/events",
    "/about",
    "/board",
    "/gallery",
    "/games",
    "/guide",
    "/suggestions",
    "/join",
  ];
  const isHeroRoute = darkHeroRoutes.includes(normalizedPath);

  // Adaptive Backdrop & Hero Detection
  const [isPastHero, setIsPastHero] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const isDarkHero = isHeroRoute && !isPastHero;

  // Track active route
  const getActiveRoute = useCallback((): NavRoute => {
    if (pathname === "/") return NAV_ROUTES[0];
    const exact = NAV_ROUTES.find((r) => r.href !== "/" && pathname === r.href);
    if (exact) return exact;
    const prefixMatched = [...NAV_ROUTES]
      .filter((r) => r.href !== "/" && pathname.startsWith(`${r.href}/`))
      .sort((a, b) => b.href.length - a.href.length)[0];
    return prefixMatched || NAV_ROUTES[0];
  }, [pathname]);

  const activeRoute = getActiveRoute();

  // Scroll detection for dark hero vs. courtyard backdrop
  useEffect(() => {
    const getHeroFallbackThreshold = (): number => {
      if (typeof window === "undefined") return 1200;
      const vh = window.innerHeight || 800;
      if (pathname === "/") return vh * 3.8;
      if (pathname === "/about") return vh * 3.0;
      if (pathname === "/guide") return vh * 2.8;
      if (pathname === "/games") return vh * 2.8;
      if (pathname === "/events") return vh * 2.2;
      if (pathname === "/gallery") return vh * 2.2;
      if (pathname === "/suggestions") return vh * 2.2;
      if (pathname === "/join") return vh * 1.8;
      if (pathname === "/board") return vh * 1.4;
      return vh * 1.5;
    };

    let ticking = false;
    let cachedSheet: HTMLElement | null = null;
    let sheetCheckTime = 0;

    const evaluateScroll = () => {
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
            const threshold = getHeroFallbackThreshold();
            pastHero = threshold === 0 || scrollY >= threshold;
          }
        }
        setIsPastHero(pastHero);
        setIsScrolled(scrollY > 24);

        // Auto-collapse only on desktop if user scrolls far past open position (> 350px)
        if (isOpen && typeof window !== "undefined" && window.innerWidth >= 1024 && Math.abs(scrollY - openScrollYRef.current) > 350) {
          setIsOpen(false);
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
  }, [pathname, isHeroRoute, isOpen]);

  // Lock page scroll on mobile while navigation drawer is open (iOS-safe) and freeze Lenis
  useEffect(() => {
    if (isOpen && typeof window !== "undefined" && window.innerWidth < 1024) {
      const originalHtmlOverflow = document.documentElement.style.overflow;
      const originalBodyOverflow = document.body.style.overflow;
      const originalHtmlOverscroll = document.documentElement.style.overscrollBehavior;
      const originalBodyOverscroll = document.body.style.overscrollBehavior;
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      document.documentElement.style.overscrollBehavior = "none";
      document.body.style.overscrollBehavior = "none";
      window.__lenis?.stop();
      return () => {
        document.documentElement.style.overflow = originalHtmlOverflow;
        document.body.style.overflow = originalBodyOverflow;
        document.documentElement.style.overscrollBehavior = originalHtmlOverscroll;
        document.body.style.overscrollBehavior = originalBodyOverscroll;
        window.__lenis?.start();
      };
    }
  }, [isOpen]);

  // Close triggers: Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
        playClick();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, playClick]);

  // Toggle handler
  const handleToggle = () => {
    if (!isOpen) {
      openScrollYRef.current = typeof window !== "undefined" ? window.scrollY : 0;
      playSilkSwish();
      setIsOpen(true);
    } else {
      playClick();
      setIsOpen(false);
    }
  };

  const handleLinkClick = () => {
    playClick();
    setIsOpen(false);
  };

  const handleBrandClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    playClick();
    setIsOpen(false);

    if (pathname === "/") {
      e.preventDefault();
      smoothScrollToY(0);
    }
  };

  // Hide nav during initial 3D hero section so hero has full stage; show permanently on scroll into content
  const shouldHideNav = isHeroRoute && !isPastHero && !isOpen;

  return (
    <>
      {/* Atmospheric Obsidian Backdrop to intercept outside clicks and focus nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="nav-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => {
              playClick();
              setIsOpen(false);
            }}
            aria-hidden="true"
            className="fixed inset-0 z-[45] bg-[#0d0812]/80 pointer-events-auto cursor-pointer touch-none overscroll-none"
          />
        )}
      </AnimatePresence>

      <header
        id="global-floating-nav"
        className={`fixed top-0 left-0 right-0 z-50 pointer-events-none transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          shouldHideNav ? "-translate-y-24 opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
        }`}
      >
        <div ref={navRef} className="pointer-events-auto relative w-full">
          <LiquidGlass
            enabled={!shouldHideNav && (isOpen || isScrolled || isPastHero)}
            variant="obsidian"
            intensity={isOpen ? "deep" : "subtle"}
            frost={isOpen ? "etched" : "light"}
            pulliReveal
            interactive
            className={`relative w-full overflow-hidden transition-colors duration-300 ${
              isOpen || isScrolled || isPastHero
                ? "text-[#FAF5ED]"
                : "bg-transparent text-[#FAF5ED]"
            }`}
          >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 sm:py-2">
          {/* ======================================================================= */}
          {/* DESKTOP VIEW (>= 1024px): Full-bleed architectural top rail             */}
          {/* ======================================================================= */}
          <div className="hidden lg:flex items-center justify-between gap-3 xl:gap-4">
            {/* Left: Brand Lockup */}
            <Link
              href="/"
              onClick={handleBrandClick}
              aria-label="OSU Tamil Sangam Home"
              className="group flex min-h-11 items-center gap-2.5 text-left shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C79347] select-none pr-2"
            >
              <div className="relative w-7 h-7 shrink-0 rounded-full bg-[#1C122B]/80 border border-[#C79347]/40 flex items-center justify-center p-1">
                <Image
                  src="/emblem.svg"
                  alt="OSU Tamil Sangam Emblem"
                  width={20}
                  height={20}
                  className="object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-serif font-bold text-sm tracking-tight text-[#FAF5ED] group-hover:text-[#C79347] transition-colors leading-tight">
                  {locale === "ta" ? "ஒஹையோ தமிழ் சங்கம்" : "OSU Tamil Sangam"}
                </span>
                <span
                  lang="ta"
                  style={{ letterSpacing: 0 }}
                  className={`font-tamil text-xs text-[#CBBBA8] opacity-80 group-hover:opacity-100 transition-opacity mt-0.5 leading-none font-medium ${isOpen ? "hidden xl:block" : ""}`}
                >
                  {locale === "ta" ? "The Ohio State University" : "ஒஹியோ மாநிலப் பல்கலைக்கழகம்"}
                </span>
              </div>
            </Link>

            {/* Center Context Trigger: Visible ONLY when Collapsed (State A) */}
            <AnimatePresence mode="wait">
              {!isOpen && (
                <div className="flex items-center gap-2">
                  <motion.button
                    type="button"
                    key="collapsed-active-pill"
                    onClick={handleToggle}
                    aria-label={`Current page: ${locale === "ta" ? activeRoute.ta : activeRoute.en}. Click to open navigation menu.`}
                    title="Click to explore all pages"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="sangam-bracket group inline-flex min-h-11 items-center gap-2 px-3.5 text-xs font-sans text-[#FAF5ED] select-none cursor-pointer transition-colors hover:text-[#C79347] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C79347]"
                  >
                    <span className="font-medium tracking-wide uppercase text-xs font-mono">
                      {locale === "ta" ? activeRoute.ta : activeRoute.en}
                    </span>
                    <span
                      className="w-1 h-1 rotate-45 bg-[#2BB5A8]"
                      aria-hidden="true"
                    />
                    <span
                      lang="ta"
                      style={{ letterSpacing: 0 }}
                      className="font-tamil text-xs text-[#C79347] opacity-90 group-hover:opacity-100 transition-opacity"
                    >
                      {locale === "ta" ? activeRoute.en : activeRoute.ta}
                    </span>
                  </motion.button>
                </div>
              )}
            </AnimatePresence>

            {/* Middle Track: Staggered Bilingual Reveal (State B - Expanded) */}
            <AnimatePresence>
              {isOpen && (
                <motion.nav
                  key="desktop-expanded-links"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  aria-label="Expanded Navigation"
                  className="flex items-center gap-x-0.5 xl:gap-x-2 flex-1 justify-center py-0.5 px-1"
                >
                  {PRIMARY_NAV_ROUTES.map((route, index) => {
                    const isActive = activeRoute.href === route.href;
                    return (
                      <NavBilingualItem
                        key={route.href}
                        route={route}
                        isActive={isActive}
                        isDarkHero={isDarkHero}
                        locale={locale}
                        gamesUnsolved={gamesUnsolved}
                        isExpanded={isOpen}
                        onClick={handleLinkClick}
                        index={index}
                      />
                    );
                  })}
                </motion.nav>
              )}
            </AnimatePresence>

            {/* Right Cluster: CTA (Visible when Expanded) + Sikku Kolam Toggle */}
            <div className="flex items-center gap-3 shrink-0">
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    key="desktop-cta"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.24, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Magnet padding={20} magnetStrength={1.8} maxOffset={4}>
                      <Link
                        href="/join"
                        onClick={handleLinkClick}
                        tabIndex={isOpen ? 0 : -1}
                        className="sangam-chamfer-sm group inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.12em] text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C79347] py-1.5 px-3.5 text-[#FAF5ED] hover:text-[#C79347] bg-[#271A3C]/90 hover:bg-[#352254] border border-[#C79347]/40"
                      >
                        <span>{locale === "ta" ? "இணைந்திருங்கள்" : "Join Us"}</span>
                        <span className="text-xs transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-[#2BB5A8]">
                          ↗
                        </span>
                      </Link>
                    </Magnet>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Sikku Kolam Knot Toggle Button */}
              <SikkuKolamToggle
                isOpen={isOpen}
                onToggle={handleToggle}
                isDarkHero={isDarkHero}
              />
            </div>
          </div>

          {/* ======================================================================= */}
          {/* MOBILE & TABLET VIEW (< 1024px): Full-bleed rail + curtain expansion    */}
          {/* ======================================================================= */}
          <div className="lg:hidden flex flex-col w-full">
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-2">
              <Link
                href="/"
                onClick={handleBrandClick}
                aria-label="OSU Tamil Sangam Home"
                className="group flex min-h-11 items-center gap-2 text-left shrink-0 cursor-pointer select-none"
              >
                <div className="relative w-6 h-6 shrink-0 rounded-full bg-[#1C122B]/80 border border-[#C79347]/40 flex items-center justify-center p-0.5">
                  <Image
                    src="/emblem.svg"
                    alt="OSU Tamil Sangam Emblem"
                    width={16}
                    height={16}
                    className="object-contain"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="font-serif font-bold text-sm tracking-tight text-[#FAF5ED] leading-tight">
                    {locale === "ta" ? "ஒஹையோ தமிழ் சங்கம்" : "OSU Tamil Sangam"}
                  </span>
                  <span
                    lang="ta"
                    style={{ letterSpacing: 0 }}
                    className="font-tamil text-xs leading-none mt-0.5 font-medium text-[#CBBBA8] opacity-80"
                  >
                    {locale === "ta" ? "The Ohio State University" : "ஒஹியோ மாநிலப் பல்கலைக்கழகம்"}
                  </span>
                </div>
              </Link>

              {/* Center Active Marker on Mobile */}
              {!isOpen && (
                <button
                  type="button"
                  onClick={handleToggle}
                  aria-label={`Current page: ${locale === "ta" ? activeRoute.ta : activeRoute.en}. Click to open navigation menu.`}
                  title="Click to explore all pages"
                  className="sangam-bracket flex min-h-11 items-center gap-1.5 px-2.5 cursor-pointer text-xs font-mono uppercase tracking-wider text-[#FAF5ED]"
                >
                  <span className="font-medium truncate max-w-[84px]">
                    {locale === "ta" ? activeRoute.ta : activeRoute.en}
                  </span>
                  <span
                    className="w-1 h-1 rotate-45 bg-[#2BB5A8]"
                    aria-hidden="true"
                  />
                </button>
              )}

              {/* Kolam Toggle */}
              <SikkuKolamToggle
                isOpen={isOpen}
                onToggle={handleToggle}
                isDarkHero={isDarkHero}
              />
            </div>

            {/* Mobile Expanded 2-Column Grid */}
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  key="mobile-expanded-grid"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  data-lenis-prevent
                  className="pt-4 mt-3 max-h-[75dvh] overflow-y-auto overscroll-contain"
                >
                  <div className="sangam-hairline mb-4" aria-hidden="true" />
                  <div className="grid grid-cols-2 gap-2.5">
                    {PRIMARY_NAV_ROUTES.map((route, index) => {
                      const isActive = activeRoute.href === route.href;
                      return (
                        <motion.div
                          key={route.href}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.02 }}
                        >
                          <Link
                            href={route.href}
                            onClick={handleLinkClick}
                            className={`sangam-bracket flex flex-col p-3 transition-colors ${
                              isActive
                                ? "bg-[#271A3C]/50 text-[#FAF5ED]"
                                : "bg-transparent text-[#CBBBA8] hover:bg-[#271A3C]/30 hover:text-[#FAF5ED]"
                            }`}
                          >
                            <span className="font-sans text-xs font-semibold inline-flex items-center gap-1.5">
                              {locale === "ta" ? route.ta : route.en}
                              {route.isNextEvent ? (
                                <span className="font-mono text-[7.5px] font-bold uppercase tracking-wider text-[#2BB5A8]">
                                  NEXT
                                </span>
                              ) : route.isNew ? (
                                <span className="font-mono text-[7.5px] font-bold uppercase tracking-wider text-[#C79347]">
                                  NEW
                                </span>
                              ) : null}
                            </span>
                            <span
                              lang="ta"
                              style={{ letterSpacing: 0 }}
                              className="font-tamil text-xs mt-0.5 text-[#2BB5A8]"
                            >
                              {locale === "ta" ? route.en : route.ta}
                            </span>
                          </Link>
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* Mobile CTA */}
                  <div className="pt-4 mt-4">
                    <div className="sangam-hairline mb-4" aria-hidden="true" />
                    <Link
                      href="/join"
                      onClick={handleLinkClick}
                      className="sangam-chamfer w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#0F766E] text-[#FAF5ED] font-mono uppercase tracking-[0.14em] font-semibold text-xs hover:bg-[#0B5C56] transition-colors"
                    >
                      <span>{locale === "ta" ? "இணைந்திருங்கள்" : "Join Us"}</span>
                      <span>↗</span>
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          </div>
          <AnimatePresence>
            {(isScrolled || isPastHero || isOpen) && (
              <motion.div
                key="nav-bottom-hairline"
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                exit={{ scaleX: 0, opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="sangam-hairline origin-center"
                aria-hidden="true"
              />
            )}
          </AnimatePresence>
          </LiquidGlass>
        </div>
      </header>
    </>
  );
};
