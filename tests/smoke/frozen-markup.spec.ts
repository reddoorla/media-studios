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

// Svelte clears a page it cannot hydrate and draws it again. Each of these
// makes it, at a different point: the first before it has taken over the head,
// the second after, when clearing the page takes its stylesheet too.
const ALTERATIONS: Record<string, (html: string) => string> = {
  // What a minifying proxy does; the comments are the markers hydration walks by.
  "every comment stripped": (html) =>
    html
      .split("<!--")
      .map((part, i) => (i ? part.slice(part.indexOf("-->") + 3) : part))
      .join(""),
  // What an extension does.
  "an element added after the markup": (html) =>
    html.replace(/<style data-rd-phone>.*?<\/style>(<!--.*?-->)+/s, (style) => `${style}<i></i>`),
};

for (const [name, alter] of Object.entries(ALTERATIONS)) {
  test(
    `a page altered on the way still draws itself: ${name}`,
    { tag: "@smoke" },
    async ({ page }) => {
      const drawn = async (path: string) => {
        await page.goto(path, { waitUntil: "load" });
        await expect(page.locator("html[data-hydrated]")).toBeAttached();
        return page.evaluate(() => ({
          bands: document.querySelectorAll("#page-content > *").length,
          // Each once: Svelte can leave the server's copy beside its own.
          styles: [
            ...new Set([...document.querySelectorAll("style")].map((s) => s.textContent)),
          ].sort(),
        }));
      };
      // Nothing may be asked for to redraw it: a second request can fail too.
      const asked: string[] = [];
      await page.route("**/__data.json*", (route) => {
        asked.push(route.request().url());
        return route.abort();
      });
      for (const path of ["/", "/3333-empire"]) {
        const whole = await drawn(path);
        expect(whole.bands, path).toBeGreaterThan(0);
        // The element the parser wrote, to show that Svelte did start over.
        await page.addInitScript(() => {
          new MutationObserver((_, seen) => {
            const first = document.getElementById("page-content");
            if (!first) return;
            (window as unknown as { __first: Element }).__first = first;
            seen.disconnect();
          }).observe(document, { childList: true, subtree: true });
        });
        await page.route(
          (url) => url.pathname === path,
          async (route) => {
            const response = await route.fetch();
            await route.fulfill({ response, body: alter(await response.text()) });
          },
        );
        expect(await drawn(path), path).toEqual(whole);
        expect(
          await page.evaluate(
            () => (window as unknown as { __first: Element }).__first.isConnected,
          ),
          `${path} was redrawn`,
        ).toBe(false);
        // And the page's scripts are bound to the redrawn markup: its bar pins.
        await page.evaluate(() => window.scrollTo(0, 400));
        await expect(page.locator('nav[data-type="sticky"]')).toHaveCSS("position", "fixed");
      }
      expect(asked).toEqual([]);

      // `/` is still altered here. A link straight to a band still lands on it.
      await page.goto("about:blank");
      await drawn("/#page-block-6");
      await expect(page.locator("#page-block-6")).toBeInViewport();
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    },
  );
}
