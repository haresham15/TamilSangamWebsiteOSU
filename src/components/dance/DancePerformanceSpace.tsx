"use client";

import React, { ViewTransition, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Music2 } from "lucide-react";
import { EVENTS } from "@/data/events";
import { SITE_CONFIG } from "@/data/siteConfig";
import { useRenderMode } from "@/components/providers/useRenderMode";
import { Reveal } from "@/components/ui/Reveal";
import { CulturalSection } from "@/components/ui/CulturalSection";
import { CulturalCard } from "@/components/ui/CulturalCard";
import { Eyebrow } from "@/components/muttram/Eyebrow";
import { MuttramButton } from "@/components/muttram/MuttramButton";

const DanceStageScene = dynamic(() => import("./DanceStageScene"), { ssr: false });
const noSubscribe = () => () => {};

const DIWALI = EVENTS.find((event) => event.slug === "namma-deepavali-2026")!;
const INTEREST_HREF = "/join?track=performer";

const PERFORMANCE_TRACKS = [
  {
    title: "Gaana & Kuthu Troupe",
    tamilTitle: "குத்து & கானா நடனம்",
    desc: "Fast-paced, high-energy street-style choreography with raw folk rhythms, whistle breaks, and synchronized steps.",
    tone: "High Energy · Group",
    stripe: "kumkum",
  },
  {
    title: "Cinematic & Hip-Hop Fusion",
    tamilTitle: "திரைப்பட இசை நடனம்",
    desc: "Modern Kollywood tracks blending Tamil melodies with contemporary hip-hop, dynamic formations, and visual storytelling.",
    tone: "Contemporary · Collaborative",
    stripe: "teal",
  },
  {
    title: "Semi-Classical & Folk Fusion",
    tamilTitle: "பாரம்பரிய & கிராமிய நடனம்",
    desc: "Graceful Bharatanatyam elements, Karagattam, and expressive storytelling fused with soul-stirring acoustic and classical arrangements.",
    tone: "Traditional · Expressive",
    stripe: "purple",
  },
  {
    title: "Solo, Duet & Feature Acts",
    tamilTitle: "தனிநபர் & இணை நடனம்",
    desc: "A routine, a duet, or a specialized act with the stage to itself.",
    tone: "Spotlight · Open Format",
    stripe: "zari",
  },
] as const;

const DANCER_FAQ = [
  {
    title: "Experience needed?",
    body: "None! We have beginner-friendly routines alongside advanced segments. If you have rhythm and enthusiasm, we will teach you every step.",
  },
  {
    title: "Rehearsal locations",
    body: "Practices take place at RPAC dance studios and the Ohio Union campus rooms, scheduled primarily on weekday evenings and weekends to accommodate classes.",
  },
  {
    title: "Costumes & music",
    body: "Costume styling, themed props, and high-fidelity audio tracks are coordinated by the Tamil Sangam creative team with zero charges to performers.",
  },
];

const CONTAINER = "mx-auto max-w-7xl px-6 sm:px-10";

export function DancePerformanceSpace() {
  const [copiedContact, setCopiedContact] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const { mode } = useRenderMode();
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);

  const handleCopyEmail = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(SITE_CONFIG.contactEmail);
      setCopiedContact(true);
      setTimeout(() => setCopiedContact(false), 2500);
    }
  };

  return (
    <>
      {/* Hero: the gradient is the whole picture in Lite, reduced motion and without WebGL. */}
      <section
        aria-labelledby="dance-title"
        data-surface-variant="sangam-deep"
        className="relative flex min-h-[86dvh] items-end overflow-hidden bg-bg-sangam-deep bg-[radial-gradient(ellipse_45%_60%_at_74%_45%,color-mix(in_oklab,var(--color-accent-zari)_38%,transparent),transparent_72%)] text-ink-alabaster md:items-center"
      >
        {hydrated && mode !== "static" && !sceneFailed && <DanceStageScene onSceneError={() => setSceneFailed(true)} />}
        <div className={`${CONTAINER} relative z-10 w-full pb-28 pt-[46dvh] md:pb-20 md:pt-28`}>
          <div className="max-w-xl">
            <Eyebrow tone="dark">OSU Tamil Sangam</Eyebrow>
            <h1
              id="dance-title"
              className="mt-4 text-balance font-serif text-5xl font-normal leading-[1.05] tracking-tight sm:text-7xl"
            >
              <span className="headline-rise"><span>Dance with us</span></span>
            </h1>
            <p lang="ta" className="mt-3 font-tamil text-xl leading-[1.6] text-brand-lavender sm:text-2xl">
              ஆடல் அரங்கம்
            </p>
            <p className="mt-5 max-w-lg font-sans text-base leading-relaxed text-ink-sand sm:text-lg">
              Kuthu, Gaana, Kollywood, and classical sets by Ohio State students. No experience needed, and no fees.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <MuttramButton href={INTEREST_HREF} onDark>
                Dance next semester
              </MuttramButton>
              <MuttramButton href="#diwali-recap" variant="secondary" onDark>
                Diwali 2026 recap
              </MuttramButton>
            </div>
          </div>
        </div>
      </section>

      {/* Recap: every fact comes from the event record. */}
      <CulturalSection variant="ivory" id="diwali-recap" aria-labelledby="dance-recap-title" className="scroll-mt-20 py-20 sm:py-28">
        <div className={`${CONTAINER} grid gap-10 lg:grid-cols-12 lg:gap-14`}>
          <figure className="lg:col-span-7">
            <Image
              src={DIWALI.posterImage}
              alt="Eleven people in festive dress in front of paper fans and flower garlands"
              width={1400}
              height={934}
              sizes="(min-width: 1024px) 56vw, 100vw"
              className="h-auto w-full"
            />
            <figcaption className="mt-3 font-sans text-sm text-ink-umber">Namma Deepavali 2026. Photo: OSU Tamil Sangam Archives</figcaption>
          </figure>
          <div className="lg:col-span-5">
            <Eyebrow>Last time on stage</Eyebrow>
            <h2 id="dance-recap-title" className="mt-4 font-serif text-3xl font-normal leading-[1.1] tracking-tight text-ink-earth sm:text-5xl">
              <ViewTransition name={`event-title-${DIWALI.slug}`} share="title-morph" default="none">
                <span className="block">Diwali 2026</span>
              </ViewTransition>
            </h2>
            <p className="mt-5 font-sans text-base leading-relaxed text-ink-umber">{DIWALI.descriptionEn}</p>
            <dl className="mt-6 divide-y divide-border-warm border-y border-border-warm font-sans text-sm">
              {[
                ["Date", DIWALI.date],
                ["Venue", DIWALI.location],
                ["Hosts", "Tamil Sangam, Kannada Sangam, and Mallu Society"],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-[5rem_1fr] gap-4 py-3">
                  <dt className="font-semibold text-ink-earth">{label}</dt>
                  <dd className="text-ink-umber">{value}</dd>
                </div>
              ))}
            </dl>
            <Link
              href={`/events/${DIWALI.slug}`}
              data-morph
              className="mt-4 inline-flex min-h-12 items-center gap-2 font-sans text-sm font-semibold text-brand-teal underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
            >
              Photos and details <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </CulturalSection>

      {/* I · Performance categories: editorial split */}
      <CulturalSection variant="sandstone" aria-labelledby="dance-categories-title" className="py-20 sm:py-28">
        <div className={`${CONTAINER} grid gap-10 md:grid-cols-12`}>
          <div className="self-start md:sticky md:top-28 md:col-span-5">
            <Eyebrow tamil="பிரிவுகள்">Styles</Eyebrow>
            <h2
              id="dance-categories-title"
              className="mt-4 font-serif text-3xl font-normal leading-[1.1] tracking-tight text-ink-earth sm:text-[length:var(--text-title)]"
            >
              What we dance
            </h2>
          </div>

          <ul className="grid gap-5 sm:grid-cols-2 md:col-span-7">
            {PERFORMANCE_TRACKS.map((track, i) => (
              <CulturalCard key={track.title} as="li" variant="light" topStripe={track.stripe} className={`flex flex-col p-6 ${i === 0 || (i === PERFORMANCE_TRACKS.length - 1 && i % 2 === 1) ? "sm:col-span-2 sm:p-8" : ""}`}>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-brand-purple">
                    {track.tone}
                  </span>
                  <Music2 className="h-4 w-4 shrink-0 text-accent-bronze" aria-hidden="true" />
                </div>
                <h3 className={`font-serif font-normal leading-snug text-ink-earth ${i === 0 ? "text-2xl sm:text-4xl" : "text-xl"}`}>{track.title}</h3>
                <p lang="ta" className="mt-1 font-tamil text-sm leading-[1.6] text-brand-purple">
                  {track.tamilTitle}
                </p>
                <p className="mt-3 font-sans text-sm leading-relaxed text-ink-umber">{track.desc}</p>
              </CulturalCard>
            ))}
          </ul>
        </div>
      </CulturalSection>

      {/* Interest */}
      <CulturalSection variant="ivory" aria-labelledby="dance-interest-title" divider="korvai" className="py-20 sm:py-24">
        <div className={`${CONTAINER} grid gap-6 md:grid-cols-12 md:items-end`}>
          <div className="md:col-span-8">
            <h2 id="dance-interest-title" className="font-serif text-3xl font-normal leading-[1.1] tracking-tight text-ink-earth sm:text-5xl">
              Want to perform next semester?
            </h2>
            <p className="mt-4 max-w-xl font-sans text-base leading-relaxed text-ink-umber">
              Dates are not set yet. Pick the dance track on the join form and the officers will have your name when planning starts.
            </p>
          </div>
          <div className="md:col-span-4 md:text-right">
            <MuttramButton href={INTEREST_HREF}>Tell us you&apos;re interested</MuttramButton>
          </div>
        </div>
      </CulturalSection>

      {/* P · Dancer FAQ: ledger on peacock-deep (extra mobile clearance for the bottom bar) */}
      <CulturalSection variant="peacock-deep" aria-labelledby="dance-faq-title" className="pt-20 pb-44 sm:pt-28 sm:pb-28">
        <div className={CONTAINER}>
          <div className="mb-10 max-w-2xl">
            <Eyebrow tone="peacock">New to this?</Eyebrow>
            <h2
              id="dance-faq-title"
              className="mt-4 font-serif text-3xl font-normal leading-[1.1] tracking-tight text-ink-alabaster sm:text-[length:var(--text-title)]"
            >
              Questions dancers ask
            </h2>
          </div>

          <ol className="border-b border-border-zari-muted">
            {DANCER_FAQ.map((item, i) => (
              <Reveal as="li" key={item.title} className="ledger-row border-t border-border-zari-muted grid gap-2 py-8 md:grid-cols-12 md:gap-8">
                <span aria-hidden="true" className="font-serif text-4xl leading-none text-brand-lavender md:col-span-1">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="font-serif text-2xl font-normal leading-snug text-ink-alabaster md:col-span-4">{item.title}</h3>
                <p className="font-sans text-base leading-relaxed text-ink-sand md:col-span-7">{item.body}</p>
              </Reveal>
            ))}
          </ol>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 font-sans text-sm">
            <span className="text-ink-sand">Questions about routines? Reach out anytime:</span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex min-h-12 items-center font-semibold text-brand-teal-dark underline-offset-4 hover:text-brand-teal-hover-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal-dark"
            >
              <span aria-live="polite">{copiedContact ? "Email copied ✓" : SITE_CONFIG.contactEmail}</span>
            </button>
            <Link
              href="/join"
              className="inline-flex min-h-12 items-center gap-1.5 font-semibold text-brand-teal-dark underline-offset-4 hover:text-brand-teal-hover-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal-dark"
            >
              <span>General membership form</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </CulturalSection>
    </>
  );
}

export default DancePerformanceSpace;
