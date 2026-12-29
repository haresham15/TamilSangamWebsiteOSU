// BASE=http://127.0.0.1:3319 node scripts/hero-qa/thirai.mjs before [home ...]
import { chromium } from "playwright";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const [, , phase, ...only] = process.argv;
if (!["before", "after"].includes(phase)) throw Error("Specify before or after");
const heroes = {
  home: [15, 35, 65, 85], board: [30, 65, 85], about: [20, 45, 70, 85],
  join: [35, 65, 85, 95], events: [30, 55, 80, 95],
  guide: [15, 35, 65, 85], suggestions: [20, 35, 65, 85], games: [20, 45, 70, 85, 95],
};
const views = { desktop: [1440, 900], tablet: [768, 1024], mobile: [375, 812] };
const browser = await chromium.launch({ args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });

async function measure(page, cdp, distance) {
  const script = async () => (await cdp.send("Performance.getMetrics")).metrics.find(m => m.name === "ScriptDuration").value;
  const start = await script();
  const sample = await page.evaluate(async distance => {
    const probe = window.__heroPerf;
    probe.reset();
    const begin = performance.now();
    for (;;) {
      const t = Math.min(1, (await new Promise(requestAnimationFrame) - begin) / 3000);
      window.scrollTo({ top: distance * 0.92 * (1 - Math.abs(2 * t - 1)), behavior: "instant" });
      if (t >= 1) break;
    }
    const frames = probe.samples().filter(f => f.interval > 0);
    if (!frames.length) throw Error("No rendered frames");
    const sorted = frames.map(f => f.interval).sort((a,b) => a-b);
    const pct = p => sorted[Math.ceil(p * sorted.length) - 1];
    const avg = a => a.reduce((sum,n) => sum+n, 0) / a.length;
    const gl = window.__r3fRenderer;
    return { frames: frames.length, fps: 1000 / avg(sorted), low1: 1000 / avg(sorted.slice(-Math.ceil(sorted.length / 100))),
      median: pct(.5), p95: pct(.95), p99: pct(.99), cpuMs: avg(frames.map(f => f.cpuMs)),
      gpuMs: avg(frames.map(f => f.gpuMs).filter(Number.isFinite)), calls: avg(frames.map(f => f.calls)),
      triangles: Math.max(...frames.map(f => f.triangles)), textureMB: probe.summary().textureMbEstimate,
      ...gl.info.memory, programs: gl.info.programs.length };
  }, distance);
  return { ...sample, scriptMs: 1000 * (await script() - start) };
}

async function capture(hero, view, tier, grade) {
  const tag = [view, tier, grade].join("-");
  const dir = `tests/artifacts/qa/thirai/${phase}/${hero}/${tag}`;
  const output = dir + "/report.json";
  const remeasure = process.env.REMEASURE === "1";
  if (process.env.VARIANT && !tag.match(process.env.VARIANT)) return;
  if (remeasure ? !existsSync(output) || tier === "C" || grade !== "grade" : existsSync(output)) return;
  mkdirSync(dir, { recursive: true });
  const [width, height] = views[view];
  const viewport = { width, height };
  const live = tier !== "C";
  const record = !remeasure && tag === "desktop-A-grade";
  const ctx = await browser.newContext({ viewport, hasTouch: view !== "desktop",
    recordVideo: record ? { dir, size: viewport } : undefined });
  try {
    await ctx.addInitScript(t => {
      localStorage.setItem("sangam_tier", t);
      localStorage.setItem("sangam_lite_mode", String(t === "C"));
      sessionStorage.setItem("sangam_boot_shown", "true");
      window.vitals = { cls: 0 };
      new PerformanceObserver(l => { window.vitals.lcp = l.getEntries().at(-1).startTime; })
        .observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.vitals.cls += e.value; })
        .observe({ type: "layout-shift", buffered: true });
    }, tier);
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Performance.enable");
    const errors = new Set();
    let externalGlyphs = false;
    page.on("request", req => { if (req.url().includes("unicode-font-resolver")) externalGlyphs = true; });
    page.on("pageerror", e => errors.add(e.name));
    page.on("console", m => { if (m.type() === "error") errors.add(m.text().split(":")[0].slice(0, 80)); });
    const route = hero === "home" ? "" : hero;
    await page.goto(`${process.env.BASE || "http://127.0.0.1:3319"}/${route}?perf=1&grade=${grade === "grade" ? 1 : 0}`, { waitUntil: "domcontentloaded" });
    if (live) await page.waitForFunction(() => window.__heroPerf?.summary()?.callsPeak > 0, null, { timeout: 45000, polling: 100 });
    const firstDraw = await page.evaluate(() => performance.now());
    await page.waitForTimeout(live ? 2600 : 1100);
    const stats = await page.evaluate(() => {
      const stage = document.querySelector("[data-hero-runway]") ?? document.querySelector("[data-hero-stage], [data-hero-pinned], #board-hero-trigger, #nanban-gates-hero, #games-hero-stage, #guide-station-hero");
      const gl = window.__r3fRenderer;
      return { ...window.vitals, distance: stage?.offsetHeight - innerHeight, overflow: document.documentElement.scrollWidth - innerWidth,
        transferBytes: performance.getEntriesByType("resource").reduce((n,e) => n + e.transferSize, 0),
        renderer: !!gl, tier: localStorage.getItem("sangam_tier") };
    });
    if (live !== stats.renderer || (live && !(stats.distance > 0)) || stats.overflow > 0) throw Error(JSON.stringify(stats));
    if (live && !await page.evaluate(() => window.__heroPerf.samples().filter(f => f.calls > 0).length >= 2)) {
      throw Error("Only the initial frame rendered");
    }
    if (hero === "join" && phase === "after" && externalGlyphs) throw Error("Join requested remote glyphs");
    const stops = live ? [0,10,25,40,50,60,75,90,100,...heroes[hero]].sort((a,b) => a-b) : [0];
    for (const reverse of remeasure ? [] : live ? [false,true] : [false]) {
      for (const p of reverse ? [...stops].reverse() : stops) {
        await page.evaluate(top => window.scrollTo({ top, behavior: "instant" }), stats.distance * p / 100);
        await page.waitForTimeout(live ? 380 : 0);
        await page.screenshot({ path: dir + "/" + (reverse ? "reverse-" : "") + p + ".png", scale: "css" });
      }
    }
    const runs = [];
    if (live && grade === "grade") {
      if (remeasure) await measure(page, cdp, stats.distance);
      for (let i = 0; i < 5; i++) runs.push(await measure(page, cdp, stats.distance));
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(1000);
      stats.offscreenFrames = await page.evaluate(async () => {
        window.__heroPerf.reset();
        await new Promise(resolve => setTimeout(resolve, 500));
        return window.__heroPerf.samples().filter(f => f.calls > 0).length;
      });
      if (stats.offscreenFrames) throw Error(`${stats.offscreenFrames} frames drawn offscreen`);
    }
    if (record) {
      const video = page.video();
      await page.close();
      await video.saveAs(dir + "/scroll.webm");
      await video.delete();
    }
    const report = { ...stats, firstDraw: live ? firstDraw : null, runs, errors: [...errors] };
    if (remeasure) {
      const original = JSON.parse(readFileSync(output, "utf8"));
      report.captureRuns = original.captureRuns ?? original.runs;
    }
    writeFileSync(output, JSON.stringify(report, null, 2));
    console.log(hero, tag, stats.distance, runs[0]?.fps, errors.size);
  } finally {
    await ctx.close();
  }
}

for (const [view] of Object.entries(views)) {
  for (const variant of ["A-grade","B-grade","C-grade","A-nograde","B-nograde"]) {
    for (const hero of only.length ? only : Object.keys(heroes)) {
      try { await capture(hero, view, ...variant.split("-")); }
      catch (e) { console.error(hero, view, variant, e.message); process.exitCode = 1; }
    }
  }
}
await browser.close();
