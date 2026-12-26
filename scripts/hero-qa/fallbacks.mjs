// Hero fallback checks: failed GLB, reduced motion, Lite and 375px overflow.
//   BASE=http://127.0.0.1:3319 node scripts/hero-qa/fallbacks.mjs board
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:3319";
const HEROES = {
  board: { route: "/board", poster: "board-hero-poster", model: "board/crown.glb" },
  events: { route: "/events", poster: "events-hero-poster", model: "events/coin.glb" },
  guide: { route: "/guide", poster: "guide-hero-poster", model: "guide/window.glb" },
  home: { route: "/", poster: "home-hero-poster", model: "home/letter.glb" },
  join: { route: "/join", poster: "join-hero-poster", model: "join/gate.glb" },
  games: { route: "/games", poster: "establishing", model: "games/hand-grip.glb" },
  "games-props": { route: "/games", poster: "establishing", model: "games/props.glb" },
  suggestions: { route: "/suggestions", selector: 'svg[viewBox="0 0 1000 700"]', model: "suggestions/desk.glb" },
  about: { route: "/about", poster: "about-hero-poster", model: "about/gateway.glb" },
};
const hero = HEROES[process.argv[2]];
const server = await chromium.launchServer({ args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const browser = await chromium.connect(server.wsEndpoint());
const CASES = {
  "failed GLB": { tier: "A", poster: true, block: `**/models/${hero.model}` },
  "reduced motion": { tier: "A", poster: true, context: { reducedMotion: "reduce" } },
  lite: { tier: "C", poster: true },
  "375px": { tier: "B", poster: false, context: { viewport: { width: 375, height: 667 }, hasTouch: true } },
};
let failed = false;
await Promise.all(Object.entries(CASES).map(async ([name, c]) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...c.context });
  await ctx.addInitScript((tier) => {
    localStorage.setItem("sangam_tier", tier);
    localStorage.setItem("sangam_lite_mode", String(tier === "C"));
    sessionStorage.setItem("sangam_boot_shown", "true");
  }, c.tier);
  const page = await ctx.newPage();
  const models = [];
  page.on("request", (r) => r.url().includes("/models/") && models.push(r.url().split("/").pop()));
  // Cases that draw the scene are judged only once its model has been asked for.
  const asked = c.tier !== "C" && !c.context?.reducedMotion ? page.waitForRequest((r) => r.url().includes(hero.model), { timeout: 40000 }) : null;
  if (c.block) await page.route(c.block, (r) => r.abort());
  await page.goto(BASE + hero.route, { waitUntil: "domcontentloaded" });
  if (asked) await asked;
  // Heroes that load behind a poster cover get time to lift it.
  const lifted = () => page.waitForFunction((p) => performance.now() > 4000 && ![...document.images].some((i) => i.currentSrc.includes(p) && i.checkVisibility({ opacityProperty: true })), hero.poster, { timeout: 40000 }).catch(() => {});
  if (!c.poster) await lifted();
  // A busy machine can take longer than any fixed wait to show the still.
  if (c.poster) await page.waitForFunction(({ poster, selector }) => [...document.querySelectorAll(selector ?? "img, [style*='background-image']")].some((el) => (selector || `${el.currentSrc || el.src || ""}${el.style.backgroundImage}`.includes(poster)) && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })), hero, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(5000);
  if (!c.poster) await lifted(); // the still may not have been in the page yet the first time
  const seen = await page.evaluate(({ poster, selector }) => {
    const visible = [...document.querySelectorAll(selector ?? "img, [style*='background-image']")].some((el) => {
      const src = `${el.currentSrc || el.src || ""}${el.style.backgroundImage}`;
      const box = el.getBoundingClientRect();
      return (selector || src.includes(poster)) && box.width > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    });
    return { visible, overflow: document.documentElement.scrollWidth - innerWidth };
  }, hero);
  const ok = seen.visible === c.poster && seen.overflow <= 0;
  if (!ok) failed = true;
  console.log(ok ? "PASS" : "FAIL", name, JSON.stringify({ ...seen, models }));
}));
server.process().kill();
process.exit(failed ? 1 : 0);
