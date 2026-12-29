import type { Ref } from "react";

/**
 * The Home hero's title: right half of the stage in landscape, below the kolam in portrait.
 * Plain server-rendered text, so it is there in every render mode and while the scene loads.
 * The page timeline fades the outer element with scroll; the name rises line by line out of a mask, once (CSS only).
 */
export function HomeHeroTitle({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      data-home-title
      className="pointer-events-none absolute z-10 select-none portrait:inset-x-6 portrait:top-[62%] landscape:left-[59%] landscape:right-[4%] landscape:top-1/2 landscape:-translate-y-1/2"
    >
      <div aria-hidden="true" className="home-title-shade" />
      <div className="home-title-rise relative flex flex-col items-start gap-3 text-ink-alabaster sm:gap-5">
        <p className="font-mono text-xs uppercase leading-relaxed tracking-[0.2em] sm:text-sm">The Ohio State University</p>
        <h1 className="font-serif text-[clamp(2.5rem,5.4vw,6rem)] font-normal leading-[1.04] tracking-tight portrait:text-[clamp(2.5rem,9vw,5rem)]">
          <span className="headline-rise"><span>Tamil Sangam</span></span> <span className="headline-rise"><span>at OSU</span></span>
          <span className="sr-only">
            {" "}
            (<span lang="ta">ஓஹியோ மாநிலப் பல்கலைக்கழகத் தமிழ்ச் சங்கம்</span>), Official Tamil Student Organization at The Ohio State University
          </span>
        </h1>
        <p className="mt-1 font-mono text-xs uppercase leading-relaxed tracking-[0.16em] sm:mt-3 sm:text-sm">
          Scroll to enter ·{" "}
          <span lang="ta" className="font-tamil normal-case tracking-normal">
            கீழே உருட்டவும்
          </span>{" "}
          <span aria-hidden="true">↓</span>
        </p>
      </div>
    </div>
  );
}
