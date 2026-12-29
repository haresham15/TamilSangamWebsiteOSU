import { expect, test, type Page } from "@playwright/test";

/** Browser checks for the site-wide audit. DOM, computed style and scroll position only. */

const HEADER = "#global-floating-nav";

const jump = (page: Page, y: number) =>
  page.evaluate((top) => {
    if (window.__lenis) window.__lenis.scrollTo(top, { immediate: true, force: true });
    else window.scrollTo(0, top);
  }, y);

/** Lowest contrast between header text and the header's own opaque background. */
const headerContrast = (page: Page) =>
  page.evaluate((selector) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const rgba = (color: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data];
    };
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const surface = document.querySelector(`${selector} .sangam-liquid-surface`);
    if (!surface) return { alpha: 0, ratio: 0 };
    const bg = rgba(getComputedStyle(surface).backgroundColor);
    const ratios = [...surface.querySelectorAll("span, a, button")]
      .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()))
      .filter((el) => (el as HTMLElement).offsetParent !== null)
      .map((el) => {
        const a = lum(rgba(getComputedStyle(el).color));
        const b = lum(bg);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
    return { alpha: bg[3] / 255, ratio: Math.min(...ratios) };
  }, HEADER);

test.describe("header", () => {
  for (const route of ["/faq", "/privacy", "/dance"]) {
    test(`${route} is readable at scroll 0`, async ({ page }) => {
      await page.goto(route);
      await expect.poll(async () => (await headerContrast(page)).ratio, { timeout: 15_000 }).toBeGreaterThanOrEqual(4.5);
      expect((await headerContrast(page)).alpha).toBe(1);
    });
  }

  for (const route of ["/", "/join", "/events", "/guide", "/games", "/board"]) {
    test(`${route} is opaque and readable over content`, async ({ page }) => {
      await page.goto(route);
      const sheet = page.locator("[data-editorial-sheet]").first();
      await sheet.waitFor({ state: "attached", timeout: 30_000 });
      // Pinned heroes change height while they load, so aim again until the header is up.
      await expect
        .poll(
          async () => {
            const top = await sheet.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
            await jump(page, top + 900);
            await page.waitForTimeout(700);
            return (await headerContrast(page)).alpha;
          },
          { timeout: 25_000 }
        )
        .toBe(1);
      expect((await headerContrast(page)).ratio).toBeGreaterThanOrEqual(4.5);
    });
  }

  test("follows the band behind it in both directions", async ({ page }) => {
    await page.goto("/faq");
    const surface = page.locator(`${HEADER} .sangam-liquid-surface`);
    await expect(surface).toHaveAttribute("data-variant", "solid-light");
    const dark = await page.locator('[data-surface-variant="sangam-deep"]').last().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    await jump(page, dark + 10);
    await expect(surface).toHaveAttribute("data-variant", "solid-dark");
    await jump(page, 0);
    await expect(surface).toHaveAttribute("data-variant", "solid-light");
  });

  test("names the current page", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [route, label] of [["/dance", "Dance"], ["/privacy", "Privacy"], ["/faq", "FAQ"]]) {
      await page.goto(route);
      await expect(page.locator(HEADER).getByRole("button", { name: `Current page: ${label}.` }).first()).toBeVisible();
    }
  });

  for (const width of [1024, 1440]) {
    test(`drawer opens cleanly at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/faq");
      const toggle = page.locator(HEADER).getByRole("button", { name: /navigation menu/ }).filter({ visible: true }).last();
      const before = (await toggle.boundingBox())!;
      await toggle.click();
      const close = page.locator(HEADER).getByRole("button", { name: "Close navigation menu" }).filter({ visible: true });
      await page.mouse.move(400, 700);
      await page.waitForTimeout(500);
      const after = (await close.boundingBox())!;
      expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(2);
      expect(after.x + after.width).toBeLessThanOrEqual(width);
      await expect(page.locator(HEADER).getByRole("button", { name: /Current page/ }).filter({ visible: true })).toHaveCount(0);
      const nav = page.getByRole("navigation", { name: "Expanded Navigation" });
      for (const name of ["Gallery", "Dance", "FAQ"]) await expect(nav.getByRole("link", { name })).toBeVisible();
    });
  }
});

test("Tamil text has a loaded Tamil face everywhere", async ({ page }) => {
  await page.goto("/faq");
  const result = await page.evaluate(async () => {
    const root = getComputedStyle(document.documentElement);
    const tamil = getComputedStyle(document.body).getPropertyValue("--font-mukta-malar") || root.getPropertyValue("--font-mukta-malar");
    const family = tamil.split(",")[0].trim().replace(/["']/g, "");
    const missing: string[] = [];
    for (const cls of ["font-sans", "font-serif", "font-mono", "font-body", "font-display", "font-ui"]) {
      const el = document.createElement("span");
      el.className = cls;
      document.body.append(el);
      if (!getComputedStyle(el).fontFamily.includes(family)) missing.push(`${cls}: ${getComputedStyle(el).fontFamily}`);
      el.remove();
    }
    return { family, missing };
  });
  expect(result.family).not.toBe("");
  expect(result.missing).toEqual([]);
});

test.describe("section links", () => {
  const landed = async (page: Page, id: string) => {
    await expect
      .poll(() => page.evaluate((i) => Math.round(document.getElementById(i)?.getBoundingClientRect().top ?? 9999), id), { timeout: 20_000 })
      .toBeLessThanOrEqual(120);
    await page.waitForTimeout(1500);
    const top = await page.evaluate((i) => document.getElementById(i)!.getBoundingClientRect().top, id);
    expect(top).toBeGreaterThanOrEqual(-10);
    expect(top).toBeLessThanOrEqual(120);
  };

  test("direct visit to the photo archives", async ({ page }) => {
    await page.goto("/events#photo-archives");
    await landed(page, "photo-archives");
  });

  test("/gallery redirect keeps the section", async ({ page }) => {
    await page.goto("/gallery");
    await landed(page, "photo-archives");
  });

  test("in-app link to the photo archives", async ({ page }) => {
    await page.goto("/faq");
    await page.locator('footer a[href="/events#photo-archives"]').click();
    await page.waitForURL("**/events#photo-archives");
    await landed(page, "photo-archives");
  });

  test("calendar link lands on the calendar", async ({ page }) => {
    await page.goto("/events?view=calendar#gatherings-river");
    await landed(page, "gatherings-river");
  });
});

/** Text settles to its real value even when a counter is scrolled past quickly. */
const settle = async (page: Page, selector: string) => {
  // Scrolling before hydration is undone by the scroll provider taking over.
  await page.waitForFunction(() => Boolean(window.__lenis));
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
};

test.describe("facts", () => {
  test("home numbers", async ({ page }) => {
    await page.goto("/");
    await settle(page, "#community-numbers-title + dl");
    await expect(page.locator("#community-numbers-title + dl")).toContainText("120+", { timeout: 15_000 });
    const text = await page.locator("#community-numbers-title + dl").innerText();
    expect(text).toContain("$0");
    expect(text).toMatch(new RegExp(`(^|\\n)${new Date().getFullYear() - 2021}\\+`));
  });

  test("board numbers share one size and one baseline", async ({ page }) => {
    await page.goto("/board");
    const list = 'dl[aria-label="Tamil Sangam at a glance"]';
    await settle(page, list);
    await expect(page.locator(`${list} dd`).first()).toHaveText("120+", { timeout: 15_000 });
    const cells = await page.locator(`${list} dd`).evaluateAll((els) =>
      els.map((el) => ({ text: el.textContent, size: getComputedStyle(el).fontSize, top: Math.round(el.getBoundingClientRect().top) })),
    );
    expect(cells.map((c) => c.text)).toEqual(["120+", "10", "14", "2021"]);
    expect(new Set(cells.map((c) => c.size)).size).toBe(1);
    expect(new Set(cells.map((c) => c.top)).size).toBe(1);
  });
});

test.describe("events page", () => {
  test("calendar opens on this month and switching views keeps the scroll position", async ({ page }) => {
    await page.goto("/events");
    const calendar = page.getByRole("button", { name: "Calendar", exact: true });
    const top = await calendar.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    await page.waitForTimeout(3000);
    await jump(page, top - 300);
    await page.waitForTimeout(1500);
    const before = await page.evaluate(() => window.scrollY);
    await calendar.evaluate((el: HTMLElement) => el.click());
    const month = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "long", year: "numeric" }).format(new Date());
    await expect(page.getByRole("heading", { name: month, exact: true }).filter({ visible: true })).toBeVisible({ timeout: 20_000 });
    // A production-only router reset arrived about a second after the switch.
    await page.waitForTimeout(2500);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(5);
  });

  test("a past event offers no sign-up", async ({ page }) => {
    await page.goto("/events/namma-deepavali-2026");
    await expect(page.locator("#dossier-registration-heading")).toHaveCount(0);
    await expect(page.locator('iframe[src*="docs.google.com"]')).toHaveCount(0);
  });
});

test("guide has one visible title clear of the header, and skips to the directory", async ({ page }) => {
  await page.goto("/guide");
  const h1 = page.locator("h1");
  await expect(h1).toHaveCount(1);
  await expect(h1).toBeVisible();
  expect((await h1.boundingBox())!.y).toBeGreaterThan(72);
  // In front of the shared canvas, not just present in the DOM behind it.
  const order = await page.evaluate(() => {
    const layer = document.querySelector("h1")!.closest(".sticky")!;
    return { layer: Number(getComputedStyle(layer).zIndex), canvas: Number(getComputedStyle(document.getElementById("gl-root") ?? layer).zIndex) };
  });
  expect(order.layer).toBeGreaterThanOrEqual(order.canvas);
  await page.getByRole("button", { name: /Skip to Guide/ }).click();
  await expect
    .poll(() => page.evaluate(() => Math.round(document.getElementById("guide-directory")!.getBoundingClientRect().top)), { timeout: 20_000 })
    .toBeLessThanOrEqual(120);
});

test("the site sound switch controls the arcade", async ({ page }) => {
  await page.goto("/games/kolam-path");
  await expect(page.getByRole("button", { name: /^Practice$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Mute Sound/ })).toHaveCount(0);
});

test("join form asks for the track once and newsletters are opt-in", async ({ page }) => {
  await page.goto("/join?track=fireside");
  await expect(page.getByText("Involvement Track")).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: /Monthly Sangam Dispatch/ })).not.toBeChecked();
  const pill = (await page.locator("#hero-skip-link").boundingBox())!;
  expect(pill.height).toBeGreaterThanOrEqual(48);
});

for (const width of [1440, 375]) {
  for (const path of ["/", "/events", "/guide", "/games", "/games/kolam-path", "/board", "/about", "/join", "/links", "/suggestions", "/faq", "/privacy", "/dance", "/initiatives", "/events/namma-deepavali-2026"]) {
    test(`${path} at ${width}px has no overflow or errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await page.waitForTimeout(3000);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      expect(errors.filter((e) => !/favicon|Download the React DevTools/.test(e))).toEqual([]);
    });
  }
}
