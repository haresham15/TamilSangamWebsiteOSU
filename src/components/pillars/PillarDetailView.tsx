// src/components/pillars/PillarDetailView.tsx
"use client";

import React from "react";
import Link from "next/link";
import { PillarData, ALL_PILLARS } from "@/data/pillars";
import { soundEngine } from "@/lib/soundEngine";
import { SplitText, BlurText, Magnet } from "@/components/ui/react-bits";
import { AatamMovementStudio } from "@/components/pillars/AatamMovementStudio";
import { PaatamSonicJamDeck } from "@/components/pillars/PaatamSonicJamDeck";
import { KondatamSeasonAlmanac } from "@/components/pillars/KondatamSeasonAlmanac";
import { SanthippumThinnaiNetwork } from "@/components/pillars/SanthippumThinnaiNetwork";
import { KatralLivingAtelier } from "@/components/pillars/KatralLivingAtelier";
import { PillarSiblingSwitcher } from "@/components/pillars/PillarSiblingSwitcher";
import { OsuTamilPlaylistGateway } from "@/components/gateways/OsuTamilPlaylistGateway";
import { CulturalSection } from "@/components/ui/CulturalSection";
import { CulturalCard } from "@/components/ui/CulturalCard";
import { Eyebrow } from "@/components/muttram/Eyebrow";
import { MuttramButton } from "@/components/muttram/MuttramButton";
import { MixedText } from "@/components/ui/MixedText";
import { Reveal } from "@/components/ui/Reveal";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Volume2 } from "lucide-react";

interface PillarDetailViewProps {
  pillar: PillarData;
}

const CONTAINER = "mx-auto w-full max-w-7xl px-6 sm:px-10";
const H2 = "font-serif text-[length:var(--text-title)] font-normal leading-[1.12] tracking-tight";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal-dark";

/** Interactive module for a pillar, if it has one. */
const MODULES: Record<string, React.ReactNode> = {
  aatam: <AatamMovementStudio />,
  paatam: (
    <>
      <PaatamSonicJamDeck />
      <div className="mt-14 sm:mt-20">
        <OsuTamilPlaylistGateway variant="light" />
      </div>
    </>
  ),
  kondatam: <KondatamSeasonAlmanac />,
  santhippum: <SanthippumThinnaiNetwork />,
  katral: <KatralLivingAtelier />,
};

export function PillarDetailView({ pillar }: PillarDetailViewProps) {
  const currentIndex = ALL_PILLARS.findIndex((p) => p.slug === pillar.slug);
  const prevPillar = ALL_PILLARS[(currentIndex - 1 + ALL_PILLARS.length) % ALL_PILLARS.length];
  const nextPillar = ALL_PILLARS[(currentIndex + 1) % ALL_PILLARS.length];

  const handlePlayRaga = () => {
    soundEngine.playPillarHover(pillar.ragaIndex);
  };

  return (
    <div className="min-h-[100svh] w-full bg-bg-sangam-deep text-left text-ink-alabaster">
      <CulturalSection variant="sangam-deep" className="overflow-hidden">
        {/* 1. Breadcrumb bar, below the navbar */}
        <nav aria-label="Breadcrumb Bar" className={`${CONTAINER} pt-24`}>
          <div className="flex flex-col gap-x-6 border-b border-border-zari-muted pb-2 font-sans text-sm sm:flex-row sm:items-center sm:justify-between">
            <Link href="/#five-pillars" className={`group inline-flex min-h-12 items-center gap-2 text-accent-zari transition-colors hover:text-ink-alabaster ${FOCUS}`}>
              <ArrowLeft aria-hidden="true" className="size-4 transition-transform motion-safe:group-hover:-translate-x-1" />
              <span>Return to The Five Pillars</span>
            </Link>

            <div className="flex items-center gap-4 text-ink-sand">
              <Link
                href={`/pillars/${prevPillar.slug}`}
                className={`inline-flex min-h-12 min-w-12 items-center justify-center gap-1 transition-colors hover:text-ink-alabaster ${FOCUS}`}
                title={`Previous: ${prevPillar.titleEn}`}
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
                <span>{prevPillar.number}</span>
              </Link>
              <span>|</span>
              <span className="font-semibold tabular-nums text-ink-alabaster">PILLAR {pillar.number} OF 05</span>
              <span>|</span>
              <Link
                href={`/pillars/${nextPillar.slug}`}
                className={`inline-flex min-h-12 min-w-12 items-center justify-center gap-1 transition-colors hover:text-ink-alabaster ${FOCUS}`}
                title={`Next: ${nextPillar.titleEn}`}
              >
                <span>{nextPillar.number}</span>
                <ChevronRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
        </nav>

        {/* 2. Editorial opening */}
        <header className={`${CONTAINER} relative pb-20 pt-12 sm:pb-28 sm:pt-16`}>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 right-0 select-none font-serif text-[length:var(--text-mark)] leading-none text-ink-alabaster/[0.04]"
          >
            {pillar.number}
          </div>

          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-ink-sand">
                <span className="font-serif text-lg text-accent-zari">{pillar.number}</span>
                <span className="text-xs">/</span>
                <span className="font-sans text-xs font-semibold uppercase tracking-[0.14em]">{pillar.categoryLabel}</span>
                <span lang="ta" className="hidden font-tamil text-sm leading-[1.6] sm:inline">
                  · {pillar.categoryLabelTa}
                </span>
              </p>

              <button
                type="button"
                onClick={handlePlayRaga}
                className={`sangam-bracket inline-flex min-h-12 cursor-pointer items-center gap-2 px-4 font-sans text-sm text-brand-teal-dark transition-colors hover:text-ink-alabaster ${FOCUS}`}
                title={`Play ${pillar.ragaNote} frequency`}
              >
                <Volume2 aria-hidden="true" className="size-4" />
                <span>Raga Mohanam: {pillar.ragaNote}</span>
              </button>
            </div>

            <h1 className="mt-8 font-serif text-[length:var(--text-display)] font-normal leading-[1.04] tracking-tight text-ink-alabaster">
              <SplitText text={pillar.titleEn} stagger={0.06} />
            </h1>
            <p lang="ta" className="mt-3 font-tamil text-xl leading-[1.6] tracking-normal text-brand-teal-dark sm:text-4xl">
              <BlurText text={pillar.titleTa} animateBy="words" delay={0.1} />
            </p>
            <p className="mt-6 max-w-3xl font-serif text-xl leading-snug text-ink-sand sm:text-2xl lg:text-3xl">{pillar.heroTagline}</p>

            <div className="mt-12 grid grid-cols-1 gap-8 border-t border-border-zari-muted pt-8 lg:grid-cols-12 lg:gap-14">
              <p className="font-sans text-base leading-relaxed text-ink-sand sm:text-lg lg:col-span-7">{pillar.manifestoLead}</p>
              <div className="border-l-2 border-accent-zari pl-6 lg:col-span-5">
                <p className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-accent-zari">
                  <MixedText text="திண்ணை மரபு · Campus Culture" />
                </p>
                <p lang="ta" className="mt-3 font-tamil text-base leading-[1.8] tracking-normal text-ink-alabaster">
                  {pillar.manifestoLeadTa}
                </p>
              </div>
            </div>
          </div>
        </header>
      </CulturalSection>

      {/* 3. Open call: one statement and one action, set as a split instead of a floating card */}
      <CulturalSection variant="sandstone" divider="korvai" aria-labelledby="open-call-title">
        <div className={`${CONTAINER} grid gap-8 py-16 sm:py-24 md:grid-cols-12 md:gap-10`}>
          <div className="md:col-span-7">
            <Eyebrow as="p">Founding Cultural Blueprint · 2026–2027 Academic Year</Eyebrow>
            <h2 id="open-call-title" className={`mt-4 text-ink-earth ${H2}`}>
              {pillar.openCallTitle}
            </h2>
          </div>
          <Reveal className="flex flex-col items-start gap-6 md:col-span-5 md:pt-9">
            <p className="font-sans text-base leading-relaxed text-ink-umber">{pillar.futureEventVision}</p>
            <MuttramButton href={`/ideas?category=NEW+INITIATIVE&pillar=${pillar.slug}`}>
              Submit a Proposal <ArrowRight aria-hidden="true" className="inline size-4 align-[-2px]" />
            </MuttramButton>
          </Reveal>
        </div>
      </CulturalSection>

      {/* 4. Interactive module, for pillars that have one */}
      {MODULES[pillar.slug] && <section className={`${CONTAINER} py-16 sm:py-24`}>{MODULES[pillar.slug]}</section>}

      {/* 5. Event blueprints: a numbered sequence */}
      <CulturalSection variant="ivory" aria-labelledby="blueprints-title">
        <div className={`${CONTAINER} py-20 sm:py-28`}>
          <div className="grid gap-6 md:grid-cols-12 md:items-end md:gap-10">
            <div className="md:col-span-7">
              <Eyebrow as="p" tamil="பங்கேற்பு வாய்ப்புகள்">Student Action Roster</Eyebrow>
              <h3 id="blueprints-title" className={`mt-4 text-ink-earth ${H2}`}>
                Three Ways to Bring {pillar.titleEn} to Our Next Gathering
              </h3>
            </div>
            <p className="font-sans text-base leading-relaxed text-ink-umber md:col-span-5">
              Every initiative at Ohio State Tamil Sangam is created by students. Here are three concrete blueprints you can propose, lead, or help coordinate.
            </p>
          </div>

          <ol className="mt-12 border-b border-border-warm sm:mt-16">
            {pillar.eventIntegrationBlueprints.map((blueprint, index) => (
              <Reveal as="li" key={index} className="ledger-row grid gap-x-10 gap-y-4 border-t border-border-warm py-9 sm:py-12 md:grid-cols-12">
                <div className="flex items-baseline gap-5 md:col-span-3 md:block">
                  <span aria-hidden="true" className="font-serif text-5xl leading-none text-brand-purple sm:text-6xl">
                    {index + 1}
                  </span>
                  <span className="font-sans text-xs font-semibold uppercase leading-[1.6] tracking-[0.14em] text-brand-teal md:mt-5 md:block">
                    {blueprint.timeframe}
                  </span>
                </div>
                <div className="md:col-span-4">
                  <h4 className="font-serif text-2xl font-normal leading-snug text-ink-earth sm:text-3xl">{blueprint.title}</h4>
                  <p className="mt-3 font-sans text-sm text-ink-umber">Role: {blueprint.role}</p>
                </div>
                <div className="md:col-span-5">
                  <p className="font-sans text-base leading-relaxed text-ink-umber">{blueprint.description}</p>
                  <Link
                    href={`/ideas?category=EVENT+IDEA&pillar=${pillar.slug}&prompt=${encodeURIComponent(blueprint.proposalPrompt)}`}
                    className="group mt-3 inline-flex min-h-12 items-center gap-2 font-sans text-sm font-semibold text-brand-teal underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
                  >
                    <span>Pitch this for an upcoming event</span>
                    <ArrowRight aria-hidden="true" className="size-4 transition-transform motion-safe:group-hover:translate-x-1" />
                  </Link>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </CulturalSection>

      {/* 6. Next steps: one lead destination, two quieter ones */}
      <CulturalSection variant="sangam-deep" divider="korvai" aria-labelledby="next-steps-title">
        <div className={`${CONTAINER} py-20 sm:py-28`}>
          <div className="max-w-3xl">
            <Eyebrow as="p" tone="dark" tamil="தொடரவும்">Next Steps &amp; Community Portal</Eyebrow>
            <h3 id="next-steps-title" className={`mt-4 text-ink-alabaster ${H2}`}>
              Ready to Step Into {pillar.titleEn}?
            </h3>
            <p className="mt-4 font-sans text-base leading-relaxed text-ink-sand">
              Connect with fellow Buckeyes, register your interest in our rosters, or contribute your vision for the year ahead.
            </p>
          </div>

          <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-14">
            <CulturalCard variant="pathirikai" className="flex flex-col items-start justify-between gap-10 p-8 sm:p-12 lg:col-span-7">
              <div>
                <Eyebrow as="p" tone="dark">Primary Community Track</Eyebrow>
                <h4 className="mt-4 font-serif text-3xl font-normal leading-[1.15] text-ink-alabaster sm:text-4xl">{pillar.primaryDestination.title}</h4>
                <p lang="ta" className="mt-3 font-tamil text-base leading-[1.6] tracking-normal text-accent-bronze-dark sm:text-lg">
                  {pillar.primaryDestination.titleTa}
                </p>
                <p className="mt-4 max-w-xl font-sans text-base leading-relaxed text-ink-sand">{pillar.primaryDestination.subtitle}</p>
              </div>
              <Magnet padding={50} magnetStrength={4} maxOffset={6}>
                <MuttramButton href={pillar.primaryDestination.href} onDark size="lg">
                  {pillar.primaryDestination.buttonLabel}
                </MuttramButton>
              </Magnet>
            </CulturalCard>

            <ul className="flex flex-col justify-center divide-y divide-border-zari-muted border-y border-border-zari-muted lg:col-span-5">
              {pillar.secondaryDestinations.map((dest) => (
                <Reveal as="li" key={dest.title} className="py-8">
                  <h5 className="font-serif text-2xl font-normal leading-snug text-ink-alabaster">{dest.title}</h5>
                  <p className="mt-2 font-sans text-base leading-relaxed text-ink-sand">{dest.subtitle}</p>
                  <Link
                    href={dest.href}
                    className={`mt-2 inline-flex min-h-12 items-center font-sans text-sm font-semibold text-brand-teal-dark underline-offset-4 transition-colors hover:text-brand-teal-hover-dark hover:underline ${FOCUS}`}
                  >
                    {dest.actionText}
                  </Link>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </CulturalSection>

      {/* 7. Sibling pillar switcher */}
      <PillarSiblingSwitcher currentSlug={pillar.slug} />
    </div>
  );
}
