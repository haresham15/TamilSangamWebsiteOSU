// First-visit freezes: opens each hero with a cold browser, scrolls it from the moment the page shows,
// and lists every frame over 150 ms, how many shader programs were built, and what the CPU was doing.
//   BASE=http://127.0.0.1:3319 node scripts/hero-qa/freeze.mjs [hero ...]      PROFILE=1 adds the hot functions
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:3319";
const heroes = process.argv.length > 2 ? process.argv.slice(2) : ["home", "board", "about", "join", "events", "guide", "suggestions", "games"];
const SECONDS = Number(process.env.SECONDS || 11);
for (const hero of heroes) {
  const server = await chromium.launchServer({ args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11", "--disable-gpu-shader-disk-cache"] });
  const browser = await chromium.connect(server.wsEndpoint());
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (!/X4122/.test(m.text()) && (m.type() === "error" || /useWarmup|warm-up|THREE\.WebGLProgram/.test(m.text()))) errors.push(m.text().slice(0, 160)); });
  await page.addInitScript(() => {
    localStorage.setItem("sangam_tier", "A");
    localStorage.setItem("sangam_lite_mode", "false");
    sessionStorage.setItem("sangam_boot_shown", "true");
    window.__links = [];
    window.__slow = [];
    const link = WebGL2RenderingContext.prototype.linkProgram;
    WebGL2RenderingContext.prototype.linkProgram = function (p) { window.__links.push(Math.round(performance.now())); return link.call(this, p); };
    let last = performance.now();
    const tick = () => { const now = performance.now(); if (now - last > 150) window.__slow.push([Math.round(last), Math.round(now - last)]); last = now; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  const cdp = await page.context().newCDPSession(page);
  if (process.env.PROFILE) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 1000 }); await cdp.send("Profiler.start"); }
  await page.goto(`${BASE}/${hero === "home" ? "" : hero}`, { waitUntil: "domcontentloaded" });
  const out = await page.evaluate(async (seconds) => {
    const stage = () => [...document.querySelectorAll("main *")].find((e) => getComputedStyle(e).position === "sticky" && e.offsetHeight > innerHeight * 0.8);
    const began = performance.now();
    let el = null, cover = 0;
    while (performance.now() - began < seconds * 1000) {
      await new Promise(requestAnimationFrame);
      el ??= stage();
      if (document.querySelector("[data-hero-poster-cover='on']")) cover = performance.now();
      const t = performance.now() - began;
      if (el && t > 1500) scrollTo({ top: ((document.querySelector("[data-hero-runway]") ?? el.parentElement).offsetHeight - innerHeight) * 0.9 * (0.5 - 0.5 * Math.cos((t - 1500) / 1200)), behavior: "instant" });
    }
    return { slow: window.__slow, links: window.__links, cover: Math.round(cover) };
  }, SECONDS);
  const bursts = {};
  for (const t of out.links) { const k = (Math.floor(t / 500) * 0.5).toFixed(1); bursts[k] = (bursts[k] || 0) + 1; }
  console.log(`${hero.padEnd(12)} worst ${Math.max(0, ...out.slow.map((s) => s[1]))} ms | slow [at, ms] ${JSON.stringify(out.slow)} | programs ${out.links.length} by second ${JSON.stringify(bursts)}${out.cover ? ` | poster until ${out.cover}` : ""}${errors.length ? ` | ERRORS ${errors.slice(0, 3).join(" ; ")}` : ""}`);
  if (process.env.PROFILE) {
    const { profile } = await cdp.send("Profiler.stop");
    const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
    const self = new Map();
    profile.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + profile.timeDeltas[i]));
    const by = {};
    for (const [id, us] of self) { const f = nodes.get(id).callFrame; const k = `${f.functionName || "(anon)"} ${f.url.split("/").pop().slice(0, 18)}:${f.lineNumber}:${f.columnNumber}`; by[k] = (by[k] || 0) + us / 1000; }
    for (const [k, ms] of Object.entries(by).sort((a, b) => b[1] - a[1]).filter(([k]) => !/^\((idle|program|garbage)/.test(k)).slice(0, 14)) console.log("   ", Math.round(ms), "ms", k);
  }
  server.process().kill();
}
process.exit(0);
