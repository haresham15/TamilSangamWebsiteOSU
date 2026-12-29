"use client";

import React from "react";
import Link from "next/link";
import { useLocale } from "@/context/LocaleContext";
import { useAudio } from "@/context/AudioContext";
import { soundEngine } from "@/lib/soundEngine";
import { audioLayer } from "@/utils/audioLayer";
import { ArrowUpRight, Gamepad2, Compass, Camera } from "lucide-react";
import { CourtyardHeader } from "@/components/muttram/CourtyardHeader";
import { Reveal } from "@/components/ui/Reveal";
import { CulturalSection } from "@/components/ui/CulturalSection";

interface PillarItem {
  id: string;
  num: string;
  numTa: string;
  nameEn: string;
  nameTa: string;
  subtitleEn: string;
  subtitleTa: string;
  descEn: string;
  descTa: string;
  ctaLabel: string;
  href: string;
  /** Token text-color class for the item glyph. */
  accent: string;
  icon: typeof Gamepad2;
}

const THREE_PILLARS: PillarItem[] = [
  {
    id: "sangam-arcade",
    num: "01",
    numTa: "௧",
    nameEn: "Sangam Arcade",
    nameTa: "விளையாட்டு அரங்கம்",
    subtitleEn: "Daily Tamil Word & Music Games",
    subtitleTa: "தினசரி தமிழ் விளையாட்டுகள்",
    descEn:
      "Play Sollu (Tamil Wordle), Thodarpu (Connections), and Kollywood song & movie trivia.",
    descTa:
      "சொல்லு (தமிழ் வேர்டில்), தொடர்பு, மற்றும் தமிழ் இசை, திரைப்படப் புதிர்களை விளையாடுங்கள்.",
    ctaLabel: "Play games",
    href: "/games",
    accent: "text-brand-purple",
    icon: Gamepad2,
  },
  {
    id: "columbus-guide",
    num: "02",
    numTa: "௨",
    nameEn: "Columbus Student Guide",
    nameTa: "கொலம்பஸ் வழிகாட்டி",
    subtitleEn: "Food, Groceries & Campus Tips",
    subtitleTa: "உணவு, மளிகை & வளாக வழிகாட்டி",
    descEn:
      "Upperclassman picks for South Indian restaurants, Indian grocery runs, and getting around OSU.",
    descTa:
      "கொலம்பஸ் உணவகங்கள், இந்திய மளிகைக் கடைகள் மற்றும் வளாக வாழ்க்கைக்கான மாணவர் வழிகாட்டி.",
    ctaLabel: "Read the guide",
    href: "/guide",
    accent: "text-brand-teal",
    icon: Compass,
  },
  {
    id: "photo-vault",
    num: "03",
    numTa: "௩",
    nameEn: "Photo Vault & Archive",
    nameTa: "புகைப்படக் காப்பகம்",
    subtitleEn: "Memories from Past Campus Nights",
    subtitleTa: "கடந்த நிகழ்வுகளின் நினைவுகள்",
    descEn:
      "Browse photo albums from Diwali, South Oval picnics, Streetside Sapad, and Halloween nights.",
    descTa:
      "தீபாவளி, ஓவல் பிக்னிக் மற்றும் கடந்த சங்கம நிகழ்வுகளின் புகைப்படத் தொகுப்புகளைப் பாருங்கள்.",
    ctaLabel: "Browse photos",
    href: "/events#photo-archives",
    accent: "text-accent-bronze",
    icon: Camera,
  },
];

export function SilkHoverPillars() {
  const { locale } = useLocale();
  const { playClick } = useAudio();

  return (
    <CulturalSection
      id="three-pillars"
      variant="ivory"
      divider="korvai"
      aria-labelledby="three-pillars-title"
      className="scroll-mt-24"
    >
      {/* Fallback anchor target for backwards compatibility */}
      <span id="five-pillars" className="sr-only" aria-hidden="true" />

      <div className="mx-auto max-w-7xl px-6 sm:px-10 py-20 sm:py-28 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-4 md:sticky md:top-28 self-start">
          <CourtyardHeader
            eyebrow="Around the Site"
            title={locale === "ta" ? "மேலும் பார்க்க" : "More to Explore"}
            tamilTitle={locale !== "ta" ? "மேலும் பார்க்க" : undefined}
            description="Daily Tamil word games, local Columbus food & grocery picks, and photos from past campus nights."
            titleId="three-pillars-title"
          />
        </div>

        <ol className="md:col-span-8 border-t border-border-warm">
          {THREE_PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;

            return (
              <Reveal as="li" key={pillar.id} className="ledger-row border-b border-border-warm">
                <Link
                  href={pillar.href}
                  onClick={playClick}
                  onMouseEnter={() => {
                    audioLayer.playSilkSwish(0.35);
                    soundEngine.playPillarHover(idx);
                  }}
                  className="group grid grid-cols-[auto_1fr] gap-x-6 sm:gap-x-8 py-8 sm:py-10 pl-3 pr-2 border-l-[3px] border-l-transparent hover:border-l-brand-purple hover:bg-brand-purple-soft/60 transition-colors duration-state focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg-ivory"
                >
                  <span
                    className="font-serif text-4xl sm:text-5xl font-light leading-none text-brand-purple tabular-nums"
                    {...(locale === "ta" ? { lang: "ta" } : {})}
                  >
                    {locale === "ta" ? pillar.numTa : pillar.num}
                  </span>

                  <div className="min-w-0 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-10">
                    <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <h3 className="text-2xl sm:text-3xl font-serif font-normal text-ink-earth group-hover:text-brand-teal transition-colors">
                          {pillar.nameEn}
                        </h3>
                        <p lang="ta" style={{ letterSpacing: 0 }} className="font-tamil text-base leading-[1.6] text-brand-purple">
                          {pillar.nameTa}
                        </p>
                      </div>
                      <Icon aria-hidden="true" className={`mt-1 h-5 w-5 shrink-0 ${pillar.accent}`} />
                    </div>

                    {locale === "ta" ? (
                      <span lang="ta" style={{ letterSpacing: 0 }} className="mt-2 block font-tamil text-sm leading-[1.6] text-ink-umber">
                        {pillar.subtitleTa}
                      </span>
                    ) : (
                      <span className="mt-2 block font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-umber">
                        {pillar.subtitleEn}
                      </span>
                    )}
                    </div>

                    <div>
                    <p
                      className={`mt-3 max-w-xl lg:mt-0 text-sm sm:text-base font-sans text-ink-umber ${locale === "ta" ? "font-tamil leading-[1.7]" : "leading-relaxed"}`}
                      {...(locale === "ta" ? { lang: "ta", style: { letterSpacing: 0 } } : {})}
                    >
                      {locale === "ta" ? pillar.descTa : pillar.descEn}
                    </p>

                    <span className="mt-4 inline-flex min-h-12 items-center gap-1.5 font-sans text-sm font-semibold text-brand-teal group-hover:text-brand-teal-hover group-hover:underline underline-offset-[6px]">
                      {pillar.ctaLabel}
                      <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </CulturalSection>
  );
}
