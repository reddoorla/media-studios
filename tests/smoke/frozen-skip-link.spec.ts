import { expect, test } from "@playwright/test";

// The frozen pages render without the app's chrome (src/routes/+layout.svelte),
// so each carries its own skip link. It must be the first Tab stop and move
// focus to the bands' container, which enhance.ts marks role="main" (WCAG 2.4.1).
for (const path of ["/", "/3100-thornton"]) {
  test(
    `${path}: the first Tab stop skips to the main landmark`,
    { tag: "@smoke" },
    async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('#page-content[role="main"]')).toHaveCount(1);
      await page.keyboard.press("Tab");
      const skip = page.locator(":focus");
      await expect(skip).toHaveText("Skip to main content");
      await expect(skip).toHaveAttribute("href", "#page-content");
      await page.keyboard.press("Enter");
      await expect(page.locator("#page-content")).toBeFocused();
      // The target clears the fixed nav rather than sliding under it.
      expect(await page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(0);
    },
  );
}
