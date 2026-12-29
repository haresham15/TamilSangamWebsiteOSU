// Contrast of the Events headline over the live scene, with the page's own vignette and scrim applied.
// Prints the worst and the 10th-percentile ratio per scroll point. No screenshots.
//   BASE=http://localhost:3000 node scripts/hero-qa/contrast.mjs
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://localhost:3000";
const browser = await chromium.launch({ args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
for (const [width, height] of [[1440, 900], [375, 812]]) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  await page.addInitScript(() => {
    localStorage.setItem("sangam_tier", "A");
    localStorage.setItem("sangam_lite_mode", "false");
    sessionStorage.setItem("sangam_boot_shown", "true");
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, o) {
      return get.call(this, t, /webgl/.test(t) ? { ...o, preserveDrawingBuffer: true } : o);
    };
  });
  await page.goto(`${BASE}/events`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("canvas");
  await page.waitForTimeout(9000);
  for (const p of [0.02, 0.2, 0.4, 0.55]) {
    await page.evaluate((f) => {
      const stage = [...document.querySelectorAll("main *")].find((e) => getComputedStyle(e).position === "sticky" && e.offsetHeight > innerHeight * 0.8);
      scrollTo({ top: f * ((document.querySelector("[data-hero-runway]") ?? stage.parentElement).offsetHeight - innerHeight), behavior: "instant" });
    }, p);
    await page.waitForTimeout(2200);
    const rows = await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
      const lin = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const src = window.__r3fRenderer.domElement;
      const k = src.width / innerWidth;
      const texts = [...document.querySelectorAll("a[href='#gatherings-river'], [role='heading']")].filter((e) => /celebration|Explore the/.test(e.textContent));
      const num = (s) => s.match(/[\d.]+/g).map(Number);
      done(texts.map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const ratios = [];
        const [tr, tg, tb] = num(getComputedStyle(el).color);
        const Lt = L(tr, tg, tb);
        let opacity = 1;
        for (let e = el; e; e = e.parentElement) opacity *= +getComputedStyle(e).opacity;
        for (const r of range.getClientRects()) {
          const c = Object.assign(document.createElement("canvas"), { width: 24, height: 6 });
          const g = c.getContext("2d", { willReadFrequently: true });
          g.drawImage(src, r.left * k, r.top * k, r.width * k, r.height * k, 0, 0, 24, 6);
          // The overlays, as painted by the page.
          for (const o of document.querySelectorAll("[data-hero-shade]")) {
            const b = o.getBoundingClientRect();
            const at = (x, y) => {
              const X = r.left + ((x + 0.5) / 24) * r.width - b.left, Y = r.top + ((y + 0.5) / 6) * r.height - b.top;
              const d = Math.hypot(X - b.width / 2, Y - b.height / 2) / Math.hypot(b.width / 2, b.height / 2);
              const vignette = o.dataset.heroShade ? 0 : 0.76 * Math.min(1, Math.max(0, (d - 0.4) / 0.6));
              const s = o.dataset.heroShade ? Number(o.dataset.heroShade) * Math.min(1, Math.max(0, 1 - (1 - Y / b.height) / 0.62)) : 0;
              return 1 - (1 - vignette) * (1 - s);
            };
            for (let y = 0; y < 6; y++) for (let x = 0; x < 24; x++) { g.fillStyle = `rgba(12,10,8,${at(x, y)})`; g.fillRect(x, y, 1, 1); }
          }
          const px = g.getImageData(0, 0, 24, 6).data;
          for (let i = 0; i < px.length; i += 4) { const b = L(px[i], px[i + 1], px[i + 2]); ratios.push((Math.max(Lt, b) + 0.05) / (Math.min(Lt, b) + 0.05)); }
        }
        ratios.sort((a, b) => a - b);
        return `${el.textContent.trim().slice(0, 12)} worst ${ratios[0]?.toFixed(1)} p10 ${ratios[Math.floor(ratios.length / 10)]?.toFixed(1)} opacity ${opacity.toFixed(2)} y ${Math.round(el.getBoundingClientRect().top)}`;
      }));
    }))));
    console.log(width, "p", p, rows.join(" | "));
  }
}
process.exit(0);
