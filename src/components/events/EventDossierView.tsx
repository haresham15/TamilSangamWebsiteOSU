"use client";

import React, { ViewTransition, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Download, Calendar, Clock, MapPin, Shirt, Music2 } from "lucide-react";
import type { SangamEvent } from "@/data/events";
import { GALLERY_ALBUMS } from "@/data/gallery";
import { useLocale } from "@/context/LocaleContext";
import { useAudio } from "@/context/AudioContext";
import { useReducedMotion } from "framer-motion";
import { useLiteMode } from "@/context/LiteModeContext";
import { SplitText } from "./SplitText";
import { EventPhotoVault } from "./EventPhotoVault";
import { VaultCta } from "./VaultCta";
import { EditorialBackgroundCanvas } from "@/components/ui/EditorialBackgroundCanvas";
import { CulturalSection } from "@/components/ui/CulturalSection";
import { CulturalCard } from "@/components/ui/CulturalCard";
import { PathirikaiFormFrame } from "@/components/ui/PathirikaiFormFrame";
import { MuttramButton } from "@/components/muttram/MuttramButton";
import { Eyebrow } from "@/components/muttram/Eyebrow";
import { SITE_CONFIG } from "@/data/siteConfig";

const noSubscribe = () => () => {};

interface EventDossierViewProps {
  event: SangamEvent;
  photos: string[];
}

/**
 * Event dossier (/events/[slug]).
 * Sangam-deep hero header (frozen), then courtyard bands:
 * ivory overview + timetable, sandstone registration (when present),
 * the photo archive (alternating light band), and the peacock VaultCta.
 */
export function EventDossierView({ event, photos }: EventDossierViewProps) {
  const { locale } = useLocale();
  const { playClick } = useAudio();
  const reducedMotion = useReducedMotion();
  const { isLiteMode } = useLiteMode();
  // Both settings are browser-only. The first client render must repeat the server's, then switch.
  const still = useSyncExternalStore(noSubscribe, () => Boolean(reducedMotion) || isLiteMode, () => false);
  // The title is already travelling here from the last page, so it does not also spell itself out.
  const [morphed] = useState(() => typeof document !== "undefined" && document.documentElement.hasAttribute("data-morphing"));
  const [downloadFeedback, setDownloadFeedback] = useState(false);

  const displayTitle = locale === "ta" ? event.titleTa : event.titleEn;
  const secondaryTitle = locale === "ta" ? event.titleEn : event.titleTa;
  const displayTagline = locale === "ta" ? event.taglineTa : event.taglineEn;
  const displayDescription = locale === "ta" ? event.descriptionTa : event.descriptionEn;
  const hasRegistration = event.status === "upcoming" && Boolean(event.interestFormUrl);
  const vaultUrl =
    GALLERY_ALBUMS.find((a) => a.eventSlug === event.slug || a.slug === event.slug)?.googlePhotosUrl ||
    event.googlePhotosUrl ||
    SITE_CONFIG.googlePhotosAlbums.album2;

  const handleDownloadIcs = () => {
    try {
      playClick();
    } catch {
      // Audio optional
    }

    const icsData = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//OSU Tamil Sangam//Events Calendar//EN
BEGIN:VEVENT
UID:${event.slug}@osutamilsangam.org
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z
SUMMARY:${event.titleEn} - OSU Tamil Sangam
DESCRIPTION:${event.descriptionEn}
LOCATION:${event.venueAddress}
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsData], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute("download", `${event.slug}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloadFeedback(true);
    setTimeout(() => setDownloadFeedback(false), 2500);
  };

  return (
    <article className="relative w-full overflow-x-clip bg-bg-sangam-deep font-sans text-ink-alabaster selection:bg-brand-teal-dark/30">
      <EditorialBackgroundCanvas />
      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-10 lg:px-16 pt-32">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-14 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/events"
            onClick={playClick}
            className="inline-flex min-h-12 items-center gap-2 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-accent-zari transition-colors duration-state hover:text-ink-alabaster focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal-dark"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to gatherings register</span>
          </Link>
          {event.status === "upcoming" && (
            <Link
              href="/#flagship-gathering"
              onClick={playClick}
              className="sangam-bracket inline-flex min-h-12 items-center gap-2 px-4 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-ink-alabaster transition-colors hover:text-accent-zari focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-zari"
            >
              <span>Home flagship showcase ↗</span>
            </Link>
          )}
        </nav>

        {/* ============================================================ */}
        {/* HEADER SECTION: ReactBits SplitText & Broadsheet Colophon   */}
        {/* ============================================================ */}
        <header className="border-b border-accent-zari/30 pb-16 mb-20">
          {/* Metadata Flags (Naked typography with divider dots) */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono tracking-widest text-ink-alabaster/75 uppercase mb-6">
            <span className="text-accent-zari font-semibold">{event.academicYear}</span>
            <span aria-hidden="true" className="text-ink-sand">/</span>
            <span lang="ta" className="font-tamil normal-case tracking-normal">{event.tamilDate}</span>
            {event.status === "upcoming" && (
              <>
                <span aria-hidden="true" className="text-ink-sand">/</span>
                <span className="text-brand-teal-dark font-semibold">UPCOMING GATHERING</span>
              </>
            )}
          </div>

          {/* Primary Massive Event Title with ReactBits SplitText */}
          <ViewTransition name={`event-title-${event.slug}`} share="title-morph" enter="auto" default="none">
            <h1 lang={locale === "ta" ? "ta" : "en"} className={`text-5xl sm:text-7xl lg:text-8xl font-serif text-ink-alabaster mb-4 ${locale === "ta" ? "tracking-normal leading-relaxed" : "tracking-tight leading-[1.05]"}`}>
              {still || morphed ? displayTitle : <SplitText text={displayTitle} />}
            </h1>
          </ViewTransition>

          {/* Bilingual Secondary Subheading */}
          <p lang={locale === "ta" ? "en" : "ta"} className="text-xl sm:text-2xl font-serif text-accent-bronze-dark italic leading-relaxed mb-8">
            {secondaryTitle}
          </p>

          {/* Editorial Tagline */}
          <p lang={locale === "ta" ? "ta" : "en"} className="text-lg sm:text-xl text-ink-alabaster/90 font-sans font-light max-w-3xl leading-relaxed mb-10">
            {displayTagline}
          </p>

          {/* Fast Spec Bar (Zero cards: pure typographic table layout) */}
          <div className="grid grid-cols-2 md:grid-cols-[1.4fr_1fr_1.6fr_1fr] gap-x-8 gap-y-6 pt-8 border-t border-accent-zari/30 text-xs font-sans">
            <div>
              <span className="block font-mono uppercase tracking-wider text-ink-sand mb-1">
                DATE
              </span>
              <p className="font-serif text-ink-alabaster text-lg sm:text-xl leading-snug flex items-start gap-2">
                <Calendar aria-hidden="true" className="mt-1 w-4 h-4 shrink-0 text-brand-teal-dark" />
                {event.date}
              </p>
            </div>
            <div>
              <span className="block font-mono uppercase tracking-wider text-ink-sand mb-1">
                TIME
              </span>
              <p className="font-serif text-ink-alabaster text-lg sm:text-xl leading-snug flex items-start gap-2">
                <Clock aria-hidden="true" className="mt-1 w-4 h-4 shrink-0 text-brand-teal-dark" />
                {event.time}
              </p>
            </div>
            <div>
              <span className="block font-mono uppercase tracking-wider text-ink-sand mb-1">
                LOCATION
              </span>
              <p className="font-serif text-ink-alabaster text-lg sm:text-xl leading-snug flex items-start gap-2">
                <MapPin className="w-4 h-4 text-brand-teal-dark shrink-0 mt-1" />
                <span>{event.location}</span>
              </p>
            </div>
            <div>
              <span className="block font-mono uppercase tracking-wider text-ink-sand mb-1">
                ADMISSION
              </span>
              <p className="font-serif text-ink-alabaster text-lg sm:text-xl leading-snug">{event.price}</p>
            </div>
          </div>
        </header>
      </div>

      {/* ============================================================ */}
      {/* BAND 1 · IVORY (recipe A): overview beside a white timetable  */}
      {/* ============================================================ */}
      <CulturalSection variant="ivory" aria-labelledby="dossier-overview-heading">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-20 sm:px-10 sm:py-28 md:grid-cols-12">
          <div className="space-y-6 self-start md:sticky md:top-28 md:col-span-5">
            <h2 id="dossier-overview-heading">
              <Eyebrow>Overview</Eyebrow>
            </h2>
            <p
              lang={locale === "ta" ? "ta" : "en"}
              className={`text-2xl text-ink-earth sm:text-3xl ${locale === "ta" ? "font-tamil leading-[1.7]" : "font-serif leading-snug"}`}
            >
              {displayDescription}
            </p>

            <div className="flex items-start gap-3 border-t border-border-warm pt-6">
              <Shirt className="mt-0.5 h-4 w-4 shrink-0 text-brand-purple" aria-hidden="true" />
              <div>
                <p className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-earth">Dress note</p>
                <p
                  lang={locale === "ta" ? "ta" : "en"}
                  className={`mt-1 text-sm text-ink-umber ${locale === "ta" ? "font-tamil leading-[1.6]" : "font-sans leading-relaxed"}`}
                >
                  {locale === "ta" ? event.dressCodeTa : event.dressCodeEn}
                </p>
              </div>
            </div>
          </div>

          <div className="md:col-span-7">
            <CulturalCard variant="light" topStripe="purple" className="p-6 sm:p-9">
              <h3 className="flex flex-wrap items-baseline gap-x-3 font-serif text-2xl font-normal text-ink-earth sm:text-3xl">
                Timetable
                <span lang="ta" className="font-tamil text-lg leading-[1.6] text-brand-purple">
                  நிரல்
                </span>
              </h3>

              <ol className="mt-6 border-b border-border-warm">
                {event.schedule.map((slot, idx) => (
                  <li key={idx} className="ledger-row border-t border-border-warm grid grid-cols-[6.5rem_1fr] items-baseline gap-4 py-4 sm:grid-cols-[8rem_1fr]">
                    <span className="font-sans text-sm font-semibold tabular-nums text-brand-purple">{slot.time}</span>
                    <span
                      lang={locale === "ta" ? "ta" : "en"}
                      className={`text-base text-ink-earth ${locale === "ta" ? "font-tamil leading-[1.6]" : "font-sans"}`}
                    >
                      {locale === "ta" ? slot.activityTa : slot.activityEn}
                    </span>
                  </li>
                ))}
              </ol>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <MuttramButton
                  href={event.interestFormUrl || event.ticketUrl || "https://linktr.ee/osutamilsangam"}
                  external
                  icon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
                >
                  {(event.interestFormUrl || event.ticketUrl) ? "Sign up / performance form" : "Official ticketing / RSVP"}
                </MuttramButton>
                <MuttramButton
                  variant="secondary"
                  onClick={handleDownloadIcs}
                  icon={<Download className="h-4 w-4" aria-hidden="true" />}
                >
                  {downloadFeedback ? "Calendar added ✓" : "Save to calendar (.ics)"}
                </MuttramButton>
                {event.status === "upcoming" && (
                  <Link
                    href="/dance"
                    onClick={playClick}
                    className="inline-flex min-h-12 items-center gap-1.5 px-2 font-sans text-sm font-semibold text-brand-teal hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
                  >
                    <Music2 className="h-4 w-4" aria-hidden="true" />
                    Dance with us →
                  </Link>
                )}
              </div>
              <p role="status" className="sr-only">
                {downloadFeedback ? "Event saved to your calendar file." : ""}
              </p>
            </CulturalCard>
          </div>
        </div>
      </CulturalSection>

      {/* ============================================================ */}
      {/* BAND 2 · SANDSTONE: live Google Form registration (if any)   */}
      {/* ============================================================ */}
      {hasRegistration && (
        <CulturalSection variant="sandstone" aria-labelledby="dossier-registration-heading">
          <div className="mx-auto max-w-7xl px-6 py-20 sm:px-10 sm:py-28">
            <div className="mb-10 space-y-3">
              <Eyebrow tamil="நிகழ்வுப் பதிவு">Registration</Eyebrow>
              <h2 id="dossier-registration-heading" className="font-serif text-3xl font-normal tracking-tight text-ink-earth sm:text-4xl">
                Sign up and register
              </h2>
            </div>
            <div className="max-w-4xl">
              <PathirikaiFormFrame
                titleEn="Official Sign-Up & Registration Form"
                titleTa="நிகழ்வுப் பதிவு படிவம்"
                formUrl={event.interestFormUrl!}
                embedSrc={`${event.interestFormUrl}?embedded=true`}
                minHeight="720px"
              />
            </div>
          </div>
        </CulturalSection>
      )}

      {/* ============================================================ */}
      {/* BAND 3 · ARCHIVE: alternates with the band above it          */}
      {/* ============================================================ */}
      <EventPhotoVault
        eventSlug={event.slug}
        eventTitle={event.titleEn}
        scatterPhotos={photos}
        surface={hasRegistration ? "ivory" : "sandstone"}
      />

      {/* ============================================================ */}
      {/* BAND 4 · PEACOCK: the page's single Google Photos CTA        */}
      {/* ============================================================ */}
      <VaultCta googlePhotosUrl={vaultUrl} totalPhotosCount={300} />
    </article>
  );
}

export default EventDossierView;
