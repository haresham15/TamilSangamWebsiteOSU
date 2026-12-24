// Board fallback checks: failed GLB, reduced motion, Lite and 375px overflow.
//   BASE=http://127.0.0.1:3319 node scripts/hero-qa/board-fallbacks.mjs
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:3319";
const POSTER = "board-hero-poster";
const server = await chromium.launchServer({ args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const browser = await chromium.connect(server.wsEndpoint());
const CASES = {
  "failed GLB": { tier: "A", poster: true, block: "**/models/board/crown.glb" },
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
  page.on("request", (r) => r.url().includes("/models/board/") && models.push(r.url().split("/").pop()));
  if (c.block) await page.route(c.block, (r) => r.abort());
  await page.goto(`${BASE}/board`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(6000);
  const seen = await page.evaluate((poster) => {
    const visible = [...document.querySelectorAll("img, [style*='background-image']")].some((el) => {
      const src = `${el.currentSrc || el.src || ""}${el.style.backgroundImage}`;
      const box = el.getBoundingClientRect();
      return src.includes(poster) && box.width > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    });
    return { visible, overflow: document.documentElement.scrollWidth - innerWidth };
  }, POSTER);
  const ok = seen.visible === c.poster && seen.overflow <= 0;
  if (!ok) failed = true;
  console.log(ok ? "PASS" : "FAIL", name, JSON.stringify({ ...seen, models }));
}));
server.process().kill();
process.exit(failed ? 1 : 0);
