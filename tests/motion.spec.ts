import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("sangam_boot_shown", "true"));
});

const ready = (page: Page) => page.waitForFunction(() => Boolean(window.__lenis));

test("photo filmstrip snaps to a card and settles upright", async ({ page }) => {
  await page.goto("/events");
  const track = page.getByRole("region", { name: /Scrollable photo collection/ });
  await track.evaluate((el) => el.scrollTo({ left: 530, behavior: "instant" }));
  await page.waitForTimeout(1200);
  const state = await track.evaluate((el) => {
    const left = el.getBoundingClientRect().left;
    const gaps = [...el.querySelectorAll("li")].map((li) => Math.abs(li.getBoundingClientRect().left - left));
    return { gap: Math.min(...gaps), skew: el.style.getPropertyValue("--film-skew") };
  });
  expect(state.gap).toBeLessThan(3);
  expect(["0deg", ""]).toContain(state.skew);
});

test("event views slide toward the chosen tab without widening the page", async ({ page }) => {
  await page.goto("/events");
  await ready(page);
  const panel = page.locator("[style*='--swap-x']").first();
  expect(await panel.getAttribute("class")).toBeNull();
  await page.getByRole("button", { name: "Calendar", exact: true }).evaluate((el: HTMLElement) => el.click());
  await expect(panel).toHaveAttribute("style", /--swap-x: ?24px/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "List", exact: true }).evaluate((el: HTMLElement) => el.click());
  await expect(panel).toHaveAttribute("style", /--swap-x: ?-24px/);
});

test("a game opens from its card without the shutter, at the top of the page", async ({ page }) => {
  await page.goto("/games");
  await ready(page);
  const card = page.locator('a[data-morph][href="/games/kolam-path"]').first();
  await card.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await card.evaluate((el: HTMLElement) => el.click());
  await page.waitForURL("**/games/kolam-path", { timeout: 40_000 });
  await expect(page.locator("h1")).toContainText("Kolam Path");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
});

test("game rules grow from their button and Escape closes them", async ({ page }) => {
  await page.goto("/games/kolam-path");
  await ready(page);
  const button = page.getByRole("button", { name: /rules|how to play/i }).first();
  await button.focus();
  await button.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => el.style.transformOrigin)).toMatch(/px/);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("Ctrl K opens search with no entrance animation", async ({ page }) => {
  await page.goto("/faq");
  await ready(page);
  await page.waitForTimeout(1500);
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: /command palette/i });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => getComputedStyle(el.parentElement!).animationName)).toBe("none");
});

test("reduced motion shows the final state at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/dance");
  const line = page.locator(".headline-rise > span");
  await expect(line).toBeVisible();
  expect(await line.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
});

test("dance headline keeps its descenders and lands in place", async ({ page }) => {
  await page.goto("/dance");
  await page.waitForTimeout(1200);
  const box = await page.locator(".headline-rise").evaluate((el) => ({
    fits: el.scrollHeight <= el.clientHeight + 1,
    y: getComputedStyle(el.firstElementChild!).translate,
  }));
  expect(box.fits).toBe(true);
  expect(["none", "0px"]).toContain(box.y);
});

/** Records which shared titles the browser animates during route changes. */
const watchMorphs = (page: Page) =>
  page.evaluate(() => {
    const seen = ((window as unknown as { __morphs: Set<string> }).__morphs = new Set<string>());
    const tick = () => {
      for (const a of document.getAnimations()) {
        const pseudo = (a.effect as KeyframeEffect | null)?.pseudoElement;
        if (pseudo?.startsWith("::view-transition-group")) seen.add(pseudo);
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
const morphs = (page: Page) => page.evaluate(() => [...(window as unknown as { __morphs: Set<string> }).__morphs].join(" "));

test("a calendar event's title travels from its dialog to the event page", async ({ page }) => {
  test.setTimeout(60_000); // the hero renders in software behind the dialog here
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/events/yaar-andha-killer"); // compile the target first, so the click is not a cold start
  await page.goto("/events?view=calendar&event=yaar-andha-killer");
  await ready(page);
  // Production without calendar keys has no events to open; the dev server supplies samples.
  const empty = (await page.content()).includes('initialCalendarData\\":{\\"events\\":[]');
  test.skip(empty, "no calendar events on this server");
  const link = page.getByRole("dialog").getByRole("link", { name: "Open event page" });
  await expect(link).toBeVisible();
  await watchMorphs(page);
  await link.click();
  await page.waitForURL("**/events/yaar-andha-killer", { timeout: 40_000 });
  await expect(page.locator("h1")).toContainText("Yaar Andha Killer");
  expect(errors).toEqual([]); // a link straight into a dialog must hydrate cleanly
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => morphs(page)).toContain("event-title-yaar-andha-killer");
  expect(await page.evaluate(() => [scrollY, document.documentElement.style.overflow])).toEqual([0, ""]);
});

test("the carousel caption travels to the event page", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/events");
  await ready(page);
  const link = page.locator("a[data-morph][href^='/events/']").first();
  await link.evaluate((el) => el.scrollIntoView({ block: "end", behavior: "instant" }));
  await expect(page.locator(".flex-carousel__title")).toBeVisible({ timeout: 25_000 });
  const slug = (await link.getAttribute("href"))!.split("/").pop()!;
  await watchMorphs(page);
  await link.click();
  await page.waitForURL(`**/events/${slug}`, { timeout: 30_000 });
  await expect.poll(() => morphs(page)).toContain(`event-title-${slug}`);
});

test("the dance recap title travels to the Diwali page", async ({ page }) => {
  await page.goto("/events/namma-deepavali-2026");
  await page.goto("/dance");
  await ready(page);
  const link = page.locator('a[data-morph][href="/events/namma-deepavali-2026"]');
  await link.evaluate((el) => el.scrollIntoView({ block: "end", behavior: "instant" }));
  await page.waitForTimeout(1500); // the title only travels once the target is preloaded; before that it is a plain crossfade
  await watchMorphs(page);
  await link.click();
  await page.waitForURL("**/events/namma-deepavali-2026", { timeout: 40_000 });
  await expect.poll(() => morphs(page)).toContain("event-title-namma-deepavali-2026");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
});

test("About opens its milestones like curtains and draws a kolam", async ({ page }) => {
  await page.goto("/about");
  await ready(page);
  const cards = page.locator(".milestone [data-reveal-kind='clip']");
  await expect(cards).toHaveCount(4);
  await expect(cards.first()).toHaveAttribute("data-reveal", "wait");
  await cards.first().evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(cards.first()).toHaveAttribute("data-reveal", "in");
  const kolam = page.locator("[data-lotus-divider]").first();
  await kolam.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(kolam.locator("path").last()).toHaveAttribute("stroke-dasharray", /^1/, { timeout: 5000 });
});

test("masked headings end whole, with nothing cut off", async ({ page }) => {
  await page.goto("/about");
  await ready(page);
  const heading = page.locator("#about-journey-heading");
  await heading.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(1500);
  const cut = await heading.evaluate((el) =>
    [...el.querySelectorAll<HTMLElement>("[class*='overflow-y:clip']")].map((word) => word.scrollHeight - word.clientHeight)
  );
  expect(cut).toHaveLength(5);
  expect(Math.max(...cut)).toBeLessThanOrEqual(1);
  await page.goto("/");
  await page.waitForTimeout(1500);
  const lines = await page.locator("[data-home-title] .headline-rise").evaluateAll((els) =>
    els.map((el) => ({ over: el.scrollHeight - el.clientHeight, y: getComputedStyle(el.firstElementChild!).translate }))
  );
  expect(lines).toHaveLength(2);
  for (const line of lines) {
    expect(line.over).toBeLessThanOrEqual(1);
    expect(["none", "0px"]).toContain(line.y);
  }
});

test("Guide opens only the full-width cards like curtains", async ({ page }) => {
  await page.goto("/guide");
  await ready(page);
  const items = page.locator("section[aria-labelledby='guide-directory-title'] li[data-reveal-kind]");
  const kinds = await items.evaluateAll((els) => els.map((el) => [el.getAttribute("data-reveal-kind"), el.className.includes("col-span-2")]));
  expect(kinds.length).toBeGreaterThan(3);
  for (const [kind, isWide] of kinds) expect(kind).toBe(isWide ? "clip" : "rise");
  await items.last().evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(items.last()).toHaveAttribute("data-reveal", "in");
});

test("Board rows select on desktop without opening the sheet", async ({ page }) => {
  await page.goto("/board");
  await ready(page);
  const row = page.locator("[data-officer-id]").nth(2);
  await row.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await row.click();
  await expect(row).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test.describe("touch", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("Ask Nanba ignores a small drag and closes on a pull down", async ({ page }) => {
    await page.goto("/faq");
    await page.waitForTimeout(3000);
    await page.getByRole("button", { name: /nanba/i }).first().tap();
    const dialog = page.getByRole("dialog", { name: /Ask Nanba/ });
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(600);
    const box = (await page.locator("[data-swipe-handle]").boundingBox())!;
    const client = await page.context().newCDPSession(page);
    const drag = async (distance: number, steps: number) => {
      const x = box.x + 70;
      const y = box.y + 14;
      await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (let i = 1; i <= steps; i++) {
        await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + (distance * i) / steps }] });
        await page.waitForTimeout(16);
      }
      await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    await drag(12, 6);
    await page.waitForTimeout(500);
    await expect(dialog).toBeVisible();
    await drag(320, 10);
    await expect(dialog).toHaveCount(0);
  });

  test("an officer's portrait grows into a sheet that a pull down closes", async ({ page }) => {
    await page.goto("/board");
    await page.waitForTimeout(3000); // Lenis is off on touch screens, so there is no ready flag to wait for
    const row = page.locator("[data-officer-id]").nth(2);
    await row.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.waitForTimeout(800);
    const from = (await row.locator("div").first().boundingBox())!;
    await page.evaluate(() => {
      const log = ((window as unknown as { __sizes: number[][] }).__sizes = []) as number[][];
      const tick = () => {
        const el = document.querySelector("[role=dialog] .aspect-square");
        if (el) {
          const b = el.getBoundingClientRect();
          log.push([b.left, b.top, b.width]);
        }
        requestAnimationFrame(tick);
      };
      tick();
    });
    await row.tap();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(900);
    const sizes = await page.evaluate(() => (window as unknown as { __sizes: number[][] }).__sizes);
    const [left, top, width] = sizes[0];
    // A slow machine can miss the first frames, so only the direction of travel is checked.
    const settled = sizes[sizes.length - 1];
    expect(settled[2]).toBeGreaterThan(from.width * 4);
    expect(width).toBeLessThan(settled[2] - 4);
    expect(left).toBeGreaterThan(settled[0]);
    expect(top).toBeGreaterThan(settled[1]);
    const panel = (await dialog.boundingBox())!;
    expect(Math.round(panel.y + panel.height)).toBe(844);

    const handle = (await dialog.locator("[data-swipe-handle]").boundingBox())!;
    const client = await page.context().newCDPSession(page);
    const x = handle.x + 60;
    const y = handle.y + 14;
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let i = 1; i <= 10; i++) {
      await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + 30 * i }] });
      await page.waitForTimeout(16);
    }
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(dialog).toHaveCount(0);
    await expect(row.locator("div").first()).toBeVisible();
    await expect.poll(() => row.locator("div").first().evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  });
});
