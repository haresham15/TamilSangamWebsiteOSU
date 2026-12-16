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
