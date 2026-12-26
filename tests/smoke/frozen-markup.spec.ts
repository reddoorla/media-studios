import { expect, test } from "@playwright/test";

// A frozen page carries its markup once, as HTML. The hydration script used to
// hold the whole template again as text (#9).
test("each frozen page ships its markup once", { tag: "@smoke" }, async ({ page }) => {
  for (const path of ["/", "/3333-empire"]) {
    const html = await (await page.request.get(path)).text();
    expect(html.match(/id=\\?"page-content/g), path).toHaveLength(1);
    // Nor a template's unfilled slot anywhere.
    expect(html, path).not.toMatch(/⟦[ti]:/);
  }
});

test(
  "pages opened from one another bring their own markup and stylesheet",
  { tag: "@smoke" },
  async ({ page }) => {
    const bands = () => page.locator("#page-content > *").count();
    const fixedLoad = async (path: string) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.locator("html[data-hydrated]")).toBeAttached();
      return bands();
    };
    const building = await fixedLoad("/3333-empire");
    const home = await fixedLoad("/");
    expect(building).toBeGreaterThan(0);
    expect(home).toBeGreaterThan(building);

    // A marker a full page load would lose: these must be client navigations.
    await page.evaluate(() => ((window as unknown as { __kept: boolean }).__kept = true));
    await page
      .locator('a[href="/3333-empire"]')
      .first()
      .evaluate((a: HTMLElement) => a.click());
    await expect(page).toHaveURL(/\/3333-empire$/);
    await expect.poll(bands).toBe(building);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect.poll(bands).toBe(home);
    // The page's own stylesheet came too: the bands' container is styled by it.
    expect(
      await page.evaluate(
        () =>
          [...document.head.querySelectorAll("style")].filter((s) => s.textContent!.length > 5000)
            .length,
      ),
    ).toBeGreaterThan(0);
    expect(await page.evaluate(() => (window as unknown as { __kept?: boolean }).__kept)).toBe(
      true,
    );
  },
);

test("the first load keeps the server's own markup", { tag: "@smoke" }, async ({ page }) => {
  // The element the parser wrote, caught before any script could replace it.
  await page.addInitScript(() => {
    new MutationObserver((_, seen) => {
      const first = document.getElementById("page-content");
      if (!first) return;
      (window as unknown as { __first: Element }).__first = first;
      seen.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html[data-hydrated]")).toBeAttached();
  expect(
    await page.evaluate(
      () =>
        document.getElementById("page-content") ===
        (window as unknown as { __first: Element }).__first,
    ),
  ).toBe(true);
});

test(
  "a page whose HTML was altered on the way still draws itself",
  { tag: "@smoke" },
  async ({ page }) => {
    const bands = page.locator("#page-content > *");
    for (const path of ["/", "/3333-empire"]) {
      await page.unrouteAll();
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const whole = await bands.count();
      expect(whole).toBeGreaterThan(0);

      // What a minifying proxy does: every comment gone, and with them the
      // markers hydration walks by. Svelte then clears the page and starts over.
      await page.route(
        (url) => url.pathname === path,
        async (route) => {
          const response = await route.fetch();
          await route.fulfill({
            response,
            body: (await response.text()).replace(/<!--[\s\S]*?-->/g, ""),
          });
        },
      );
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.locator("html[data-hydrated]")).toBeAttached();
      await expect(bands, path).toHaveCount(whole);
      // And the page's scripts are bound to the redrawn markup: its bar pins.
      await page.evaluate(() => window.scrollTo(0, 400));
      await expect(page.locator('nav[data-type="sticky"]')).toHaveCSS("position", "fixed");
    }
  },
);
