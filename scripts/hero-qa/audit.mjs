// Detail audit of every public page: layout shift, small text, tap areas, contrast, Tamil lang, overflow, errors.
//   BASE=http://127.0.0.1:3319 node scripts/hero-qa/audit.mjs <label> [route…]
// Full mode renders WebGL; Lite mode also sets reduced motion, scrolls the page and saves its words and headings.
// Writes $OUT/audit-<label>.json (default the OS temp folder). Exits 1 when a target is missed.
//   node scripts/hero-qa/audit.mjs --diff before.json after.json   compares words and headings per page
import { chromium } from "playwright";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [label = "run", ...rest] = process.argv.slice(2);
if (label === "--diff") {
  const [a, b] = rest.map((f) => JSON.parse(fs.readFileSync(f, "utf8")).rows.filter((r) => r.content));
  for (const x of a) {
    const y = b.find((r) => r.key === x.key);
    if (!y) { console.log(`${x.key}: missing`); continue; }
    const count = (w) => w.reduce((m, t) => m.set(t, (m.get(t) || 0) + 1), new Map());
    const [cx, cy] = [count(x.content.words), count(y.content.words)];
    const delta = (p, q) => [...p].filter(([t, n]) => n > (q.get(t) || 0)).map(([t]) => t).slice(0, 25);
    const [gone, added] = [delta(cx, cy), delta(cy, cx)];
    const heads = x.content.headings.join("|") === y.content.headings.join("|");
    if (gone.length || added.length || !heads) console.log(x.key, { gone, added, before: heads ? "same headings" : x.content.headings, after: heads ? undefined : y.content.headings });
  }
  process.exit(0);
}

const BASE = process.env.BASE || "http://127.0.0.1:3319";
const PAGES = rest.length ? rest : ["/", "/about", "/board", "/guide", "/initiatives", "/join", "/suggestions", "/events", "/events/streetside-sapad",
  "/games", "/games/sol-vettai", "/games/naanku-sorkal", "/links", "/faq", "/dance", "/privacy", "/pillars/culture-arts", "/pillars/community-brotherhood", "/pillars/impact-innovation", "/no-such-page"];
// Pages that draw a WebGL hero need time to load it; the rest settle quickly.
const HEAVY = /^\/$|^\/(about|board|guide|join|suggestions|events|games)$/;
const LIMITS = { cls: 0.05, small: 0, tap: 0, contrast: 0, lang: 0, overflow: 0, stuck: 0, errors: 0 };

const measure = () => {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const cache = new Map();
  const rgba = (c) => {
    if (!cache.has(c)) {
      ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      cache.set(c, [d[0], d[1], d[2], d[3] / 255]);
    }
    return cache.get(c);
  };
  const over = (f, b, a = f[3]) => [0, 1, 2].map((i) => f[i] * a + b[i] * (1 - a));
  const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  // Solid colour behind an element, or null when an image, canvas or gradient decides it.
  const backdrop = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (/gradient|url\((?!"data:)/.test(s.backgroundImage)) return null;
      const c = rgba(s.backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] > 0.99) return layers.reverse().reduce((b, l) => over(l, b), [255, 255, 255]);
      if (s.position === "fixed" || (s.position === "absolute" && c[3] < 0.99)) return null;
    }
    return null;
  };
  const name = (el) => `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 32)}"`;
  const out = { small: [], tap: [], contrast: [], lang: [], texts: 0, unscored: 0 };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const t = walker.currentNode, el = t.parentElement;
    if (!t.textContent.trim() || !el || seen.has(el) || el.closest("script,style,noscript,[aria-hidden=true],[inert],svg")) continue;
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    if (r.width < 3 || r.height < 3 || s.visibility === "hidden" || !el.checkVisibility()) continue;
    seen.add(el); out.texts++;
    const px = parseFloat(s.fontSize);
    if (px < 11.95) out.small.push(`${px}px ${name(el)}`);
    if (/[\u0B80-\u0BFF]/.test(t.textContent) && !el.closest('[lang="ta"]')) out.lang.push(name(el));
    let op = 1;
    for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    if (op < 0.05 || el.closest(":disabled,[aria-disabled=true]")) continue;
    const bg = backdrop(el);
    if (!bg) { out.unscored++; continue; }
    const f = rgba(s.color), fg = over(f, bg, f[3] * op), [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05), large = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (large ? 2.99 : 4.48)) out.contrast.push(`${ratio.toFixed(2)} ${name(el)}`);
  }
  for (const el of document.querySelectorAll("button,a[href],input:not([type=hidden]),select,textarea,[role=button],summary")) {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (r.width < 3 || r.height < 3 || !el.checkVisibility({ visibilityProperty: true }) || s.pointerEvents === "none" || el.closest("[inert],[aria-hidden=true]")) continue;
    if (s.display === "inline" && s.position === "static") continue; // links inside running text
    const label = el.matches("input") && el.closest("label");
    const a = getComputedStyle(el, "::after");
    const extra = a.content !== "none" && a.position === "absolute" ? parseFloat(a.height) || 0 : 0;
    const h = Math.max(r.height, extra, label ? label.getBoundingClientRect().height : 0);
    if (h < 43.5) out.tap.push(`${Math.round(h)}px ${name(el)}`);
  }
  out.overflow = Math.max(0, document.documentElement.scrollWidth - innerWidth);
  return out;
};
const content = () => {
  const root = document.querySelector("main") || document.body;
  const copy = root.cloneNode(true);
  copy.querySelectorAll("script,style,noscript").forEach((e) => e.remove());
  const w = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT), words = [];
  while (w.nextNode()) words.push(...w.currentNode.textContent.replace(/[()·❖]/g, " ").split(/\s+/).filter(Boolean));
  return { words, headings: [...copy.querySelectorAll("h1,h2,h3,h4")].map((h) => `${h.tagName} ${h.textContent.trim().replace(/\s+/g, " ").slice(0, 80)}`) };
};

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const rows = [];
async function run({ route, width, lite }) {
  const heavy = !lite && HEAVY.test(route);
  const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 812 : 900 }, hasTouch: width < 500, reducedMotion: lite ? "reduce" : "no-preference" });
  await ctx.addInitScript((lite) => {
    localStorage.setItem("sangam_tier", lite ? "C" : "A");
    localStorage.setItem("sangam_lite_mode", String(lite));
    sessionStorage.setItem("sangam_boot_shown", "true");
    window.__shifts = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => e.hadRecentInput || window.__shifts.push({
      v: e.value, t: Math.round(e.startTime), who: e.sources.slice(0, 2).map((s) => (s.node?.nodeType === 1 ? s.node : s.node?.parentElement)?.outerHTML?.slice(0, 90)) }))).observe({ type: "layout-shift", buffered: true });
  }, lite);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
  const key = `${route} ${width} ${lite ? "lite" : "full"}`;
  try {
    await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(heavy ? 4500 : 1200);
    const walk = () => page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.8) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
    if (lite) { await walk(); await page.waitForTimeout(300); }
    const m = await page.evaluate(measure);
    if (!lite) { await walk(); await page.waitForTimeout(300); }
    m.stuck = await page.evaluate(() => document.querySelectorAll('[data-reveal="wait"]').length); // reveals that never opened
    const shifts = await page.evaluate(() => window.__shifts);
    rows.push({ key, ...m, cls: shifts.reduce((s, x) => s + x.v, 0), shifts: shifts.filter((x) => x.v > 0.005), errors, content: lite && width > 500 ? await page.evaluate(content) : undefined });
  } catch (e) {
    rows.push({ key, failed: e.message.slice(0, 160) });
  }
  await ctx.close();
}
const jobs = PAGES.flatMap((route) => [1440, 375].flatMap((width) => [true, false].map((lite) => ({ route, width, lite }))));
const pool = async (list, n) => { await Promise.all(Array.from({ length: n }, async () => { while (list.length) await run(list.shift()); })); };
const started = Date.now();
await pool(jobs.filter((j) => j.lite || !HEAVY.test(j.route)), 8);
await pool(jobs.filter((j) => !j.lite && HEAVY.test(j.route)), 3); // more WebGL pages at once would starve the GPU and fake the shifts
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))]);

const srcFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? (/^(lab|debug|spike)$/.test(d.name) ? [] : srcFiles(path.join(dir, d.name))) : /\.tsx?$/.test(d.name) ? [path.join(dir, d.name)] : []);
const transitionAll = srcFiles("src").reduce((n, f) => n + fs.readFileSync(f, "utf8").split("\n").filter((l) => /\btransition-all\b/.test(l)).length, 0);

const val = (r, k) => (Array.isArray(r[k]) ? r[k].length : r[k]);
let missed = transitionAll > 0;
rows.sort((a, b) => a.key.localeCompare(b.key));
console.log("page".padEnd(38), ...Object.keys(LIMITS).map((k) => k.padStart(9)));
for (const r of rows) {
  if (r.failed) { missed = true; console.log(r.key.padEnd(38), "FAILED", r.failed); continue; }
  const cells = Object.entries(LIMITS).map(([k, lim]) => { const v = val(r, k), bad = v > lim; missed ||= bad; return `${k === "cls" ? v.toFixed(3) : v}${bad ? "*" : ""}`.padStart(9); });
  console.log(r.key.padEnd(38), ...cells);
}
const out = path.join(process.env.OUT || os.tmpdir(), `audit-${label}.json`);
fs.writeFileSync(out, JSON.stringify({ transitionAll, rows }, null, 1));
console.log(`transition-all lines: ${transitionAll}. ${Math.round((Date.now() - started) / 1000)} s. ${out}`);
process.exit(missed ? 1 : 0);
