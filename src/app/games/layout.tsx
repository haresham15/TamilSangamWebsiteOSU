import React from "react";

// Every game (and the hub's cards) renders "today's" puzzle from getDailyDateString()
// (America/New_York). Prerendered at build time, the HTML froze the build day's puzzle and every
// visit on a later day hit a hydration mismatch (React #418) and re-rendered on the client.
// Rendering per request keeps the server's day equal to the player's day.
export const dynamic = "force-dynamic";

export default function GamesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
