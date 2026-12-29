// Lists shader compiles that block a hero after it has loaded: each one is a freeze while scrolling.
// Usage: node scripts/hero-qa/stalls.mjs [hero ...]   (BASE defaults to http://127.0.0.1:3319)
import { chromium } from "playwright";
const BASE = process.env.BASE || "http://127.0.0.1:3319";
const heroes = process.argv.length > 2 ? process.argv.slice(2) : ["home", "board", "about", "join", "events", "guide", "suggestions", "games"];
const STAGE = "[data-hero-stage], [data-hero-pinned], #board-hero-trigger, #nanban-gates-hero, #games-hero-stage, #guide-station-hero";
const server = await chromium.launchServer({ args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const browser = await chromium.connect(server.wsEndpoint());
for (const hero of heroes) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => {
    localStorage.setItem("sangam_tier", "A");
    localStorage.setItem("sangam_lite_mode", "false");
    sessionStorage.setItem("sangam_boot_shown", "true");
    window.__links = [];
    const names = new WeakMap();
    const proto = WebGL2RenderingContext.prototype;
    const { shaderSource, attachShader, getProgramInfoLog } = proto;
    proto.shaderSource = function (shader, src) {
      names.set(shader, `${/#define SHADER_NAME (.*)/.exec(src)?.[1] ?? ""} ${[...src.matchAll(/uniform \w+ (u[A-Z]\w+)/g)].slice(0, 3).map((m) => m[1])}`);
      return shaderSource.call(this, shader, src);
    };
    proto.attachShader = function (program, shader) {
      names.set(program, names.get(shader));
      return attachShader.call(this, program, shader);
    };
    // three reads the log on a program's first use, which waits for the compile to finish.
    proto.getProgramInfoLog = function (program) {
      const t = performance.now();
      const log = getProgramInfoLog.call(this, program);
      window.__links.push({ t, ms: performance.now() - t, name: names.get(program) });
      return log;
    };
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/${hero === "home" ? "" : hero}`, { waitUntil: "domcontentloaded" });
  // Loaded = two seconds without a new program.
  await page.waitForFunction(() => window.__links.length > 3 && performance.now() - window.__links.at(-1).t - window.__links.at(-1).ms > 2000, null, { timeout: 60000, polling: 250 });
  const start = await page.evaluate(() => performance.now());
  const height = await page.evaluate((s) => ((document.querySelector("[data-hero-runway]") ?? document.querySelector(s))?.offsetHeight ?? innerHeight) - innerHeight, STAGE);
  for (let i = 1; i <= 12; i++) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), (height * i) / 12);
    await page.waitForTimeout(400);
  }
  const links = await page.evaluate(() => window.__links);
  const late = links.filter((l) => l.t > start);
  const ms = (list) => Math.round(list.reduce((s, l) => s + l.ms, 0));
  console.log(hero, `load ${links.length - late.length} programs ${ms(links) - ms(late)} ms; while scrolling ${late.length} programs ${ms(late)} ms`);
  for (const l of late) if (l.ms > 30) console.log("   ", Math.round(l.ms), "ms", l.name);
  await page.goto("about:blank");
}
server.process().kill();
process.exit();
