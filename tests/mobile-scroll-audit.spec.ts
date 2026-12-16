import { expect, test } from "@playwright/test";

const MOBILE_ROUTES = [
  "/",
  "/events",
  "/board",
  "/about",
  "/guide",
  "/gallery",
  "/join",
  "/games",
  "/links",
];

test.describe("iPhone / Mobile Scroll & UX Audit", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });

  test("all routes have zero horizontal overflow, zero GSAP pin-spacers, and zero page errors on mobile", async ({
    page,
  }) => {
    test.slow();
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.addInitScript(() => {
      sessionStorage.setItem("sangam_boot_shown", "true");
      (window as unknown as { __ts_booted?: boolean }).__ts_booted = true;
    });

    for (const route of MOBILE_ROUTES) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(250);

      await expect(page.locator(".pin-spacer")).toHaveCount(0);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Horizontal overflow detected on ${route}`).toBe(false);
    }

    expect(errors).toEqual([]);
  });

  test("Home hero uses CSS sticky without pin-spacer and survives simulated mobile resize during scroll", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __ts_booted?: boolean }).__ts_booted = true;
    });

    await page.goto("/", { waitUntil: "domcontentloaded" });
    const wrapper = page.locator("#act-i-viewport-wrapper");
    await expect(wrapper).toBeVisible();
    await expect(wrapper.locator("> div").first()).toHaveCSS("position", "sticky");
    await expect(page.locator(".pin-spacer")).toHaveCount(0);

    // Scroll partway through the hero and simulate iOS toolbar resize
    await page.evaluate(() => window.scrollTo(0, 900));
    await page.waitForTimeout(150);
    const beforeResizeY = await page.evaluate(() => window.scrollY);
    expect(beforeResizeY).toBeGreaterThanOrEqual(850);

    await page.setViewportSize({ width: 390, height: 760 });
    await page.waitForTimeout(200);
    const afterResizeY = await page.evaluate(() => window.scrollY);
    expect(Math.abs(afterResizeY - beforeResizeY)).toBeLessThan(10);
  });

  test("/board does not auto-expand accordions and shift page height while scrolling on mobile", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __ts_booted?: boolean }).__ts_booted = true;
    });

    await page.goto("/board", { waitUntil: "load" });
    // Wait for dynamic hero chunk to settle before measuring scrollHeight
    await expect(page.locator('[data-hero-loader="true"]')).toHaveCount(0, { timeout: 15_000 });
    await page.waitForTimeout(200);

    const initialHeight = await page.evaluate(() => document.documentElement.scrollHeight);

    // Scroll down through the officer directory list
    for (const targetY of [2000, 2600, 3200, 3800]) {
      await page.evaluate((y) => window.scrollTo(0, y), targetY);
      await page.waitForTimeout(200);
    }

    const afterScrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(Math.abs(afterScrollHeight - initialHeight)).toBeLessThan(20);
  });

  test("mobile nav drawer locks document scroll cleanly and restores on close", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __ts_booted?: boolean }).__ts_booted = true;
    });

    await page.goto("/events", { waitUntil: "load" });
    const sheet = page.locator("[data-editorial-sheet]");
    await sheet.waitFor({ state: "attached", timeout: 10_000 });
    await page.waitForTimeout(350);
    await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>("[data-editorial-sheet]");
      if (el) {
        const targetY = el.getBoundingClientRect().top + window.scrollY - 20;
        window.scrollTo(0, targetY);
      }
    });

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
    const toggle = page.locator("#global-floating-nav button").last();
    await expect(toggle).toBeInViewport({ timeout: 10_000 });
    await toggle.click();

    await expect.poll(() =>
      page.evaluate(() => document.documentElement.style.overflow)
    ).toBe("hidden");
    await expect.poll(() =>
      page.evaluate(() => document.documentElement.style.overscrollBehavior)
    ).toBe("none");

    await toggle.click();

    await expect.poll(() =>
      page.evaluate(() => document.documentElement.style.overflow)
    ).toBe("");
  });
});

// ---------------------------------------------------------------------------
// Narrow and wide phones: no horizontal overflow on any route.
// ---------------------------------------------------------------------------
for (const viewport of [
  { width: 375, height: 667 },
  { width: 430, height: 932 },
]) {
  test.describe(`Mobile overflow audit ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });

    test("no route scrolls horizontally", async ({ page }) => {
      test.slow();
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.addInitScript(() => {
        (window as unknown as { __ts_booted?: boolean }).__ts_booted = true;
      });
      for (const route of MOBILE_ROUTES) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(250);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(overflow, `Horizontal overflow on ${route} at ${viewport.width}px`).toBe(false);
      }
      expect(errors).toEqual([]);
    });
  });
}

// ---------------------------------------------------------------------------
// Home hero on a phone: the boot curtain releases quickly and the stage is never blank.
// ---------------------------------------------------------------------------
test.describe("Home hero on touch phones", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("boot curtain arms the short touch ceiling and the poster is up when scroll unlocks", async ({ page }) => {
    // Boot curtain NOT bypassed. Record (a) the timers the curtain arms in the task that locks
    // scroll and (b) what the hero shows when scroll unlocks.
    //
    // Wall-clock lock time is not asserted tightly: in headless Chromium WebGL is software
    // (SwiftShader, no parallel shader compile), so a multi-second synchronous compile can delay
    // any timer. The ceiling the curtain arms is what this code controls.
    await page.addInitScript(() => {
      const w = window as unknown as {
        __lockStart?: number;
        __lockEnd?: number;
        __posterAtUnlock?: boolean;
        __timers: Array<{ at: number; ms: number }>;
      };
      w.__timers = [];
      const nativeSetTimeout = window.setTimeout.bind(window);
      window.setTimeout = ((fn: TimerHandler, ms?: number, ...args: unknown[]) => {
        if (typeof ms === "number" && ms >= 1000) w.__timers.push({ at: performance.now(), ms });
        return nativeSetTimeout(fn, ms, ...args);
      }) as typeof window.setTimeout;
      // Init scripts run before <html> exists, so observe the document and filter for <html>.
      new MutationObserver((mutations) => {
        const root = document.documentElement;
        if (!mutations.some((m) => m.target === root)) return;
        const locked = root.style.overflow === "hidden";
        if (locked && w.__lockStart === undefined) w.__lockStart = performance.now();
        if (!locked && w.__lockStart !== undefined && w.__lockEnd === undefined) {
          w.__lockEnd = performance.now();
          w.__posterAtUnlock =
            Boolean(document.querySelector('[data-hero-poster-cover], img[src*="home-hero-poster"]')) ||
            Boolean(document.querySelector("#gl-root canvas"));
        }
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ["style"] });
    });

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { __lockEnd?: number }).__lockEnd), { timeout: 20_000 })
      .toBeDefined();
    const { start, end, poster, armed } = await page.evaluate(() => {
      const w = window as unknown as {
        __lockStart: number;
        __lockEnd: number;
        __posterAtUnlock: boolean;
        __timers: Array<{ at: number; ms: number }>;
      };
      // MutationObserver callbacks run after the (possibly long) task that locked scroll, so take
      // every timer armed before the lock was observed.
      const armed = w.__timers.filter((t) => t.at <= w.__lockStart).map((t) => t.ms);
      return { start: w.__lockStart, end: w.__lockEnd, poster: w.__posterAtUnlock, armed };
    });

    // Touch devices: 1.2s scene wait and a 2.5s ceiling; the desktop 3.5s / 4.5s values are not used.
    expect(armed, "curtain timers armed before scroll locked").toEqual(expect.arrayContaining([1_200, 2_500]));
    expect(armed).not.toContain(3_500);
    expect(armed).not.toContain(4_500);
    expect(poster, "hero stage was empty when the curtain lifted").toBe(true);
    // Hang guard only (see note above).
    expect(end - start).toBeLessThan(10_000);
  });
});

// ---------------------------------------------------------------------------
// Games on an iPhone SE: playable without scrolling, 44px targets, real touch drags.
// ---------------------------------------------------------------------------
const GAME_SLUGS = [
  "arasigal", "en-puthir", "ezhuthu-theni", "irattaichinnam", "kolam-path", "kurukkezhuthu",
  "naanku-sorkal", "oor-kandupidi", "paadal-kandupidi", "padam-kandupidi", "sol-vettai", "thodarbu",
];

test.describe("Games on a 375x667 phone", () => {
  test.use({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __ts_booted?: boolean }).__ts_booted = true;
    });
  });

  test("every board fits on screen and every header control has a 44px hit area", async ({ page }) => {
    test.slow();
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    for (const slug of GAME_SLUGS) {
      await page.goto(`/games/${slug}`, { waitUntil: "load" });
      // The SSR boot curtain stays until hydration hides it; measure the page, not the curtain.
      await expect(page.locator("#app-boot-curtain")).toHaveCount(0, { timeout: 30_000 });
      await page.waitForTimeout(300);

      const result = await page.evaluate(() => {
        const boards = [...document.querySelectorAll(".game-board")].map((el) => el.getBoundingClientRect());
        const header = [...document.querySelectorAll("header")].find((h) => h.className.includes("sticky"));
        const misses: string[] = [];
        for (const el of header ? header.querySelectorAll<HTMLElement>("a,button") : []) {
          const r = el.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          // Points 21px from the centre on each axis must still hit this control.
          for (const [x, y] of [[cx, cy - 21], [cx, cy + 21], [cx - 21, cy], [cx + 21, cy]]) {
            const hit = document.elementFromPoint(x, y);
            if (!hit || !(hit === el || el.contains(hit))) {
              const what = hit ? `${hit.tagName.toLowerCase()}.${(hit.getAttribute("class") ?? "").split(" ").slice(0, 3).join(".")}` : "nothing";
              misses.push(`${el.getAttribute("aria-label") ?? el.textContent?.trim()}@${Math.round(x)},${Math.round(y)} hit ${what}`);
              break;
            }
          }
        }
        return {
          maxBoardBottom: Math.max(0, ...boards.map((b) => b.bottom)),
          boardCount: boards.length,
          misses,
        };
      });

      expect(result.misses, `${slug}: header controls under 44px`).toEqual([]);
      if (result.boardCount > 0) {
        expect(result.maxBoardBottom, `${slug}: board runs below the fold`).toBeLessThanOrEqual(667);
      }
    }
    expect(errors).toEqual([]);
  });

  /** Real touch drag (pointerType "touch", implicit capture) through CDP. */
  async function touchDrag(page: import("@playwright/test").Page, points: Array<{ x: number; y: number }>) {
    const cdp = await page.context().newCDPSession(page);
    const [first, ...rest] = points;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [first] });
    for (const p of rest) {
      // Two steps per cell so the board sees intermediate moves, like a real finger.
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [p] });
      await page.waitForTimeout(16);
    }
    return {
      end: () => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }),
    };
  }

  test("Sol Vettai: a touch drag across four letters selects four tiles", async ({ page }) => {
    await page.goto("/games/sol-vettai", { waitUntil: "load" });
    const grid = page.locator(".game-board .grid").first();
    await expect(grid).toBeVisible();
    const box = (await grid.boundingBox())!;
    const cellW = box.width / 6;
    const cellH = box.height / 8;
    const y = box.y + cellH / 2;
    const points = [];
    for (let i = 0; i <= 6; i++) points.push({ x: box.x + cellW / 2 + (i * cellW) / 2, y });

    const drag = await touchDrag(page, points);
    // Mid-drag: four tiles (columns 0..3) are in the selection.
    await expect(page.locator(".game-board .grid > div[class~='scale-95']")).toHaveCount(4);
    await drag.end();
  });

  test("Kolam Path: a touch drag from checkpoint 1 extends the chalk path across cells", async ({ page }) => {
    test.slow();
    const visited = () => page.locator(".game-board div[class~='w-3'][class~='h-3']").count();
    let best = 0;
    for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      await page.goto("/games/kolam-path", { waitUntil: "load" });
      const grid = page.locator(".game-board > .grid").first();
      await expect(grid).toBeVisible();
      const n = await grid.evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(" ").length);
      const cells = grid.locator(":scope > div");
      // Checkpoint 1 is the path's start.
      const start = await cells.evaluateAll((els) => els.findIndex((el) => el.textContent?.trim() === "1"));
      expect(start).toBeGreaterThanOrEqual(0);
      const box = (await grid.boundingBox())!;
      const size = box.width / n;
      const r0 = Math.floor(start / n);
      const c0 = start % n;
      const before = await visited();
      const points = [];
      for (let step = 0; step <= 3; step++) {
        const r = r0 + dr * step;
        const c = c0 + dc * step;
        if (r < 0 || c < 0 || r >= n || c >= n) break;
        points.push({ x: box.x + (c + 0.5) * size, y: box.y + (r + 0.5) * size });
      }
      if (points.length < 3) continue;
      const drag = await touchDrag(page, points);
      await page.waitForTimeout(100);
      best = Math.max(best, (await visited()) - before);
      await drag.end();
      if (best >= 2) break;
    }
    expect(best, "touch drag never extended the path by two cells").toBeGreaterThanOrEqual(2);
  });
});
