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
