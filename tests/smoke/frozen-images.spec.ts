import { expect, test } from "@playwright/test";

// No captured image may render blank. An image slot with no url renders
// `background-image:url('')`: the box, its size and its link are all there and
// nothing is drawn, so nothing else in the suite saw the Burbank Portfolio logo
// missing from every page (#20).

const PAGES = [
  "/",
  "/3100-thornton",
  "/2255-ontario",
  "/2233-ontario",
  "/3333-empire",
  "/3355-empire",
];

for (const path of PAGES) {
  test(`every captured image on ${path} has a file`, { tag: "@smoke" }, async ({ page }) => {
    // The markup is server-rendered: waiting for `load` would wait for every
    // photo and film Prismic serves.
    await page.goto(path, { waitUntil: "domcontentloaded" });
    // Every element that names a captured image, with the addresses its style
    // gives it: a missing background is as blank as an empty one.
    const images = await page.locator("[data-media]").evaluateAll((els) =>
      els.map((el) => ({
        media: el.getAttribute("data-media")!,
        urls: [...(el.getAttribute("style") ?? "").matchAll(/url\((['"]?)(.*?)\1\)/g)].map(
          (m) => m[2]!,
        ),
      })),
    );
    expect(images.length).toBeGreaterThan(0);
    const blank = images.filter((i) => i.urls.length === 0 || i.urls.includes(""));
    expect(blank.map((i) => i.media)).toEqual([]);

    // The files this site serves itself must exist and be images. Prismic's
    // are not fetched here, once per photo on six pages.
    const own = new Set(images.flatMap((i) => i.urls).filter((url) => url.startsWith("/")));
    for (const url of own) {
      const res = await page.request.get(url);
      expect(res.status(), url).toBe(200);
      expect(res.headers()["content-type"], url).toMatch(/^image\//);
    }
  });
}

test(
  "the Burbank Portfolio logo is drawn under A Property Within, and links there",
  { tag: "@smoke" },
  async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const band = page.locator('[data-link="https://www.theburbankportfolio.com/"]').first();
    const logo = band.locator('[data-media^="f4d5a5fe"]');
    await expect(logo).toBeVisible();
    // Decoding the address the element computes is the proof it can be drawn.
    const width = await logo.evaluate(async (el) => {
      const img = new Image();
      img.src = /url\("(.*?)"\)/.exec(getComputedStyle(el).backgroundImage)?.[1] ?? "";
      await img.decode();
      return img.naturalWidth;
    });
    expect(width).toBeGreaterThan(0);
    await expect(band.getByRole("link", { name: "The Burbank Portfolio" })).toHaveAttribute(
      "href",
      "https://www.theburbankportfolio.com/",
    );
  },
);
