import type { Metadata } from "next";
import { SITE_CONFIG } from "@/data/siteConfig";

/**
 * Single Source of Truth (SSOT) for SEO, Canonical URLs, and OpenGraph configuration
 * across OSU Tamil Sangam (The Ohio State University).
 */

const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
  "https://tamil-sangam-website-osu.vercel.app";

export const SITE_URL = rawSiteUrl.replace(/\/$/, "");

export const SEO_ENTITY = {
  name: "OSU Tamil Sangam",
  legalName: "Tamil Sangam at The Ohio State University",
  tamilName: "ஓஹியோ மாநிலப் பல்கலைக்கழகத் தமிழ்ச் சங்கம்",
  alternateNames: [
    "Tamil Sangam at Ohio State",
    "Ohio State Tamil Sangam",
    "The Ohio State University Tamil Sangam",
    "OSU TS",
    "ஓஹியோ மாநிலப் பல்கலைக்கழகம் தமிழ் சங்கம்",
    "Tamil Sangam at OSU",
    "Tamil Sangam Ohio State University",
    "Tamil Student Association OSU",
    "ஓஹியோ பல்கலைக்கழக தமிழ் சங்கம்",
    "TS",
  ],
  email: "osutamilsangam@gmail.com",
  contactEmail: "osutamilsangam@gmail.com",
  location: "The Ohio State University, Columbus, OH 43210, United States",
  parentOrganization: {
    name: "The Ohio State University",
    url: "https://www.osu.edu",
    sameAs: [
      "https://en.wikipedia.org/wiki/Ohio_State_University",
      "https://www.wikidata.org/wiki/Q309331",
    ],
  },
  address: {
    streetAddress: "1739 N High St, Ohio Union",
    addressLocality: "Columbus",
    addressRegion: "OH",
    postalCode: "43210",
    addressCountry: "US",
  },
  geo: {
    latitude: 40.0067,
    longitude: -83.0305,
  },
  areaServed: ["The Ohio State University", "Columbus, Ohio"],
  languages: ["en", "ta"],
  memberOf: "Ohio State Student Activities",
  socials: [
    SITE_CONFIG.instagramUrl,
    "https://www.tiktok.com/@osutamilsangam",
    SITE_CONFIG.groupMeUrl,
    "https://activities.osu.edu/involvement/student_organizations/find_a_student_org/?i=Tamil+Sangam",
    "https://github.com/haresham15/TamilSangamWebsiteOSU",
  ],
};

export const DEFAULT_KEYWORDS = [
  "OSU Tamil Sangam",
  "Tamil Sangam at Ohio State",
  "Ohio State Tamil Sangam",
  "The Ohio State University Tamil Sangam",
  "OSU TS",
  "Tamil Sangam at OSU",
  "Tamil Sangam Ohio State University",
  "Tamil student organization OSU",
  "Ohio State Indian student organization",
  "Ohio State South Asian student organizations",
  "Columbus Tamil community",
  "Columbus Tamil events",
  "Columbus Indian grocery stores",
  "Indian restaurants near OSU",
  "Tamil word games",
  "Tamil Wordle Solla",
  "Tamil Connections Thodarpu",
  "Diwali Ohio State University",
  "Pongal celebration OSU",
  "The Ohio State University",
  "Columbus Ohio",
  "Aatam Paatam Kondatam",
  "ஓஹியோ மாநிலப் பல்கலைக்கழகம் தமிழ் சங்கம்",
  "ஓஹியோ மாநிலப் பல்கலைக்கழகத் தமிழ்ச் சங்கம்",
];

export const DEFAULT_ROBOTS: NonNullable<Metadata["robots"]> = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-video-preview": -1,
    "max-image-preview": "large",
    "max-snippet": -1,
  },
};

export function constructCanonical(path: string = ""): string {
  if (!path || path === "/") return SITE_URL;
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${cleanPath}`;
}

export function constructAlternates(path: string = "") {
  const canonical = constructCanonical(path);
  return {
    canonical,
  };
}

export interface BuildMetadataOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string;
  imageAlt?: string;
  type?: "website" | "article" | "profile";
  noIndex?: boolean;
}

/**
 * Standardized Metadata generator for all App Router pages.
 * Enforces canonical URL, 145-160 char description, OpenGraph, Twitter Cards, and Googlebot directives.
 */
export function buildMetadata({
  title,
  description,
  path,
  keywords,
  image,
  imageAlt,
  type = "website",
  noIndex = false,
}: BuildMetadataOptions): Metadata {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const canonical = `${SITE_URL}${cleanPath === "/" ? "" : cleanPath}`;
  const ogImage = image || `${SITE_URL}/opengraph-image`;
  const ogAlt = imageAlt || `${title} | OSU Tamil Sangam — Ohio State University`;

  return {
    title,
    description,
    keywords: keywords || DEFAULT_KEYWORDS,
    applicationName: SEO_ENTITY.name,
    category: "Student Organization",
    creator: "OSU Tamil Sangam Executive Board",
    publisher: "The Ohio State University Tamil Sangam",
    alternates: {
      canonical,
    },
    robots: {
      index: !noIndex,
      follow: true,
      googleBot: {
        index: !noIndex,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SEO_ENTITY.name,
      locale: "en_US",
      alternateLocale: ["ta_IN"],
      type,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: ogAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      site: "@tamilsangam.osu",
      creator: "@tamilsangam.osu",
      images: [ogImage],
    },
  };
}

// Backward-compatible alias
export const buildRouteMetadata = buildMetadata;

export const ROUTE_METADATA = {
  home: {
    title: "OSU Tamil Sangam | Student-Led Tamil Organization at Ohio State",
    description:
      "A student-run community at Ohio State for Tamil food, music, festivals, and good company. Open to everyone, free to join, no Tamil required.",
    path: "/",
  },
  events: {
    title: "Events & Campus Nights | OSU Tamil Sangam",
    description:
      "Explore Tamil and South Asian events at Ohio State: Diwali, Pongal, murder mystery nights, dance showcases, and South Oval picnics in Columbus.",
    path: "/events",
  },
  about: {
    title: "About Us | OSU Tamil Sangam",
    description:
      "Learn about OSU Tamil Sangam's story since 2021 and how we bring Tamil food, music, and student community to Ohio State.",
    path: "/about",
  },
  board: {
    title: "Executive Board 2026-2027 | OSU Tamil Sangam",
    description:
      "Meet the student executive board officers leading OSU Tamil Sangam at The Ohio State University in Columbus, Ohio.",
    path: "/board",
  },
  gallery: {
    title: "Photo Vault & Past Events | OSU Tamil Sangam",
    description:
      "Browse photos from OSU Tamil Sangam events, dance performances, Diwali, picnics, and campus nights at Ohio State.",
    path: "/gallery",
  },
  games: {
    title: "Sangam Arcade: Tamil Wordle & Puzzle Games | OSU TS",
    description:
      "Play daily Tamil word games: Solla (Tamil Wordle) and Thodarpu (Tamil Connections) with streak tracking, Tanglish clues, and shareable puzzle cards.",
    path: "/games",
  },
  guide: {
    title: "Columbus Tamil Survival Guide & FAQs | OSU Tamil Sangam",
    description:
      "Upperclassman tips for Indian & South Asian students at Ohio State: Indian grocery stores in Columbus, Tamil restaurants near campus, housing, and FAQs.",
    path: "/guide",
  },
  dance: {
    title: "Dance Team & Performances | OSU Tamil Sangam",
    description:
      "Dance with OSU Tamil Sangam: Kuthu, Gaana, classical, and Kollywood sets at Ohio State. See the Diwali 2026 recap and tell us if you want to perform next semester.",
    path: "/dance",
  },
  ideas: {
    title: "Suggest an Event & Collaborative Playlist | OSU Tamil Sangam",
    description:
      "Submit event ideas, music jam requests, and add tracks to the OSU Tamil Spotify playlist with the Executive Board.",
    path: "/ideas",
  },
  suggestions: {
    title: "Ideas & Suggestions | OSU Tamil Sangam",
    description:
      "Submit event ideas, community suggestions, and add songs to the OSU Tamil playlist.",
    path: "/suggestions",
  },
  join: {
    title: "Join OSU Tamil Sangam | Free Membership",
    description:
      "Join Tamil Sangam at The Ohio State University. Free, no dues, no Tamil required, and open to all majors.",
    path: "/join",
  },
  initiatives: {
    title: "What We Do & The Three Pillars | OSU Tamil Sangam",
    description:
      "Discover the three pillars of OSU Tamil Sangam: Culture & Arts, Food & Hangouts, and Mentorship & Service at Ohio State.",
    path: "/initiatives",
  },
  links: {
    title: "Quick Links & Socials | OSU Tamil Sangam",
    description:
      "All links for OSU Tamil Sangam: student GroupMe chat, Instagram @tamilsangam.osu, TikTok, event sign-ups, photo albums, and campus resources.",
    path: "/links",
  },
  privacy: {
    title: "Privacy Policy | OSU Tamil Sangam",
    description:
      "What OSU Tamil Sangam collects through its join form, newsletter, suggestions, games, and Ask Nanba chat, where it goes, and how to have it deleted.",
    path: "/privacy",
  },
  faq: {
    title: "Frequently Asked Questions | OSU Tamil Sangam",
    description:
      "Get answers to top questions about OSU Tamil Sangam: free membership, meeting times, zero dues, language prerequisites, and how to get involved at Ohio State.",
    path: "/faq",
  },
} as const;
