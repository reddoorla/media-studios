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
    await page.goto(path);
    const images = await page.locator("[data-media]").evaluateAll((els) =>
      els
        .map((el) => ({
          media: el.getAttribute("data-media")!,
          url: /background-image:\s*url\((['"]?)(.*?)\1\)/.exec(
            el.getAttribute("style") ?? "",
          )?.[2],
        }))
        // An element whose style names no background was never an image slot.
        .filter((i) => i.url !== undefined),
    );
    expect(images.length).toBeGreaterThan(0);
    expect(images.filter((i) => !i.url).map((i) => i.media)).toEqual([]);

    // The files this site serves itself must exist and be images. Prismic's are
    // Prismic's to serve, and a gate that fetches them fails on its bad day.
    const own = new Set(images.map((i) => i.url!).filter((url) => url.startsWith("/")));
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
    await page.goto("/");
    const band = page.locator('[data-link="https://www.theburbankportfolio.com/"]').first();
    const logo = band.locator('[data-media^="f4d5a5fe"]');
    await expect(logo).toBeVisible();
    // Decoding the address the element computes is the proof it can be drawn.
    const width = await logo.evaluate(async (el) => {
      const img = new Image();
      img.src = /url\("(.*)"\)/.exec(getComputedStyle(el).backgroundImage)?.[1] ?? "";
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
