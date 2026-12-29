"use client";

import React, { useState } from "react";
import { FadeImage } from "@/components/ui/FadeImage";
import { useLocale } from "@/context/LocaleContext";
import { useAudio } from "@/context/AudioContext";
import { INITIATIVE_PILLARS, ART_FORMS } from "@/data/initiatives";
import { Sparkles, Music, HeartHandshake, Calendar, Users, ArrowRight } from "lucide-react";
import { WatermarkGlyph } from "@/components/ui/WatermarkGlyph";
import { CulturalSection } from "@/components/ui/CulturalSection";
import { Eyebrow } from "@/components/muttram/Eyebrow";
import { MuttramButton } from "@/components/muttram/MuttramButton";
import { MixedText } from "@/components/ui/MixedText";
import { Reveal } from "@/components/ui/Reveal";

const CONTAINER = "mx-auto w-full max-w-7xl px-6 sm:px-10";
const ICONS: Record<string, typeof Music> = { aatam: Sparkles, paatam: Music, kondatam: HeartHandshake };

export function InitiativesClient() {
  const { locale } = useLocale();
  const { playClick, playWoodClick } = useAudio();
  const [selectedPillar, setSelectedPillar] = useState<string>("aatam");
  const ta = locale === "ta";
  const tamil = ta ? { lang: "ta" } : {};
  const body = ta ? "font-tamil leading-[1.8] tracking-normal" : "font-sans leading-relaxed";

  const activePillar = INITIATIVE_PILLARS.find((p) => p.id === selectedPillar) || INITIATIVE_PILLARS[0];

  const selectPillar = (id: string) => {
    playWoodClick();
    setSelectedPillar(id);
  };

  const onTabKey = (event: React.KeyboardEvent, index: number) => {
    const last = INITIATIVE_PILLARS.length - 1;
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectPillar(INITIATIVE_PILLARS[next].id);
    document.getElementById(`initiative-tab-${INITIATIVE_PILLARS[next].id}`)?.focus();
  };

  return (
    <div className="min-h-[100svh] text-left">
      <CulturalSection variant="sangam-deep" className="overflow-hidden" aria-labelledby="initiatives-title">
        {/* Structural Watermark Glyphs */}
        <WatermarkGlyph text="முன்னெடுப்பு" position="top-right" theme="dark" opacity={0.035} />
        <WatermarkGlyph text="கலை" position="center" theme="dark" opacity={0.03} />

        <div className={`${CONTAINER} relative pb-20 pt-32 sm:pb-28`}>
          {/* Header */}
          <div className="mb-14 grid gap-6 md:grid-cols-12 md:items-end md:gap-10 sm:mb-20">
            <div className="md:col-span-7">
              <Eyebrow tone="dark" as="p">CAMPUS FORMS &amp; INITIATIVES</Eyebrow>
              <h1
                id="initiatives-title"
                className={`mt-4 text-4xl font-normal text-ink-alabaster sm:text-6xl ${ta ? "font-tamil leading-[1.5] tracking-normal" : "font-serif leading-[1.06] tracking-tight"}`}
                {...tamil}
              >
                {ta ? "முன்னெடுப்புகள் & கலைப்பிரிவுகள்" : "Initiatives & Campus Hubs"}
              </h1>
            </div>
            <p className={`text-base text-ink-sand sm:text-lg md:col-span-5 ${body}`} {...tamil}>
              {ta
                ? "ஆட்டம், பாட்டம், கொண்டாட்டம் என்ற மூன்று தூண்களின் வழியே ஓஹியோ வளாகத்தில் மாணவர்கள் இணைந்து கலைகள், நல்ல உணவு மற்றும் நட்பை முன்னெடுத்துச் செல்கிறோம்."
                : "Centered on Aatam (Dance), Paatam (Music), and Kondatam (Celebration), we bring students together for dance, live music, food, and campus hangouts."}
            </p>
          </div>

          {/* 1. The three pillars: tabs on a zari rule, one photo-led panel */}
          <div role="tablist" aria-labelledby="initiatives-title" className="grid border-t border-border-zari-muted sm:grid-cols-3">
            {INITIATIVE_PILLARS.map((pillar, index) => {
              const isSelected = selectedPillar === pillar.id;
              const Icon = ICONS[pillar.id] ?? Sparkles;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  role="tab"
                  id={`initiative-tab-${pillar.id}`}
                  aria-selected={isSelected}
                  aria-controls="initiative-panel"
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => selectPillar(pillar.id)}
                  onKeyDown={(event) => onTabKey(event, index)}
                  className={`group relative flex min-h-12 cursor-pointer items-start gap-4 border-b border-border-zari-muted px-2 py-5 text-left transition-colors duration-state focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-teal-dark sm:border-b-0 sm:px-5 sm:py-7 ${
                    isSelected ? "bg-surface-card-dark/70" : "hover:bg-surface-card-dark/40"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 -top-px h-0.5 origin-left bg-accent-zari transition-transform duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${isSelected ? "scale-x-100" : "scale-x-0"}`}
                  />
                  <Icon aria-hidden="true" className={`mt-1 size-5 shrink-0 transition-colors ${isSelected ? "text-accent-zari" : "text-ink-sand group-hover:text-accent-zari"}`} />
                  <span className="block">
                    <span className={`block text-lg text-ink-alabaster ${ta ? "font-tamil leading-[1.6]" : "font-serif leading-snug"}`} {...tamil}>
                      {ta ? pillar.titleTa : <MixedText text={pillar.titleEn} />}
                    </span>
                    <span className={`mt-1 block text-sm text-ink-sand ${body}`} {...tamil}>
                      {ta ? pillar.taglineTa : pillar.taglineEn}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div
            id="initiative-panel"
            role="tabpanel"
            aria-labelledby={`initiative-tab-${activePillar.id}`}
            className="grid border-t border-border-zari-muted lg:grid-cols-12"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-surface-card-dark lg:col-span-7 lg:aspect-auto lg:min-h-[34rem]">
              <FadeImage
                key={activePillar.id}
                src={activePillar.imageUrl}
                alt={activePillar.titleEn}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 720px"
              />
            </div>

            <div key={activePillar.id} className="panel-swap flex flex-col justify-center gap-6 py-10 lg:col-span-5 lg:py-14 lg:pl-12">
              <h2
                className={`text-[length:var(--text-title)] font-normal text-ink-alabaster ${ta ? "font-tamil leading-[1.5]" : "font-serif leading-[1.12] tracking-tight"}`}
                {...tamil}
              >
                {ta ? activePillar.titleTa : <MixedText text={activePillar.titleEn} />}
              </h2>

              <p className={`text-base text-ink-sand ${body}`} {...tamil}>
                {ta ? activePillar.descriptionTa : activePillar.descriptionEn}
              </p>

              <div className="divide-y divide-border-zari-muted border-y border-border-zari-muted text-sm text-ink-sand">
                <p className="flex items-start gap-3 py-4">
                  <Calendar aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-teal-dark" />
                  <span className={body}>
                    <strong className="font-sans font-semibold text-ink-alabaster">Rehearsals:</strong>{" "}
                    <span {...tamil}>{ta ? activePillar.rehearsalScheduleTa : activePillar.rehearsalScheduleEn}</span>
                  </span>
                </p>
                <p className="flex items-start gap-3 py-4">
                  <Users aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-teal-dark" />
                  <span className={body}>
                    <strong className="font-sans font-semibold text-ink-alabaster">Eligibility:</strong>{" "}
                    <span {...tamil}>{ta ? activePillar.whoCanJoinTa : activePillar.whoCanJoinEn}</span>
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <MuttramButton href="/join?track=performer" onClick={playClick} onDark>
                  Dance interest form <ArrowRight aria-hidden="true" className="inline size-4 align-[-2px]" />
                </MuttramButton>
                <MuttramButton href="/events#photo-archives" onClick={playClick} variant="secondary" onDark>
                  View Performance Photos
                </MuttramButton>
              </div>
            </div>
          </div>
        </div>
      </CulturalSection>

      {/* 2. Traditional art forms: photo and text pairs, second column set lower */}
      <CulturalSection variant="sandstone" divider="korvai" aria-labelledby="art-forms-title">
        <div className={`${CONTAINER} py-20 sm:py-28`}>
          <div className="max-w-3xl">
            <Eyebrow as="p">CULTURAL LINEAGE</Eyebrow>
            <h2
              id="art-forms-title"
              className={`mt-3 text-[length:var(--text-title)] font-normal text-ink-earth ${ta ? "font-tamil leading-[1.5]" : "font-serif leading-[1.12] tracking-tight"}`}
              {...tamil}
            >
              {ta ? "பாரம்பரிய கலை வடிவங்கள்" : "Traditional Tamil Art Forms"}
            </h2>
            <p className="mt-4 font-sans text-base leading-relaxed text-ink-umber">
              Explore the historical origins, rhythmic structures, and energetic expressions of classical and folk arts practiced by our club troupes.
            </p>
          </div>

          <ul className="mt-12 grid gap-x-14 gap-y-14 sm:mt-16 lg:grid-cols-2 lg:gap-y-16">
            {ART_FORMS.map((art) => (
              <li key={art.id} className="group lg:even:translate-y-16">
                <article className="grid gap-6 sm:grid-cols-5 sm:gap-7">
                  <Reveal kind="clip" className="relative aspect-[4/3] overflow-hidden bg-bg-sangam-deep sm:col-span-2 sm:aspect-[3/4]">
                    <FadeImage
                      src={art.imageUrl}
                      alt={art.nameEn}
                      fill
                      className="object-cover motion-safe:group-hover:scale-[1.03]"
                      sizes="(max-width: 640px) 100vw, 260px"
                    />
                  </Reveal>

                  <Reveal className="flex flex-col sm:col-span-3">
                    <p className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-brand-purple">{art.category}</p>
                    <h3 className={`mt-2 text-2xl text-ink-earth ${ta ? "font-tamil leading-[1.6]" : "font-serif leading-snug"}`} {...tamil}>
                      {ta ? art.nameTa : <MixedText text={art.nameEn} />}
                    </h3>
                    <p className={`mt-1 text-sm text-ink-umber ${body}`}>
                      <span className="font-sans font-semibold text-ink-earth">Origin:</span>{" "}
                      <span {...tamil}>{ta ? art.originTa : art.originEn}</span>
                    </p>
                    <p className={`mt-4 text-base text-ink-umber ${body}`} {...tamil}>
                      {ta ? art.descriptionTa : art.descriptionEn}
                    </p>
                    <p className={`mt-5 border-l-2 border-accent-bronze pl-4 text-sm text-ink-umber ${body}`}>
                      <span className="block font-sans font-semibold text-ink-earth">Style:</span>
                      <span {...tamil}>{ta ? art.rhythmOrStyleTa : art.rhythmOrStyleEn}</span>
                    </p>
                  </Reveal>
                </article>
              </li>
            ))}
          </ul>
          <div aria-hidden="true" className="hidden h-16 lg:block" />
        </div>
      </CulturalSection>
    </div>
  );
}
