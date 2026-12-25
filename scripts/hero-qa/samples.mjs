// Averages the live canvas into a 16 x 9 grid at several scroll points: colour balance and
// brightness as numbers, no screenshots. Also counts brightness swings for the flash limit.
//   node scripts/hero-qa/samples.mjs <route> [p,p,...] [width] [height]
// Env: BASE (default http://localhost:3000), SEL = hero scroll element (default: whole first stage).
import { chromium } from "playwright";
const [route, stops = "0,0.3,0.6,0.8,1", w = "1440", h = "900"] = process.argv.slice(2);
const BASE = process.env.BASE || "http://localhost:3000";
const browser = await chromium.launch({ args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const page = await (await browser.newContext({ viewport: { width: +w, height: +h } })).newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
await page.addInitScript(() => {
  // Only in this test page: keep the frame readable after it has been presented.
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, o) {
    return get.call(this, type, /webgl/.test(type) ? { ...o, preserveDrawingBuffer: true } : o);
  };
  localStorage.setItem("sangam_tier", "A");
  localStorage.setItem("sangam_lite_mode", "false");
  sessionStorage.setItem("sangam_boot_shown", "true");
});
await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
await page.waitForSelector("canvas", { timeout: 40000 });
await page.waitForTimeout(12000);
const grid = () =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const src = window.__r3fRenderer.domElement;
    const c = Object.assign(document.createElement("canvas"), { width: 16, height: 9 });
    const g = c.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingQuality = "high";
    g.drawImage(src, 0, 0, 16, 9);
    done([...g.getImageData(0, 0, 16, 9).data]);
  }))));
const runway = await page.evaluate((sel) => {
  // The hero's scroll length: its tallest sticky/pinned ancestor, less one screen.
  const el = sel ? document.querySelector(sel) : null;
  return el ? el.getBoundingClientRect().height - innerHeight : 0;
}, process.env.SEL || "");
const at = async (p) => {
  if (runway > 0) await page.evaluate((y) => window.scrollTo(0, y), p * runway);
  else await page.evaluate((v) => window.__eventsHero?.setProgress(v), p);
  await page.waitForTimeout(2500);
};
for (const p of stops.split(",").map(Number)) {
  await at(p);
  const d = await grid();
  const sum = [0, 0, 0];
  let cold = 0;
  const rows = [];
  for (let y = 0; y < 9; y++) {
    let row = "";
    for (let x = 0; x < 16; x++) {
      const i = (y * 16 + x) * 4;
      for (let k = 0; k < 3; k++) sum[k] += d[i + k] / 144;
      if (d[i + 2] > d[i] + 4) cold++;
      row += [0, 1, 2].map((k) => Math.min(15, d[i + k] >> 4).toString(16)).join("") + " ";
    }
    rows.push(row);
  }
  console.log(`p=${p} mean rgb ${sum.map((v) => v.toFixed(0)).join(",")} cold cells ${cold}/144`);
  if (process.env.GRID) console.log(rows.join("\n"));
}
// Ten seconds of whole-frame brightness at the climax: opposing swings above 10% (WCAG 2.3.1).
await at(Number(process.env.FLASH_AT ?? 0.82));
const lum = await page.evaluate(() => new Promise((done) => {
  const src = window.__r3fRenderer.domElement;
  const c = Object.assign(document.createElement("canvas"), { width: 4, height: 4 });
  const g = c.getContext("2d", { willReadFrequently: true });
  const out = [], t0 = performance.now();
  const step = () => {
    g.drawImage(src, 0, 0, 4, 4);
    const d = g.getImageData(0, 0, 4, 4).data;
    let s = 0;
    for (let i = 0; i < d.length; i += 4) s += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 16 / 255;
    out.push(s);
    performance.now() - t0 < 10000 ? requestAnimationFrame(step) : done(out);
  };
  requestAnimationFrame(step);
}));
let swings = 0, ref = lum[0], dir = 0;
for (const v of lum) {
  if (Math.abs(v - ref) >= 0.1) { const s = Math.sign(v - ref); if (s !== dir) swings++; dir = s; ref = v; }
  else if (dir && Math.sign(v - ref) === dir) ref = v;
}
console.log(`brightness ${Math.min(...lum).toFixed(3)}-${Math.max(...lum).toFixed(3)} over 10 s, ${swings} swings over 10%`);
console.log("errors:", errors.length ? [...new Set(errors)].join("\n") : "none");
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 4000))]);
process.exit(0);
