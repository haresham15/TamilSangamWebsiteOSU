// Hero upgrade QA.
//   node scripts/hero-qa/upgrade.mjs shots <label> [hero ...]   stills at 0/50/100% (4 pages at a time)
//   node scripts/hero-qa/upgrade.mjs perf  <label> [hero ...]   scroll sweeps, one page at a time
// BASE defaults to http://127.0.0.1:3319. TIER=A|B|C, QUERY="&x=1", STOPS=0,25,50 override the defaults.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const [, , mode, label, ...only] = process.argv;
if (!["shots", "perf"].includes(mode) || !label) throw Error("Usage: upgrade.mjs shots|perf <label> [hero ...]");
const BASE = process.env.BASE || "http://127.0.0.1:3319";
const TIER = process.env.TIER;
const HEROES = ["home", "board", "about", "join", "events", "guide", "suggestions", "games"];
const VIEWS = { desktop: [1440, 900], mobile: [390, 844] };
const STOPS = (process.env.STOPS || "0,50,100").split(",").map(Number);
const STAGE = "[data-hero-stage], [data-hero-pinned], #board-hero-trigger, #nanban-gates-hero, #games-hero-stage, #guide-station-hero";
const heroes = only.length ? only : HEROES;
const out = `tests/artifacts/qa/hero-upgrade/${label}`;
mkdirSync(out, { recursive: true });

// A server we own, so shutdown can end its process directly. Playwright's own close/kill goes through
// taskkill, which takes 25 s to 2 min on this machine.
const server = await chromium.launchServer({ args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const browser = await chromium.connect(server.wsEndpoint());

async function open(hero, view) {
  const [width, height] = VIEWS[view];
  const mobile = view === "mobile";
  // Phones land on Tier B in production (TierProvider), so mobile is captured there.
  const tier = TIER || (mobile ? "B" : "A");
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
  await ctx.addInitScript((t) => {
    localStorage.setItem("sangam_tier", t);
    localStorage.setItem("sangam_lite_mode", String(t === "C"));
    sessionStorage.setItem("sangam_boot_shown", "true");
  }, tier);
  const page = await ctx.newPage();
  const errors = new Set();
  page.on("pageerror", (e) => errors.add(`pageerror: ${String(e).slice(0, 200)}`));
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") errors.add(`${m.type()}: ${m.text().slice(0, 200)}`);
  });
  const route = hero === "home" ? "" : hero;
  const t0 = Date.now();
  await page.goto(`${BASE}/${route}?perf=1${process.env.QUERY || ""}`, { waitUntil: "domcontentloaded" });
  if (tier !== "C") await page.waitForFunction(() => window.__heroPerf?.summary()?.callsPeak > 0, null, { timeout: 40000, polling: 100 });
  const loadMs = Date.now() - t0;
  await page.waitForTimeout(Number(process.env.SETTLE || 2500)); // the poster has to clear first
  const distance = await page.evaluate((s) => ((document.querySelector("[data-hero-runway]") ?? document.querySelector(s))?.offsetHeight ?? innerHeight) - innerHeight, STAGE);
  const gpu = await page.evaluate(() => {
    const gl = window.__r3fRenderer?.getContext();
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null;
  });
  return { ctx, page, errors, distance, loadMs, gpu };
}

/** Stop the page rendering, then give the context 2 s to close; server.kill() reaps the rest. */
async function closeQuickly(ctx) {
  await Promise.all(ctx.pages().map((p) => p.goto("about:blank").catch(() => {})));
  await Promise.race([ctx.close().catch(() => {}), new Promise((r) => setTimeout(r, 2000))]);
}

async function shots(hero, view) {
  const { ctx, page, errors, distance, loadMs, gpu } = await open(hero, view);
  const t1 = Date.now();
  try {
    for (const p of STOPS) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), (distance * p) / 100);
      await page.waitForTimeout(1300);
      await page.screenshot({ path: `${out}/${hero}-${view}-${p}.jpg`, type: "jpeg", quality: 88, scale: "css" });
    }
    return { hero, view, distance, loadMs, shotMs: Date.now() - t1, gpu, errors: [...errors] };
  } finally {
    await closeQuickly(ctx);
  }
}

/** Three 2.5 s down-and-up sweeps; the first is a warm-up and is dropped. */
async function perf(hero, view) {
  const { ctx, page, errors, distance } = await open(hero, view);
  try {
    const runs = [];
    for (let i = 0; i < 3; i++) {
      const run = await page.evaluate(async (d) => {
        const probe = window.__heroPerf;
        probe.reset();
        const begin = performance.now();
        for (;;) {
          const t = Math.min(1, ((await new Promise(requestAnimationFrame)) - begin) / 2500);
          window.scrollTo({ top: d * 0.92 * (1 - Math.abs(2 * t - 1)), behavior: "instant" });
          if (t >= 1) break;
        }
        const f = probe.samples().filter((s) => s.interval > 0);
        const iv = f.map((s) => s.interval).sort((a, b) => a - b);
        const avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
        return {
          fps: 1000 / avg(iv), p95: iv[Math.ceil(0.95 * iv.length) - 1],
          cpuMs: avg(f.map((s) => s.cpuMs)), gpuMs: avg(f.map((s) => s.gpuMs).filter(Number.isFinite)),
          calls: Math.max(...f.map((s) => s.calls)), triangles: Math.max(...f.map((s) => s.triangles)),
          quality: window.__quality?.getLevel?.(),
        };
      }, distance);
      if (i > 0) runs.push(run);
    }
    const mean = Object.fromEntries(Object.keys(runs[0]).map((k) => [k, +(runs.reduce((s, r) => s + (r[k] ?? 0), 0) / runs.length).toFixed(2)]));
    return { hero, view, ...mean, errors: [...errors] };
  } finally {
    await closeQuickly(ctx);
  }
}

const views = process.env.VIEWS ? process.env.VIEWS.split(",") : mode === "perf" ? ["desktop"] : Object.keys(VIEWS);
const jobs = heroes.flatMap((hero) => views.map((view) => [hero, view]));
const results = [];
const worker = async () => {
  for (let job; (job = jobs.shift()); ) {
    try {
      results.push(await (mode === "shots" ? shots : perf)(...job));
    } catch (e) {
      results.push({ hero: job[0], view: job[1], failed: String(e).slice(0, 300) });
      process.exitCode = 1;
    }
  }
};
// Stills may share the GPU; timings may not.
await Promise.all(Array.from({ length: mode === "shots" ? 4 : 1 }, worker));
writeFileSync(`${out}/${mode}.json`, JSON.stringify(results, null, 2));
for (const r of results) console.log(JSON.stringify(r));
const proc = server.process();
const gone = new Promise((r) => proc.once("exit", r));
proc.kill();
await gone;
process.exit();
