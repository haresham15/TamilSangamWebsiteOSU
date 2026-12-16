// Usage: node leak.mjs <projectRoot> <route|all> [awayRoute=/links] [query]
import { createRequire } from "node:module";
import path from "node:path";
const [root, route, away = "/links", query = ""] = process.argv.slice(2);
const routes = route === "all"
  ? ["/", "/board", "/about", "/join", "/events", "/guide", "/suggestions", "/games"]
  : [route];
const require = createRequire(path.join(root, "package.json"));
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:3300";
const browser = await chromium.launch({ args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { localStorage.setItem("sangam_tier", "A"); sessionStorage.setItem("sangam_boot_shown", "true"); });
try {
  for (const path of routes) {
    const page = await ctx.newPage();
    try {
      await page.goto(`${BASE}${path}${query}`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => window.__r3fRenderer?.info.memory.geometries > 0);
      const renderer = await page.evaluateHandle(() => window.__r3fRenderer);
      const sample = async (hero) => {
        await page.waitForFunction((visible) =>
          window.__r3fRenderer?.domElement.style.visibility === (visible ? "visible" : "hidden"), hero);
        // Allow deferred assets to upload or R3F's idle disposal queue to drain.
        await page.waitForTimeout(hero ? 2000 : 1000);
        return renderer.evaluate((gl) => {
          if (gl !== window.__r3fRenderer || gl.getContext().isContextLost()) {
            throw new Error("Shared renderer was replaced or lost");
          }
          return { ...gl.info.memory, programs: gl.info.programs.length };
        });
      };
      console.log(path, "load", await sample(true));
      const unloaded = [];
      for (let i = 1; i <= 10; i++) {
        await page.locator(`a[href="${away}"]`).first().evaluate((link) => link.click());
        await page.waitForURL((url) => url.pathname === away);
        const released = await sample(false);
        unloaded.push(released);
        await page.goBack();
        await page.waitForURL((url) => url.pathname === path);
        console.log(path, i, "away", released, "back", await sample(true));
      }
      for (const key of Object.keys(unloaded[0])) {
        if (Math.min(...unloaded.slice(-3).map(m => m[key])) > Math.max(...unloaded.slice(0, 3).map(m => m[key]))) {
          console.error(path, "retained GPU resources", key, unloaded.map(m => m[key]));
          process.exitCode = 1;
        }
      }
    } catch (error) {
      console.error(path, error.message);
      process.exitCode = 1;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
