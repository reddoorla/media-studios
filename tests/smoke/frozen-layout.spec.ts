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

test(
  "after a band takes a visitor to the next building, the nav still follows the scroll",
  { tag: "@smoke" },
  async ({ page }) => {
    await open(page, 1280, "/3100-thornton");
    await page.waitForLoadState("networkidle");
    await page.locator('[data-link="/3355-empire"]').first().click();
    await expect(page).toHaveURL(/\/3355-empire$/);
    await page.mouse.wheel(0, 1500);
    await expect(page.locator("nav .navigation0h-d").first()).toBeInViewport();
  },
);

// The hero's play button opens the hero's own film, which is not the band's
// (enhance.ts `linkPlayButton`, FrozenPage.svelte): from the keyboard, focus
// goes to the film and comes back to the button.
test(
  "the hero's play button opens the hero's own film, which Escape closes",
  { tag: "@smoke" },
  async ({ page }) => {
    await open(page, 1280, "/");
    await page.waitForLoadState("networkidle");
    const band = await page.locator("#page-block-7 video").getAttribute("src");
    const glyph = page.locator("a.rd-play");
    await glyph.focus();
    await page.keyboard.press("Enter");
    const film = page.getByRole("dialog", { name: "Video" }).locator("video");
    await expect(film).toBeVisible();
    expect(await film.getAttribute("src")).not.toBe(band);
    await expect(film).toBeFocused();
    // Into the film's own controls, where no page key listener hears Escape
    // (review round 1, lens A); the dialog still closes.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(glyph).toBeFocused();
  },
);

test("the hero's film closes from its close button", { tag: "@smoke" }, async ({ page }) => {
  await open(page, 390, "/");
  await page.waitForLoadState("networkidle");
  await page.locator("a.rd-play").click();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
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
      await expect(page).toHaveURL(/\/#amenities$/);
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
    "the hero's play button links to the hero's own film, not the band's",
    { tag: "@smoke" },
    async ({ page }) => {
      await open(page, 1280, "/");
      const href = await page.locator("a.rd-play").getAttribute("href");
      const band = await page.locator("#page-block-7 video").getAttribute("src");
      expect(href).toMatch(/^https?:\/\//);
      expect(href).not.toBe(band);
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

test("the open phone menu's close button sits at the top, as live's does", async ({ page }) => {
  for (const [width, height] of [
    [390, 800],
    [320, 568],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.locator("#navigation0-menu label").click();
    await expect
      .poll(
        () =>
          page.evaluate(() =>
            Math.round(document.querySelector("#navigation0-menu")!.getBoundingClientRect().top),
          ),
        { message: `${width}x${height}` },
      )
      .toBe(10);
  }
});

test("the Buildings list shows each name on one line, as live's does", async ({ page }) => {
  for (const width of [1280, 900]) {
    await open(page, width, "/3100-thornton");
    await page.locator("nav .navigation0h-d [data-subnav-target]").first().hover();
    const rows = await page.$$eval("nav .navigation0h-d .navigation0-subHolder a", (links) =>
      links.map((a) => {
        // Line boxes of the name's text, not of the link: an inline-block
        // link is one box however many lines its text wraps to.
        const range = document.createRange();
        range.selectNodeContents(a);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      }),
    );
    expect(rows, String(width)).toEqual([1, 1, 1, 1, 1]);
  }
});

test("the open phone menu's links fill their rows and the page stays put, as live's do", async ({
  page,
}) => {
  await open(page, 390, "/");
  await page.locator("#navigation0-menu label").click();
  const width = await page
    .locator("nav .navigation0h-d a.data-hashlink")
    .first()
    .evaluate((a) => a.getBoundingClientRect().width);
  expect(width).toBeGreaterThan(300);
  await page.mouse.move(195, 700);
  await page.mouse.wheel(0, 1500);
  await page.waitForTimeout(300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test("the Buildings list's rows stay put on hover, as live's do", async ({ page }) => {
  await open(page, 1280, "/3100-thornton");
  await page.locator("nav .navigation0h-d [data-subnav-target]").first().hover();
  const links = page.locator("nav .navigation0h-d .navigation0-subHolder a");
  // The row under the hovered one: a border dropped on hover lifts it.
  const nextTop = () =>
    links.nth(1).evaluate((a) => {
      const range = document.createRange();
      range.selectNodeContents(a);
      return range.getBoundingClientRect().top;
    });
  const before = await nextTop();
  await links.first().hover();
  expect(await nextTop()).toBe(before);
});

test("the open phone menu's rows draw no rule on hover, as live's do", async ({ page }) => {
  await open(page, 390, "/");
  await page.locator("#navigation0-menu label").click();
  const row = page.locator("nav .navigation0h-d a.data-hashlink").first();
  await row.hover();
  const rule = await row.evaluate((a) => ({
    border: getComputedStyle(a).borderBottomWidth,
    before: getComputedStyle(a, "::before").content,
  }));
  expect(rule).toEqual({ border: "0px", before: "none" });
});

test("a tile's focus ring shows a white ring inside its dark one, so it shows on a dark caption", async ({
  page,
}) => {
  await open(page, 1280, "/2233-ontario");
  const tile = page.locator('a.rd-datalink[href="/3333-empire"]');
  await page.keyboard.press("Tab");
  await tile.focus();
  // Polled: the link's colours ease in, so the first frame reads transparent.
  await expect
    .poll(() => tile.evaluate((a) => getComputedStyle(a).boxShadow))
    .toMatch(/rgb\(0, 79, 115\)[^,]*inset.*rgb\(255, 255, 255\)[^,]*inset/);
});

test("the TBP FIT link's focus ring leaves its icon showing", async ({ page }) => {
  await open(page, 1280, "/");
  const link = page.locator('a.rd-datalink[href="http://tbpfit.com/"]');
  await page.keyboard.press("Tab");
  await link.focus();
  // Drawn outside the 20px link, not over it (polled: the ring eases in).
  await expect
    .poll(() =>
      link.evaluate((a) => ({
        outside: parseFloat(getComputedStyle(a).outlineOffset) > 0,
        shadow: getComputedStyle(a).boxShadow,
      })),
    )
    .toEqual({ outside: true, shadow: expect.not.stringContaining("inset") });
  await expect
    .poll(() => link.evaluate((a) => getComputedStyle(a).boxShadow))
    .toContain("rgb(255, 255, 255)");
});

test.describe("with motion allowed", () => {
  // The shared config asks every test for reduced motion, where nothing is
  // armed at all.
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("a building reached from the bottom of another still reveals its bands on scroll", async ({
    page,
  }) => {
    await open(page, 1280, "/2233-ontario");
    await page.mouse.move(640, 450);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    await page.locator('a.rd-datalink[href="/3333-empire"]').click();
    await page.waitForURL("**/3333-empire");
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect.poll(() => page.locator(".block-effects.rd-fx-wait").count()).toBeGreaterThan(0);
  });
});

test("the menu names its sections, without scripts", { tag: "@smoke" }, async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  for (const name of ["vision", "amenities", "burbank", "contact"]) {
    await expect(page.locator(`nav a[href="/#${name}"]`), name).not.toHaveCount(0);
    await expect(page.locator(`#${name}`), name).toHaveCount(1);
  }
  await expect(page.locator("nav a[href*='#page-block-']")).toHaveCount(0);
  await context.close();
});

// Untagged: it measures boxes, so it is scaffold tier.
test("each section link, and its old address, lands clear of the bar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const landed = (band: string) =>
    page.evaluate((id) => {
      const top = document.getElementById(id)!.getBoundingClientRect().top;
      const bar = document.querySelector("#navigation0")!.getBoundingClientRect().bottom;
      return top - bar >= -1 && top - bar < 80;
    }, band);
  for (const width of [1280, 900, 390]) {
    for (const [name, band] of [
      ["vision", "page-block-1"],
      ["amenities", "page-block-4"],
      ["burbank", "page-block-6"],
      ["contact", "page-block-12"],
    ] as const) {
      await open(page, width);
      await page.locator(`a[href="/#${name}"]`).first().dispatchEvent("click");
      await expect.poll(() => landed(band), { message: `#${name} at ${width}px` }).toBe(true);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect.poll(() => landed(band)).toBe(false);
      await page.evaluate((id) => (location.hash = id), band);
      await expect.poll(() => landed(band), { message: `#${band} at ${width}px` }).toBe(true);
    }
  }
});

// Chromium holds a section in place as the page above it changes; WebKit and
// Firefox do not always. The growth comes with the load event here, with
// Chromium's own hold switched off.
test(
  "a link opened straight to a section lands on it when the page above grows as it finishes loading",
  { tag: "@smoke" },
  async ({ page }) => {
    // It measures a box and is still @smoke: it compares the page with its own
    // scroll margin, so no change of size can turn it red, and a link that
    // misses is a client's bug.
    await page.route("**/held-until-started.png", async (route) => {
      // Landed, and the page's own script running: it is what pins the bar.
      await page.waitForFunction(
        () =>
          document.querySelector<HTMLElement>('nav[data-type="sticky"]')?.style.position ===
          "fixed",
      );
      await route.abort();
    });
    await page.addInitScript(() => {
      window.addEventListener("load", () => {
        document.documentElement.style.overflowAnchor = "none";
        const before = document.documentElement.scrollHeight;
        const late = document.createElement("div");
        late.style.height = "300px";
        document.getElementById("page-block-1")!.before(late);
        document.documentElement.dataset.grew = String(
          document.documentElement.scrollHeight - before,
        );
      });
      // A picture on its way holds the load event back.
      new Image().src = "/held-until-started.png";
    });
    await page.goto("/#burbank");
    await expect
      .poll(() => page.evaluate(() => Number(document.documentElement.dataset.grew ?? 0)))
      .toBeGreaterThan(100);
    // How far the page rests from where the section's own scroll margin puts
    // it, or from the page's end where that comes first.
    const off = () =>
      page.evaluate(() => {
        const target = document.getElementById("burbank")!;
        const wanted =
          target.getBoundingClientRect().top +
          window.scrollY -
          parseFloat(getComputedStyle(target).scrollMarginTop);
        const end = document.documentElement.scrollHeight - window.innerHeight;
        return Math.abs(window.scrollY - Math.min(wanted, end));
      });
    await expect.poll(off).toBeLessThanOrEqual(8);
  },
);
