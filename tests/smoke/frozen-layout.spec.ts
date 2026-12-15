import { expect, test, type Page } from "@playwright/test";

// The frozen pages' repairs to live's layout and navigation, checked as
// rendered (src/lib/frozen-page/enhance.ts; matching/LEDGER.md has each one's
// measurement against live). Each assertion is the visible outcome, not the
// rule's text, so a rule that is present but outranked still fails.

const BUILDINGS = ["3100-thornton", "2255-ontario", "2233-ontario", "3333-empire", "3355-empire"];

async function open(page: Page, width: number, path = "/") {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(path);
}

// Scaffold tier (untagged, review round 1): computed styles a designer may change.
test("the starter's base styles stay off the frozen page", async ({ page }) => {
  await open(page, 1280);
  const got = await page.evaluate(() => {
    const html = getComputedStyle(document.documentElement);
    const link = document.querySelector("#page-content a")!;
    return {
      gutter: html.scrollbarGutter,
      lineHeight: html.lineHeight,
      // Tailwind's preflight sets `a{text-decoration:inherit}`; live's links
      // keep the browser's underline.
      underline: getComputedStyle(link).textDecorationLine,
    };
  });
  expect(got).toEqual({ gutter: "auto", lineHeight: "normal", underline: "underline" });
});

test.describe("with scripting off", () => {
  test.use({ javaScriptEnabled: false });

  test(
    "the five building pages are reachable from the nav by keyboard",
    { tag: "@smoke" },
    async ({ page }) => {
      await open(page, 1280, "/3100-thornton");
      const list = page.locator("nav .navigation0-subHolder").first();
      await expect(list).toBeHidden();
      await page.locator("nav [data-subnav-target]").first().focus();
      await expect(list).toBeVisible();
      await page.keyboard.press("Tab");
      const focused = page.locator(":focus");
      await expect(focused).toHaveAttribute("href", "/3100-thornton");
      await expect(list).toBeVisible();
      for (const uid of BUILDINGS) {
        await expect(list.locator(`a[href="/${uid}"]`)).toBeVisible();
      }
    },
  );

  test(
    "a building page's band links land on the home page's bands",
    { tag: "@smoke" },
    async ({ page }) => {
      await open(page, 1280, "/2255-ontario");
      await page.locator("nav .navigation0h-d a.data-hashlink").nth(1).click();
      await expect(page).toHaveURL(/\/#page-block-4$/);
      await expect(page.locator("#page-block-4")).toBeInViewport();
    },
  );

  test(
    "clicking a building band or tile opens that building, as live's script does",
    { tag: "@smoke" },
    async ({ page }) => {
      await open(page, 1280, "/2233-ontario");
      await page.locator('[data-link="/3333-empire"]').first().click();
      await expect(page).toHaveURL(/\/3333-empire$/);
      await open(page, 390, "/");
      await page.locator('[data-link="/2255-ontario"]').first().click();
      await expect(page).toHaveURL(/\/2255-ontario$/);
    },
  );

  test(
    "the open phone menu lists the five buildings under Buildings",
    { tag: "@smoke" },
    async ({ page }) => {
      await open(page, 390, "/");
      await page.locator("#navigation0-menu label").click();
      const trigger = page.locator("nav .navigation0h-d [data-subnav-target]");
      await expect(trigger).toBeVisible();
      await trigger.click();
      for (const uid of BUILDINGS) {
        await expect(page.locator(`nav .navigation0h-d a[href="/${uid}"]`)).toBeVisible();
      }
    },
  );
});

// Scaffold tier (untagged): numbers measured on live 2026-12-15.
test("a phone page's hero starts where the 40px bar ends, as live's does", async ({ page }) => {
  for (const path of ["/", "/3100-thornton"]) {
    await open(page, 390, path);
    const gap = await page.evaluate(
      () =>
        document.querySelector("#page-block-0")!.getBoundingClientRect().top -
        document.querySelector("nav")!.getBoundingClientRect().bottom,
    );
    expect(Math.round(gap), path).toBe(0);
  }
});

test("the closed phone menu button sits 4px from the edge, as live's does", async ({ page }) => {
  await open(page, 390);
  const right = await page.evaluate(
    () => innerWidth - document.querySelector("#navigation0-menu")!.getBoundingClientRect().right,
  );
  expect(Math.round(right)).toBe(4);
});
