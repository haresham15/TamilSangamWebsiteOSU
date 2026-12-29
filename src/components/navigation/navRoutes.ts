// src/components/navigation/navRoutes.ts
export interface NavRoute {
  href: string;
  en: string;
  ta: string;
  badge?: boolean;
  isNew?: boolean;
  isNextEvent?: boolean;
  descriptionEn?: string;
  descriptionTa?: string;
}

/**
 * Primary select important pages directly displayed in the navbar.
 * Curated and sorted strictly by necessity:
 * 1. Home - Core portal & flagship intro
 * 2. Events - Major gatherings, calendar & festivals
 * 3. About - Organization heritage, charter & constitution
 * 4. Board - Student executive leadership
 * 5. Games - Sangam Arcade (daily Sollu, Tanglish puzzles)
 * 6. Guide - Student life handbook, campus dining & survival
 * 7. Links - Linktree bio hub (GroupMe, Instagram, Spotify)
 * 8. Suggestions - Community proposals, playlist additions & feedback
 */
export const PRIMARY_NAV_ROUTES: NavRoute[] = [
  { href: "/", en: "Home", ta: "முகப்பு" },
  { href: "/events", en: "Events", ta: "நிகழ்வுகள்" },
  { href: "/about", en: "About", ta: "அறிமுகம்" },
  { href: "/board", en: "Board", ta: "அவை" },
  { href: "/games", en: "Games", ta: "விளையாட்டு", badge: true },
  { href: "/guide", en: "Guide", ta: "வழிகாட்டி" },
  { href: "/links", en: "Links", ta: "இணைப்புகள்" },
  { href: "/suggestions", en: "Suggestions", ta: "பரிந்துரைகள்" },
];

/**
 * Secondary pages accessible via route matching and sitemap.
 */
export const SECONDARY_NAV_ROUTES: NavRoute[] = [
  {
    href: "/gallery",
    en: "Gallery",
    ta: "படங்கள்",
    descriptionEn: "Photo vaults and event memories",
    descriptionTa: "புகைப்படக் காப்பகங்கள்",
  },
  {
    href: "/events",
    en: "Next Event",
    ta: "அடுத்த நிகழ்வு",
    isNextEvent: true,
    descriptionEn: "Upcoming and past campus events",
    descriptionTa: "வரவிருக்கும் மற்றும் கடந்த நிகழ்வுகள்",
  },
  {
    href: "/faq",
    en: "FAQ",
    ta: "கேள்வி-பதில்",
    descriptionEn: "Frequently asked questions",
    descriptionTa: "அடிக்கடி கேட்கப்படும் கேள்விகள்",
  },
];

/**
 * Master set of all navigable routes for route matching, active lookup, and sitemap.
 */
export const NAV_ROUTES: NavRoute[] = [
  ...PRIMARY_NAV_ROUTES,
  ...SECONDARY_NAV_ROUTES,
];

/** Extra links under the primary row in the drawer. */
export const DRAWER_EXTRA_ROUTES: NavRoute[] = [
  { href: "/events#photo-archives", en: "Gallery", ta: "படங்கள்" },
  { href: "/dance", en: "Dance", ta: "நடனம்" },
  { href: "/faq", en: "FAQ", ta: "கேள்வி-பதில்" },
];

export interface RouteLabel {
  en: string;
  ta?: string;
}

/** Pages that are not in the menu but still name themselves in the header. */
const PAGE_LABELS: Record<string, RouteLabel> = {
  "/join": { en: "Join", ta: "இணையுங்கள்" },
  "/dance": { en: "Dance", ta: "நடனம்" },
  "/privacy": { en: "Privacy" },
  "/ideas": { en: "Ideas", ta: "கருத்துகள்" },
  "/initiatives": { en: "Initiatives", ta: "முன்னெடுப்புகள்" },
  "/pillars": { en: "Pillars" },
};

const NEUTRAL_LABEL: RouteLabel = { en: "Tamil Sangam", ta: "தமிழ் சங்கம்" };

const cleanPath = (pathname: string) => pathname.replace(/\/+$/, "") || "/";

/** The menu route for a path, or null when the path has no menu entry. Never falls back to Home. */
export function getActiveRoute(pathname: string): NavRoute | null {
  const path = cleanPath(pathname);
  const exact = NAV_ROUTES.find((r) => r.href === path);
  if (exact) return exact;
  return (
    NAV_ROUTES.filter((r) => r.href !== "/" && path.startsWith(`${r.href}/`)).sort(
      (a, b) => b.href.length - a.href.length
    )[0] ?? null
  );
}

/** Header label for any path. Unknown paths get the site name. */
export function getRouteLabel(pathname: string): RouteLabel {
  const route = getActiveRoute(pathname);
  if (route) return { en: route.en, ta: route.ta };
  const path = cleanPath(pathname);
  return PAGE_LABELS[path] ?? PAGE_LABELS[`/${path.split("/")[1]}`] ?? NEUTRAL_LABEL;
}
