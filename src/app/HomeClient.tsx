"use client";

import React, { useRef, useEffect } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useAudio } from "@/context/AudioContext";
import dynamic from "next/dynamic";
import { HomeHeroPoster } from "@/components/hero/HomeHeroPoster";
import { HomeHeroTitle } from "@/components/hero/HomeHeroTitle";

const DigitalKolamHero = dynamic(
  () => import("@/components/hero/DigitalKolamHero").then((mod) => mod.DigitalKolamHero),
  {
    ssr: false,
    // The hero's own still while the three.js chunk downloads (a second kolam loader after the
    // boot curtain read as "the hero never starts" on slow phones). Does not mark the scene ready.
    loading: () => <HomeHeroPoster signalReady={false} />,
  }
);
import { SilkHoverPillars } from "@/components/home/SilkHoverPillars";
import { HeritageTextureOverlay } from "@/components/ui/HeritageTextureOverlay";
import { setHeroScrollProgress } from "@/engine/heroScrollStore";
import { motion } from "framer-motion";
import CountUp from "@/components/CountUp";
import { useLiteMode } from "@/context/LiteModeContext";
import { useTier } from "@/components/providers/TierProvider";
import { audioLayer } from "@/utils/audioLayer";
import { soundEngine } from "@/lib/soundEngine";
import { SANGAM_CIPHER_CHARS } from "@/utils/scrambleTerminal";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { OrganicRouteGateway } from "@/components/muttram/OrganicRouteGateway";
import { NextFlagshipGathering } from "@/components/home/NextFlagshipGathering";
import { EditorialSheetHandoff } from "@/components/ui/EditorialSheetHandoff";
import { FadeImage } from "@/components/ui/FadeImage";
import { KorvaiDivider } from "@/components/ui/CulturalDividers";
import { CulturalSection } from "@/components/ui/CulturalSection";
import { Eyebrow } from "@/components/muttram/Eyebrow";
import { EventJsonLd } from "@/components/seo/JsonLd";
import { useTamilSpeech } from "@/lib/tamilSpeech";
import { ThirukkuralAudioButton, PronounceableQuote } from "@/components/ui/PronounceableQuote";
import { smoothScrollToTarget } from "@/lib/scrollTo";

interface LivingPillar {
  id: string;
  num: string;
  title: string;
  tamilSubtitle: string;
  description: string;
  href: string;
  image: string;
  imageAlt: string;
  badge: string;
  actionLabel: string;
}

const LIVING_PILLARS: LivingPillar[] = [
  {
    id: "cultural-heritage",
    num: "01",
    title: "Culture & Language",
    tamilSubtitle: "மரபு & மொழி",
    description:
      "Tamil workshops, acoustic jams & film nights.",
    href: "/about",
    image: "/events/namma-deepavali-2026/photo-01.jpg",
    imageAlt: "Tamil Sangam cultural celebration and community gathering at Ohio State",
    badge: "CULTURE",
    actionLabel: "About Us ↗",
  },
  {
    id: "festivals-banquet",
    num: "02",
    title: "Food & Festivals",
    tamilSubtitle: "விழாக்கள் & விருந்து",
    description:
      "Diwali, Pongal, street food nights & South Oval picnics.",
    href: "/events",
    image: "/events/streetside-sapad/photo-01.jpg",
    imageAlt: "Students sharing South Indian food together",
    badge: "EVENTS",
    actionLabel: "See Events ↗",
  },
  {
    id: "peer-mentorship",
    num: "03",
    title: "Community & Mentorship",
    tamilSubtitle: "தோழமை & வழிகாட்டல்",
    description:
      "Upperclassman advice, volunteering & campus hangouts.",
    href: "/join",
    image: "/events/berry-cute-picnic/picnic-01.jpg",
    imageAlt: "Buckeyes sharing laughs and bonding together during a Sangam gathering",
    badge: "COMMUNITY",
    actionLabel: "Join Us ↗",
  },
];

export function HomeClient() {
  const { playClick } = useAudio();
  const { isLiteMode } = useLiteMode();
  const tier = useTier();
  const reducedMotion = isLiteMode || tier === "C";
  const staticHero = reducedMotion;
  const { isSpeaking, toggleSpeak } = useTamilSpeech();
  const kural81Tamil = "இருந்தோம்பி இல்வாழ்வ தெல்லாம் விருந்தோம்பி வேளாண்மை செய்தற் பொருட்டு.";
  const isSpeakingKural81 = isSpeaking(kural81Tamil);

  const pinnedWrapperRef = useRef<HTMLDivElement>(null);
  const pinnedViewportRef = useRef<HTMLDivElement>(null);
  const stageContentRef = useRef<HTMLDivElement>(null);
  const heroTitleRef = useRef<HTMLDivElement>(null);
  const actIIKuralRef = useRef<HTMLDivElement>(null);
  const kuralTamilRef = useRef<HTMLQuoteElement>(null);
  const kuralEnglishRef = useRef<HTMLParagraphElement>(null);
  const kuralMetaRef = useRef<HTMLDivElement>(null);
  const monolithRef = useRef<HTMLDivElement>(null);
  const liveTimeRef = useRef<HTMLSpanElement>(null);
  const monolithPrologueRef = useRef<HTMLParagraphElement>(null);
  const monolithTamilRef = useRef<HTMLParagraphElement>(null);
  const decodedMonolithRef = useRef(false);
  const heroPurgeActiveRef = useRef<boolean | null>(null);

  // Live Columbus EDT clock island (PRD §9.1)
  useEffect(() => {
    const el = liveTimeRef.current;
    if (!el) return;
    const updateTime = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString("en-US", {
        timeZone: "America/New_York",
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      el.textContent = `${timeStr} EDT`;
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Handle direct navigation to content (skipping 260svh hero when navbar brand is clicked)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const isSkip =
      window.location.hash === "#flagship-gathering" ||
      window.location.search.includes("skipHero") ||
      sessionStorage.getItem("ts_skip_hero") === "true";

    if (isSkip) {
      try {
        sessionStorage.removeItem("ts_skip_hero");
      } catch {
        // Ignore storage exceptions
      }

      const jumpToContent = () => {
        const target =
          document.getElementById("flagship-gathering") ||
          document.querySelector<HTMLElement>("[data-editorial-sheet]");
        if (!target) return;

        const lenis = (window as unknown as { __lenis?: { scrollTo: (t: HTMLElement | number, opts?: unknown) => void } }).__lenis;
        if (lenis) {
          lenis.scrollTo(target, { immediate: true, force: true });
        } else {
          target.scrollIntoView();
        }

        setHeroScrollProgress(1);
        document.body.dataset.heroPassed = "true";
        delete document.body.dataset.heroPurge;
      };

      jumpToContent();
      const t1 = setTimeout(jumpToContent, 80);
      const t2 = setTimeout(jumpToContent, 220);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, []);

  // GSAP 3-Act Scroll-Telling Setup (Zero React Re-renders on Scroll)
  useEffect(() => {
    if (staticHero) { setHeroScrollProgress(0); return; }
    gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

    const wrapper = pinnedWrapperRef.current;
    const viewport = pinnedViewportRef.current;
    const stageContent = stageContentRef.current;
    const kural = actIIKuralRef.current;
    const tamil = kuralTamilRef.current;
    const english = kuralEnglishRef.current;
    const meta = kuralMetaRef.current;
    const monolith = monolithRef.current;

    if (!wrapper || !viewport) return;

    const isCoarsePointer =
      typeof window !== "undefined" &&
      window.matchMedia?.("(pointer: coarse)").matches &&
      !window.matchMedia?.("(pointer: fine)").matches;

    // SplitText word-by-word cascade for Tier 2: English Translation
    let split: SplitText | null = null;
    if (english) {
      split = new SplitText(english, { type: "words" });
    }


    const ctx = gsap.context(() => {
      // 1. Master Sticky Scroll Timeline: CSS sticky pins the 100svh viewport while ScrollTrigger scrubs Acts I & II
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: wrapper,
          start: "top top",
          end: "bottom bottom",
          invalidateOnRefresh: true,
          fastScrollEnd: true,
          scrub: true, // Direct 1:1 synchronization with Lenis / native scroll
        },
      });

      // Synchronize 3D scene, frame overlay, and dataset attributes on the scrubbed timeline
      tl.eventCallback("onUpdate", () => {
        const scrubbedP = tl.progress();
        setHeroScrollProgress(scrubbedP);

        // Toggle hero purge dataset attribute (active during Acts I & II up to 0.70)
        const isPurge = scrubbedP < 0.70;
        if (heroPurgeActiveRef.current !== isPurge) {
          heroPurgeActiveRef.current = isPurge;
          if (isPurge) {
            document.body.dataset.heroPurge = "true";
            delete document.body.dataset.heroPassed;
          } else {
            delete document.body.dataset.heroPurge;
            document.body.dataset.heroPassed = "true";
          }
        }

        // Governor render pause & inert focus trap guard
        if (scrubbedP >= 0.95) {
          if (kural) kural.setAttribute("inert", "");
        } else {
          if (kural) kural.removeAttribute("inert");
        }

        // Seamless Recessive Stage Push for Act II -> Act III Threshold Handoff (applied to inner stage so sticky stays untouched)
        if (stageContent) {
          if (scrubbedP > 0.84) {
            const raw = (scrubbedP - 0.84) / 0.16;
            const t = Math.min(1, Math.max(0, raw));
            const e = t * t * (3 - 2 * t);
            const scale = 1 - 0.04 * e;
            const y = -4 * e;
            const opacity = 1 - 0.65 * e;
            stageContent.style.transform = `scale(${scale.toFixed(3)}) translateY(${y.toFixed(2)}svh)`;
            stageContent.style.opacity = opacity.toFixed(3);
          } else {
            stageContent.style.transform = "";
            stageContent.style.opacity = "";
          }
        }
      });

      // ACT I: the title lifts away before the kolam is back at centre (OPENING_END, 0.12).
      if (heroTitleRef.current) {
        tl.to(heroTitleRef.current, { autoAlpha: 0, y: -28, duration: 0.06, ease: "power1.inOut" }, 0.01);
      }

      // =========================================================================
      // ACT II: 0.45 -> 0.88 Scroll (§PRD 9: KURAL TIERS INSIDE WREATH)
      // 3-Tier Staggered Reveal for Kural 81 centered inside wreath cradle
      // Reading Plateau Hold from 0.70 -> 0.88 before handoff to Courtyard Threshold
      // =========================================================================
      if (kural) {
        tl.fromTo(
          kural,
          { opacity: 0 },
          { opacity: 1, duration: 0.04, ease: "none" },
          0.45
        );
      }

      // Tier 1: Tamil Script (0.47 -> 0.55, slide up; skip scrubbed blur on coarse touch for 60fps Safari)
      if (tamil) {
        tl.fromTo(
          tamil,
          isCoarsePointer ? { opacity: 0, y: 28 } : { opacity: 0, y: 35, filter: "blur(10px)" },
          {
            opacity: 1,
            y: 0,
            ...(isCoarsePointer ? {} : { filter: "blur(0px)" }),
            duration: 0.08,
            ease: "power2.out",
            onStart: () => {
              soundEngine.playTempleChime();
            },
          },
          0.47
        );
      }

      // Tier 2: English Translation (0.55 -> 0.64, word-by-word cascade)
      if (split && split.words && split.words.length > 0) {
        tl.fromTo(
          split.words,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, stagger: 0.003, duration: 0.08, ease: "power2.out" },
          0.55
        );
      }

      // Tier 3: Metadata / Caption (0.64 -> 0.70)
      if (meta) {
        tl.fromTo(
          meta,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.06, ease: "power2.out" },
          0.64
        );
      }

      // Reading Hold Plateau (0.70 -> 0.88): Generous reading dwell with wreath formed.
      // Exit of Kural at end of Act II (0.88 -> 0.98)
      if (kural) {
        tl.to(
          kural,
          isCoarsePointer
            ? { opacity: 0, y: -20, duration: 0.10, ease: "power1.in" }
            : { opacity: 0, y: -20, filter: "blur(6px)", duration: 0.10, ease: "power1.in" },
          0.88
        );
      }

      // Trigger ScrambleText terminal cipher when Courtyard Threshold (#monolith) enters viewport
      if (monolith) {
        ScrollTrigger.create({
          trigger: monolith,
          start: "top 80%",
          once: true,
          onEnter: () => {
            if (!decodedMonolithRef.current) {
              decodedMonolithRef.current = true;
              for (const el of [monolithPrologueRef.current, monolithTamilRef.current]) {
                if (!el) continue;
                // Decoding letters wrap differently; hold the box so the page below stays still.
                el.style.height = `${el.offsetHeight}px`;
                gsap.to(el, {
                  duration: 0.8,
                  scrambleText: { text: el.textContent ?? "", chars: SANGAM_CIPHER_CHARS, speed: 1.2, revealDelay: 0.1 },
                  onComplete: () => { el.style.height = ""; },
                });
              }
            }
          },
        });
      }
    }, wrapper);

    return () => {
      if (split) split.revert();
      ctx.revert();
      setHeroScrollProgress(0);
      delete document.body.dataset.heroPurge;
      delete document.body.dataset.heroPassed;
    };
  }, [staticHero]);

  return (
    <div className="relative w-full overflow-clip font-body text-left">
      {/* Accessible Skip Link (PRD §7.11) — First focusable element */}
      <a
        href={staticHero ? "#flagship-gathering" : "#monolith"}
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-brand-teal focus:text-ink-alabaster focus:font-space-mono focus:text-xs focus:font-bold focus:outline-none"
      >
        SKIP TO CONTENT &rarr;
      </a>

      {/* Flagship Event Schema for Search Engine Rich Snippets */}
      <EventJsonLd />

      {/* Semantic SSR Knowledge Entity for Search Engine Crawlers */}
      <div className="sr-only">
        <p className="font-bold">OSU Tamil Sangam · Student-Led Tamil Organization at The Ohio State University</p>
        <p>
          OSU Tamil Sangam (ஒஹையோ மாநிலப் பல்கலைக்கழகத் தமிழ்ச் சங்கம்) is a registered student organization at The Ohio State University in Columbus, Ohio.
          Founded in 2021, it brings together students and friends for Tamil food, music, festivals, and campus hangouts.
          Membership is free with no dues, no language requirement, and open to all majors.
        </p>
      </div>

      {/* 0. Tactile Heritage Sandstone Texture Overlay */}
      <HeritageTextureOverlay variant="sandstone" opacity={0.02} />

      {/* =========================================================================
          ACTS I & II: 260vh PINNED DOM WRAPPER & GSAP TIMELINE (CINEMATIC)
          ========================================================================= */}
      <div
        ref={pinnedWrapperRef}
        data-hero-pinned="home"
        id="act-i-viewport-wrapper"
        className={`hero-runway relative w-full bg-hero-dusk-home ${staticHero ? "h-[100svh]" : "h-[260svh]"}`}
      >
        {/* Sticky 100svh Viewport Container */}
        <div
          ref={pinnedViewportRef}
          className="sticky top-0 z-[2] w-full h-[100svh] overflow-hidden bg-transparent text-white"
        >
          <div ref={stageContentRef} className="relative w-full h-full">
          {/* Act I: WebGL Canvas Layer (Digital Kolam + 3D Emblem) */}
          <DigitalKolamHero />
          <HomeHeroTitle ref={heroTitleRef} />

          {/* Act II: Centered Poetic Inscription (Kural 81) in Pure Negative Space (§MASTER DIRECTIVE) */}
          <div
            ref={actIIKuralRef}
            className="absolute inset-0 z-10 pointer-events-none flex flex-col items-center justify-center px-4 sm:px-8 text-center"
            style={{ opacity: 0 }}
          >
            <div className="max-w-2xl mx-auto flex flex-col items-center justify-center">
              {/* Tier 1: Tamil Inscription (Interactive: Click quote to hear pronunciation) */}
              <div className="pointer-events-auto flex flex-col items-center">
                <blockquote
                  ref={kuralTamilRef}
                  lang="ta"
                  role="button"
                  tabIndex={0}
                  aria-label={`Thirukkural 81: ${kural81Tamil}. ${
                    isSpeakingKural81
                      ? "Playing, click to stop pronunciation."
                      : "Click to hear authentic Tamil pronunciation."
                  }`}
                  aria-pressed={isSpeakingKural81}
                  onClick={() => toggleSpeak(kural81Tamil)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleSpeak(kural81Tamil);
                    }
                  }}
                  title={
                    isSpeakingKural81
                      ? "Click to pause pronunciation · ஒலி வடிவத்தை நிறுத்தவும்"
                      : "Click quote to hear Tamil pronunciation · குறள் 81 ஒலி கேட்க"
                  }
                  className="group cursor-pointer font-noto-serif-tamil text-[clamp(1.15rem,1.65vw,1.55rem)] text-[#FAFAFA] font-medium p-3 sm:p-4 rounded-xl transition-colors duration-state hover:bg-white/[0.05] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal-dark"
                  style={{ letterSpacing: "0px" }}
                >
                  <span className="block sm:whitespace-nowrap leading-[1.8] sm:leading-[1.9]">
                    இருந்தோம்பி இல்வாழ்வ தெல்லாம் விருந்தோம்பி
                  </span>
                  <span className="block sm:whitespace-nowrap mt-3 sm:mt-4 leading-[1.8] sm:leading-[1.9]">
                    வேளாண்மை செய்தற் பொருட்டு.
                  </span>
                </blockquote>
              </div>

              {/* Tier 2: Translation (SplitText word-by-word cascade) */}
              <p
                ref={kuralEnglishRef}
                className="font-space-mono text-xs sm:text-sm text-white/85 max-w-lg mt-6 sm:mt-7 leading-relaxed sm:leading-loose tracking-wide [text-shadow:0_0_6px_#2A1A14,0_0_14px_#2A1A14,0_0_2px_#2A1A14]"
              >
                &ldquo;The purpose of building a home is to welcome others in and share what you have.&rdquo;
              </p>

              {/* Tier 3: Clean, unboxed monospace line with subtle audio button (§MASTER DIRECTIVE) */}
              <div
                ref={kuralMetaRef}
                className="mt-5 sm:mt-6 flex items-center justify-center gap-2.5 font-space-mono text-xs text-accent-zari tracking-[0.22em] uppercase pointer-events-auto [text-shadow:0_0_6px_#2A1A14,0_0_14px_#2A1A14,0_0_2px_#2A1A14]"
              >
                <span>THIRUKKURAL 81 · <span lang="ta" className="font-tamil normal-case tracking-normal">விருந்தோம்பல்</span></span>
                <ThirukkuralAudioButton
                  tamilText={kural81Tamil}
                  label="குறள் 81 ஒலி வடிவம்"
                  tone="gold"
                  size="sm"
                  className="opacity-75 hover:opacity-100"
                />
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          ACT III & THE SUNLIT MUTTRAM (COURTYARD): Unified Architectural Sheet Handoff
          Glides seamlessly over the pinned 3D hero with the sacred Threshold Seam ("Vaasal")
          Acts I & II (Hero) -> Act III (Threshold & Manifesto) -> Courtyard Gatherings River
          ========================================================================= */}
      <EditorialSheetHandoff
        id="monolith"
        badge="OSU TAMIL SANGAM"
        sublabel="COLUMBUS, OH"
        overlapHero={true}
        seam="full"
        surface="sangam-deep"
        overflowClass="overflow-x-clip"
      >
        <div
          ref={monolithRef}
          className="relative w-full min-h-[120svh] sm:min-h-[150svh] flex flex-col justify-between overflow-x-clip"
        >
          {/* Beat 1: The Atmospheric Manifesto (Top 45% of Section) */}
          <div className="relative z-10 w-full max-w-5xl mx-auto pt-36 sm:pt-40 md:pt-44 px-6 sm:px-10 lg:px-12 text-center">
                {/* Architectural Backdrop: Oversized Centered Tamil Glyph (த) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-44 -translate-x-1/2 select-none font-noto-serif-tamil text-[clamp(16rem,36vw,44rem)] font-bold text-accent-zari opacity-[0.05] leading-none md:drop-shadow-[0_0_60px_rgba(199,147,71,0.2)] transition-transform duration-reveal ease-out"
                >
                  த
                </div>

                {/* Subtle warm radial diya/amber vignette */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-48 -translate-x-1/2 h-[500px] w-[750px] max-w-full -translate-y-1/4 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(199,147,71,0.12),rgba(15,118,110,0.06)_45%,transparent_70%)] md:blur-2xl"
                />

                {/* Bilingual Eyebrow */}
                <div className="relative z-10 flex items-center justify-center gap-2.5">
                  <span className="font-space-mono text-xs sm:text-[13px] text-accent-zari tracking-[0.24em] uppercase font-semibold">
                    OHIO STATE · EST. 2021
                  </span>
                </div>

                {/* Main Display Headline */}
                <h2 className="relative z-10 mt-4 font-serif text-[clamp(2.1rem,4.5vw,4.25rem)] font-normal text-ink-alabaster leading-[1.14] tracking-tight max-w-4xl mx-auto">
                  Tamil Culture at Ohio State.
                </h2>

                {/* Tamil Tagline right underneath in muted gold */}
                <p
                  ref={monolithTamilRef}
                  lang="ta"
                  style={{ letterSpacing: 0 }}
                  className="relative z-10 mt-3.5 font-tamil text-xl sm:text-2xl md:text-3xl text-accent-zari font-normal leading-[1.6] max-w-3xl mx-auto"
                >
                  ஒஹையோ மாநிலப் பல்கலைக்கழக மாணவர்களின் தமிழ் சங்கமம்.
                </p>

                {/* Scannable Identity Strip: Crisp 2-line welcome summary */}
                <p
                  ref={monolithPrologueRef}
                  className="relative z-10 mt-5 font-body text-sm sm:text-base md:text-lg text-ink-sand leading-relaxed max-w-2xl mx-auto"
                >
                  A student-run community at Ohio State for Tamil food, music, festivals, and good company. Open to everyone.
                </p>

                {/* Hairline Metadata Strip */}
                <div className="relative z-10 mt-8 pt-6 border-t border-accent-zari/20 max-w-2xl mx-auto flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-xs sm:text-sm text-brand-teal-dark tracking-wider uppercase font-medium">
                  <span>Free to join</span>
                  <span className="text-accent-zari/40" aria-hidden="true">·</span>
                  <span>No Tamil required</span>
                  <span className="text-accent-zari/40" aria-hidden="true">·</span>
                  <span>Open to all majors</span>
                </div>

                {/* Single Primary Action: Emerald Button */}
                <div className="relative z-10 mt-8 flex justify-center">
                  <Link
                    href="/join"
                    onClick={playClick}
                    className="sangam-chamfer group inline-flex items-center gap-3 px-7 py-3.5 bg-brand-teal hover:bg-brand-teal-hover text-ink-alabaster font-mono text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors duration-state border border-brand-teal-dark/30"
                  >
                    <span>Join Us</span>
                    <span className="transition-transform duration-panel group-hover:translate-x-1">→</span>
                  </Link>
                </div>
              </div>

              {/* Beat 2: The Living Pillars — Interactive Showcase */}
              <div className="relative z-10 mt-20 sm:mt-28 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12">
                <div className="sangam-hairline" aria-hidden="true" />
                <div className="flex flex-col">
                  {LIVING_PILLARS.map((pillar) => (
                    <React.Fragment key={pillar.id}>
                    <Link
                      href={pillar.href}
                      onClick={playClick}
                      onMouseEnter={() => audioLayer.playTapeClack()}
                      className="group block py-8 sm:py-10 px-4 sm:px-6 transition-colors duration-state hover:bg-[radial-gradient(ellipse_at_center,rgba(199,147,71,0.08),transparent_70%)] focus-visible:bg-surface-card-dark/35"
                    >
                      <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-10">
                        <div className="flex items-start gap-5 transition-transform duration-panel ease-out motion-safe:group-hover:translate-x-3">
                          <span className="font-space-mono text-sm sm:text-base font-semibold text-accent-zari group-hover:text-brand-teal-dark transition-colors duration-state">
                            {pillar.num} ·
                          </span>
                          <div>
                            <div className="flex items-baseline gap-3 flex-wrap">
                              <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium tracking-tight text-ink-alabaster group-hover:text-accent-zari transition-colors duration-state">
                                {pillar.title}
                              </h3>
                              <span lang="ta" style={{ letterSpacing: 0 }} className="font-tamil text-base text-accent-zari">
                                {pillar.tamilSubtitle}
                              </span>
                            </div>
                            <p className="mt-2 font-body text-base text-ink-sand leading-relaxed max-w-2xl">
                              {pillar.description}
                            </p>
                            <div className="mt-4 flex items-center gap-1.5 font-space-mono text-xs text-ink-sand group-hover:text-brand-teal-dark transition-colors">
                              <span className="hidden sm:inline">Explore</span>
                              <span aria-hidden="true" className="text-sm font-mono transition-transform duration-panel motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5">
                                ↗
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* A sliver at rest, the whole photo on hover or focus; always open on touch and in Lite. */}
                        <div className="photo-door relative aspect-[3/2] w-full overflow-hidden bg-surface-card-dark sm:w-60 lg:w-80">
                          <FadeImage src={pillar.image} alt={pillar.imageAlt} fill className="object-cover" sizes="(max-width: 640px) 100vw, 320px" />
                        </div>
                      </div>
                    </Link>
                    <div className="sangam-hairline" aria-hidden="true" />
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Beat 3: The Quiet Handoff (Bottom 15%) */}
              <div className="relative z-10 mt-20 sm:mt-28 pb-28 sm:pb-36 flex flex-col items-center justify-center text-center">
                {/* Centered vertical 1px gold gradient hairline fading downward */}
                <div className="w-px h-16 sm:h-20 bg-gradient-to-b from-accent-zari/80 via-accent-zari/30 to-transparent" />

                {/* Quiet scroll cue: NEXT GATHERING ↓ */}
                <a
                  href="#flagship-gathering"
                  onClick={(e) => {
                    e.preventDefault();
                    playClick();
                    smoothScrollToTarget("#flagship-gathering");
                  }}
                  className="group mt-4 inline-flex flex-col items-center gap-1.5 font-space-mono text-xs text-accent-zari hover:text-brand-teal-dark tracking-[0.25em] uppercase font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal-dark rounded-md px-4 py-2"
                >
                  <span className="flex items-center gap-2">
                    <span>UP NEXT</span>
                    <span className="transition-transform duration-panel group-hover:translate-y-1">↓</span>
                  </span>
                  <span lang="ta" style={{ letterSpacing: 0 }} className="font-tamil text-xs text-ink-sand/75 group-hover:text-brand-teal-dark/90 font-normal">
                    அடுத்த நிகழ்வு
                  </span>
                </a>
              </div>
            </div>

        {/* 1. Puranaanuru 192 ribbon: pull-quote (recipe C) between korvai seams */}
        <div id="flagship-gathering" className="scroll-mt-20" />
        <CulturalSection variant="sangam-deep" divider="korvai" aria-labelledby="puranaanuru-title">
          <div className="mx-auto max-w-7xl px-6 sm:px-10 py-14 sm:py-20">
            <h2 id="puranaanuru-title" className="sr-only">Puranaanuru 192</h2>
            <figure className="relative max-w-6xl border-l-2 border-accent-zari pl-6 sm:pl-10">
              <PronounceableQuote
                tamilText="யாதும் ஊரே யாவரும் கேளிர்"
                label="Puranaanuru 192: Yaathum Oore Yaavarum Kaelir"
                tone="gold"
                badgePosition="corner"
              >
                <blockquote className="relative">
                  <p lang="ta" style={{ letterSpacing: 0 }} className="font-tamil text-3xl sm:text-5xl lg:text-7xl font-medium leading-[1.6] text-brand-lavender">
                    யாதும் ஊரே யாவரும் கேளிர்
                  </p>
                  <p className="mt-2 font-serif italic text-xl sm:text-3xl lg:text-4xl leading-snug text-ink-alabaster">
                    &ldquo;Every town is home, and everyone is family.&rdquo;
                  </p>
                </blockquote>
              </PronounceableQuote>
              <figcaption className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                <Eyebrow tone="dark">Kaniyan Poongundranar · Puranaanuru 192</Eyebrow>
                <Link
                  href="/about"
                  onClick={playClick}
                  className="inline-flex min-h-12 items-center font-sans text-sm font-semibold text-brand-teal-dark hover:text-brand-teal-hover-dark hover:underline underline-offset-[6px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal-dark rounded-sm"
                >
                  Our story →
                </Link>
              </figcaption>
            </figure>
          </div>
          <KorvaiDivider tone="gold" />
        </CulturalSection>

        {/* 2. Intro + next flagship gathering (sandstone, recipe E) */}
        <NextFlagshipGathering />

        {/* 3. The 3 core pillars (ivory, recipe A) */}
        <SilkHoverPillars />

        {/* 4. Community numbers ledger (sandstone, recipe B) */}
        <CulturalSection variant="sandstone" divider="korvai" aria-labelledby="community-numbers-title">
          <div className="mx-auto max-w-7xl px-6 sm:px-10 py-20 sm:py-28">
            <h2 id="community-numbers-title" className="sr-only">Our community in numbers</h2>
            <dl className="grid grid-cols-1 md:grid-cols-12 md:items-end divide-y md:divide-y-0 divide-border-warm border-y border-border-warm">
              <div className="relative flex flex-col gap-3 py-8 md:col-span-6 md:py-14 md:px-8 lg:px-10">
                <motion.span aria-hidden="true" className="absolute left-0 top-10 bottom-10 hidden w-px origin-top bg-accent-bronze/40 md:block" initial={reducedMotion ? false : { scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 0.8 }} />
                <dt className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-earth">Members &amp; Friends</dt>
                <dd aria-label="120+" className="order-first font-serif tabular-nums text-8xl sm:text-9xl lg:text-[11rem] leading-[0.9] font-light text-brand-purple"><span aria-hidden="true"><CountUp to={120} />+</span></dd>
                <dd className="text-base text-ink-umber font-sans leading-relaxed max-w-md">
                  Undergraduate and graduate students from every college, alumni, and friends across Columbus.
                </dd>
              </div>
              <div className="relative flex flex-col gap-3 py-8 md:col-span-3 md:self-stretch md:justify-end md:py-14 md:px-6 lg:px-8">
                <motion.span aria-hidden="true" className="absolute left-0 top-10 bottom-10 hidden w-px origin-top bg-accent-bronze/40 md:block" initial={reducedMotion ? false : { scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 0.8 }} />
                <dt className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-earth">Years at OSU</dt>
                <dd aria-label="05+" className="order-first font-serif tabular-nums text-5xl sm:text-6xl font-light text-brand-purple"><span aria-hidden="true">0<CountUp to={Math.max(5, new Date().getFullYear() - 2021)} />+</span></dd>
              </div>
              <div className="relative flex flex-col gap-3 py-8 md:col-span-3 md:self-stretch md:justify-end md:py-14 md:px-6 lg:px-8">
                <motion.span aria-hidden="true" className="absolute left-0 top-10 bottom-10 hidden w-px origin-top bg-accent-bronze/40 md:block" initial={reducedMotion ? false : { scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 0.8 }} />
                <dt className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-earth">Free Membership</dt>
                <dd aria-label="$0" className="order-first font-serif tabular-nums text-5xl sm:text-6xl font-light text-brand-teal"><span aria-hidden="true">$<CountUp to={0} /></span></dd>
                <dd className="text-sm text-ink-umber font-sans leading-relaxed max-w-xs">
                  No dues, no language test, and no attendance requirements. Show up whenever you can.
                </dd>
              </div>
            </dl>
          </div>
        </CulturalSection>

        {/* 5. Closer: exactly one route gateway, always last (peacock-deep) */}
        <div className="bg-bg-peacock-deep texture-silk text-ink-alabaster">
          <OrganicRouteGateway
            eyebrow="Join Us"
            tamilEyebrow="இணைவு"
            title="Come Pull Up to the Next One."
            tamilTitle="அடுத்த நிகழ்வில் சந்திப்போம்."
            primaryHref="/join"
            primaryLabel="Join Tamil Sangam"
            secondaryHref="/links"
            secondaryLabel="All Links & Socials"
          />
        </div>
      </EditorialSheetHandoff>
    </div>
  );
}
