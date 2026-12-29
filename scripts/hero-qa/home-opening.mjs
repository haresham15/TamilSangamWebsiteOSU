// Home opening: is the kolam beside (or above) the title, does the title read, and is the lens shift gone once strands move?
//   BASE=http://127.0.0.1:3319 node scripts/hero-qa/home-opening.mjs
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:3319";
const R = 4.8, RM = 4.1, FLOOR = Number(process.env.FLOOR ?? -0.04);
const VIEWS = [[1920, 1080], [1440, 900], [1024, 768], [768, 1024], [375, 812], [844, 390]];
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
let bad = 0;
async function check([width, height]) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: width < 900 });
  await ctx.addInitScript(() => {
    localStorage.setItem("sangam_tier", "A"); localStorage.setItem("sangam_lite_mode", "false"); sessionStorage.setItem("sangam_boot_shown", "true");
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, o) { return get.call(this, t, /webgl/.test(t) ? { ...o, preserveDrawingBuffer: true } : o); };
  });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__heroCameraDiagnostic?.clip && !document.querySelector('[data-hero-poster-cover="on"]'), null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  const read = () => page.evaluate(({ r, floor }) => {
    const d = window.__heroCameraDiagnostic, P = d.clip.slice(0, 16), V = d.clip.slice(16);
    const mul = (m, v) => [0, 1, 2, 3].map((i) => m[i] * v[0] + m[i + 4] * v[1] + m[i + 8] * v[2] + m[i + 12] * v[3]);
    const at = (x, y) => { const c = mul(P, mul(V, [x, y, floor, 1])); return [(c[0] / c[3] + 1) / 2 * innerWidth, (1 - c[1] / c[3]) / 2 * innerHeight]; };
    const ring = Array.from({ length: 72 }, (_, i) => at(r * Math.cos(i / 36 * Math.PI), r * Math.sin(i / 36 * Math.PI)));
    ring.push(at(-3.8, -7.8), at(3.8, -7.8)); // the strands run on below the weave
    const el = document.querySelector("[data-home-title]"), xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]);
    const kids = [...el.querySelectorAll("p, h1 > .block")].map((k) => { const g = document.createRange(); g.selectNodeContents(k); return g.getBoundingClientRect(); });
    return { p: d.p, shift: [P[8], P[9]], centre: at(0, 0), kolam: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      title: [Math.min(...kids.map((k) => k.left)), Math.min(...kids.map((k) => k.top)), Math.max(...kids.map((k) => k.right)), Math.max(...kids.map((k) => k.bottom))],
      visible: getComputedStyle(el).visibility };
  }, { r: width < 768 ? RM : R, floor: FLOOR });
  const a = await read();
  // Lightest stone behind the title decides the contrast of the light text.
  const lum = await page.evaluate(async (b) => {
    const src = document.querySelector("#gl-root canvas"), c = Object.assign(document.createElement("canvas"), { width: 60, height: 40 }), g = c.getContext("2d");
    const k = src.width / innerWidth;
    g.drawImage(src, b[0] * k, b[1] * k, (b[2] - b[0]) * k, (b[3] - b[1]) * k, 0, 0, 60, 40);
    const shade = getComputedStyle(document.querySelector(".home-title-shade"));
    g.globalAlpha = +shade.opacity; g.fillStyle = shade.backgroundColor; g.fillRect(0, 0, 60, 40);
    const d = g.getImageData(0, 0, 60, 40).data, L = [];
    for (let i = 0; i < d.length; i += 4) { const v = [d[i], d[i + 1], d[i + 2]].map((x) => ((x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); L.push(0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]); }
    L.sort((x, y) => x - y);
    return { min: L[24], mid: L[1200], p99: L[2376] };
  }, a.title);
  const contrast = (0.92 + 0.05) / (lum.p99 + 0.05);
  const scrollTo = async (p) => { await page.evaluate((v) => { const w = document.querySelector('[data-hero-pinned="home"] [data-hero-runway]'); const y = v * (w.offsetHeight - innerHeight); (window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y)); }, p); await page.waitForTimeout(1500); };
  await scrollTo(0.14); const b = await read();
  await scrollTo(0); const c = await read();
  const n = (v) => v.map((x) => Math.round(x)).join(",");
  const split = width >= height;
  const gap = split ? a.title[0] - a.kolam[2] : a.title[1] - a.kolam[3];
  const checks = {
    "title clear of kolam": gap >= 0,
    "title in frame": a.title[0] >= 0 && a.title[2] <= width && a.title[1] >= 56 && a.title[3] <= height - (split ? 0 : 60),
    "kolam centre in frame": a.centre[0] > 0 && a.centre[0] < width && a.centre[1] > 0 && a.centre[1] < height,
    "contrast 4.5": contrast >= 4.5,
    "centred at 0.14, title gone": b.shift.every((s) => s === 0) && b.visible === "hidden",
    "restored on return": Math.abs(c.centre[0] - a.centre[0]) < 4 && c.visible === "visible",
  };
  const fails = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k);
  bad += fails.length;
  console.log(`${width}x${height} kolam ${n(a.kolam)} centre ${n(a.centre)} title ${n(a.title)} gap ${Math.round(gap)} stone ${lum.min.toFixed(3)}/${lum.mid.toFixed(3)}/${lum.p99.toFixed(3)} contrast ${contrast.toFixed(1)} p ${b.p.toFixed(2)} ${fails.length ? "FAIL " + fails.join("; ") : "ok"}`);
  await ctx.close();
}
const queue = [...VIEWS];
await Promise.all([0, 1].map(async () => { while (queue.length) { const v = queue.shift(); await check(v).catch((e) => { bad++; console.log(v.join("x"), "FAILED", e.message.slice(0, 200)); }); } }));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))]);
process.exit(bad ? 1 : 0);
