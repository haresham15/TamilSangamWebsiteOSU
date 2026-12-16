import { expect, test } from "@playwright/test";

test("Home reduced motion hydrates with accessible pillar links and no canvas", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error" && /hydrat/i.test(message.text())) errors.push(message.text());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.locator('a[href="#flagship-gathering"]').first()).toBeAttached();
  const pillar = page.locator("#three-pillars ol a").first();
  await pillar.focus();
  await expect(pillar).toBeFocused();
  await expect(pillar).not.toHaveCSS("box-shadow", "none");
  await expect(page.locator('dd[aria-label="120+"]')).toBeAttached();
  await expect(page.locator("#gl-root canvas")).toHaveCount(0);
  expect(errors).toEqual([]);
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("Home to Events keeps the live canvas free of script and shader regressions", async ({ page }) => {
  const diagnostics: string[] = [];
  page.on("console", (message) => {
    if (/Encountered a script tag|PCFSoftShadowMap|X3577|Shader Error/.test(message.text())) {
      diagnostics.push(message.text());
    }
  });
  await page.goto("/");
  await expect(page.locator("#gl-root canvas")).toBeVisible();
  await page.locator('a[href="/events"]').first().evaluate((link: HTMLAnchorElement) => link.click());
  await expect(page.locator("#gatherings-river")).toBeAttached();
  await expect(page.locator("#gl-root canvas")).toBeVisible();
  await expect(page.locator('main script:not([type="application/ld+json"])')).toHaveCount(0);
  expect(diagnostics).toEqual([]);
});

test("Events river filters stay keyboard operable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/events");
  const all = page.getByRole("button", { name: "All Gatherings", exact: true });
  await expect(all).toHaveAttribute("aria-pressed", "true");
  const year = page.getByRole("button", { name: "2025-2026", exact: true });
  await year.focus();
  await page.keyboard.press("Enter");
  await expect(year).toHaveAttribute("aria-pressed", "true");
  await expect(all).toHaveAttribute("aria-pressed", "false");
  await all.click();
  await expect(all).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[aria-labelledby="river-heading"] a[href^="/events/"]').first()).toBeVisible();
});

test("About reduced motion leaves quote and milestones readable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/about");
  const quote = page.locator("blockquote");
  await expect(quote).toBeVisible();
  await expect(quote).toHaveCSS("filter", "none");
  await expect(page.getByRole("heading", { name: "Informal Student Cohort Founded" })).toBeVisible();
});
