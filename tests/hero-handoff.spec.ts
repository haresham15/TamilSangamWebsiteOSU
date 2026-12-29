import { expect, test, type Page } from "@playwright/test";

const ROUTES = ["/", "/events", "/about", "/board", "/join", "/guide", "/suggestions", "/games"];
const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 375, height: 812 }];
const MARKER = "[data-hero-runway]";
const SHEET = "[data-editorial-sheet]";

async function visit(page: Page, route: string, lite = false) {
  await page.addInitScript((still) => {
    localStorage.setItem("sangam_tier", still ? "C" : "B");
    localStorage.setItem("sangam_lite_mode", String(still));
    sessionStorage.setItem("sangam_boot_shown", "true");
  }, lite);
  await page.goto(route, { waitUntil: "domcontentloaded" });
  // The boot curtain returns the page to the top as it mounts, so wait until the page is live.
  if (!lite) await page.waitForFunction(() => window.__lenis, null, { timeout: 40_000 });
}

/** Scrolls so the sheet has risen `cover` of the way up the screen, then reads the geometry in one frame. */
const at = (page: Page, cover: number) =>
  page.evaluate(async ({ cover, MARKER, SHEET }) => {
    const story = document.querySelector<HTMLElement>(MARKER)!;
    const top = story.getBoundingClientRect().bottom + scrollY - innerHeight + cover * innerHeight;
    if (window.__lenis) window.__lenis.scrollTo(top, { immediate: true, force: true });
    else scrollTo({ top, behavior: "instant" });
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    const section = story.parentElement!;
    const stages = [...section.children].filter((el) => getComputedStyle(el).position === "sticky");
    const views = [...section.querySelectorAll<HTMLElement>("[class*='h-full'][class*='w-full']")].filter((el) => el.offsetHeight >= innerHeight - 1);
    const box = (el: Element) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
    const scaleY = (el: Element) => new DOMMatrix(getComputedStyle(el).transform).d;
    return {
      viewport: [0, 0, document.documentElement.clientWidth, innerHeight],
      stages: stages.map(box),
      views: views.map(box),
      sheetTop: document.querySelector(SHEET)!.getBoundingClientRect().top / innerHeight,
      layers: [...document.querySelectorAll(`${SHEET} .threshold-seam__layer`)].map(scaleY),
      shade: Number(getComputedStyle(section.querySelector("[data-hero-shade-cover]")!).opacity),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  }, { cover, MARKER, SHEET });

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}px`, () => {
    test.use({ viewport });

    for (const route of ROUTES) {
      test(`${route} holds its last frame still while the sheet rises over it`, async ({ page }) => {
        test.setTimeout(90_000);
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await visit(page, route);
        await expect(page.locator(MARKER)).toBeAttached({ timeout: 40_000 });

        const gap = await page.evaluate(([marker, sheet]) =>
          document.querySelector(sheet)!.getBoundingClientRect().top - document.querySelector(marker)!.getBoundingClientRect().bottom, [MARKER, SHEET]);
        expect(Math.abs(gap)).toBeLessThanOrEqual(1);

        for (const cover of [0, 0.25, 0.5, 0.75]) {
          const now = await at(page, cover);
          expect(now.stages.length).toBeGreaterThan(0);
          for (const box of [...now.stages, ...now.views]) expect(box, `cover ${cover}`).toEqual(now.viewport);
          expect(now.sheetTop).toBeCloseTo(1 - cover, 1);
          expect(now.overflow).toBeLessThanOrEqual(0);
          if (cover === 0.5) {
            expect(Math.max(...now.layers)).toBeGreaterThan(0.2);
            expect(now.shade).toBeCloseTo(0.25, 1);
          }
        }

        const covered = await at(page, 1);
        for (const scale of covered.layers) expect(scale).toBeCloseTo(0, 2);
        expect(covered.sheetTop).toBeCloseTo(0, 1);

        const back = await at(page, 0);
        expect(back.shade).toBeCloseTo(0, 2);
        expect(errors).toEqual([]);
      });
    }

    for (const route of ROUTES) {
      test(`${route} in Lite mode has no hold and no moving edge`, async ({ page }) => {
        await visit(page, route, true);
        const sheet = page.locator(SHEET).first();
        await expect(sheet).toBeAttached();
        await expect(page.locator(MARKER)).toHaveCount(0, { timeout: 20_000 });
        await expect(page.locator(".hero-hold")).toHaveCount(0);
        await expect(page.locator(`${SHEET} .threshold-seam__layer`).first()).toBeHidden();
        const gap = await page.evaluate((selector) => {
          const top = document.querySelector(selector)!.getBoundingClientRect().top;
          const hero = document.querySelector("[data-hero-pinned], [data-hero-stage], [data-hero-container]")!.getBoundingClientRect().bottom;
          return top - hero;
        }, SHEET);
        expect(gap).toBeLessThanOrEqual(1);
      });
    }
  });
}

test("rendering stops once the sheet has covered the hero, and resumes on the way back", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize(VIEWPORTS[0]);
  await visit(page, "/suggestions?perf=1");
  type Probe = { reset(): void; samples(): { calls: number }[] };
  const drawn = () => page.evaluate(async () => {
    const probe = (window as unknown as { __heroPerf: Probe }).__heroPerf;
    await new Promise((done) => setTimeout(done, 1500));
    probe.reset();
    await new Promise((done) => setTimeout(done, 1500));
    return probe.samples().filter((frame) => frame.calls > 0).length;
  });
  await page.waitForFunction(() => (window as unknown as { __heroPerf?: Probe }).__heroPerf?.samples().some((f) => f.calls > 0), null, { timeout: 45_000 });
  await at(page, 1.4);
  expect(await drawn()).toBe(0);
  await at(page, 0.5);
  expect(await drawn()).toBeGreaterThan(0);
});

test("a touch swipe carries the sheet over a still hero", async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const context = await browser.newContext({ baseURL, viewport: VIEWPORTS[1], hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.addInitScript(() => {
    localStorage.setItem("sangam_tier", "B");
    localStorage.setItem("sangam_lite_mode", "false");
    sessionStorage.setItem("sangam_boot_shown", "true");
  });
  await page.goto("/board", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#gl-root canvas")).toBeVisible({ timeout: 40_000 });
  await expect(page.locator(MARKER)).toBeAttached({ timeout: 40_000 });
  // The boot curtain may still return the page to the top once, so place it until it stays.
  await expect(async () => {
    await at(page, 0);
    await page.waitForTimeout(500);
    expect(await page.locator(SHEET).first().evaluate((el) => el.getBoundingClientRect().top)).toBeCloseTo(812, -1);
  }).toPass({ timeout: 40_000 });
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 300, y: 650 }] });
  for (let y = 600; y >= 250; y -= 50) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 300, y }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => page.locator(SHEET).first().evaluate((el) => el.getBoundingClientRect().top)).toBeLessThan(700);
  const stage = await page.locator(".hero-hold > .sticky").first().boundingBox();
  expect(stage).toMatchObject({ x: 0, y: 0, width: 375 });
  await context.close();
});
