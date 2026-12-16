import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  PAGES,
  TITLES,
  FILM,
  FILM_SOURCE,
  buildSlots,
  decodeHtmlText,
  mediaFile,
  pageData,
  templateSlots,
} from "./seed-frozen-pages.mjs";

// The seed's document data, built from the committed freezes exactly as a run
// builds it, with a stand-in asset library: one uploaded asset per media file
// the freezes place, so every image a run would bind is bound here.
const read = (path: string) => readFileSync(path, "utf8");
const altText = JSON.parse(read("scripts/seed/alt-text.json"));
const pages = Object.fromEntries(
  PAGES.map((uid: string) => [
    uid,
    {
      template: read(`src/lib/frozen-page/frozen/${uid}.html`),
      freeze: JSON.parse(read(`matching/spec/freeze/${uid}.slots.json`)),
    },
  ]),
);
/** The two images live never serves (HTTP 403/500 on both hosts): no upload. */
const UNSERVED = new Set([
  "bf56be7d-863c-4f44-8247-6d92ea7762a9.png",
  "f4d5a5fe-fd7a-49f2-a4d9-4d5eceb6c3b9.png",
]);
const assets = new Map<string, { id: string; url: string }>();
for (const { freeze } of Object.values(pages) as { freeze: { slots: { url?: string }[] } }[]) {
  for (const s of freeze.slots) {
    const file = mediaFile(s.url);
    if (file && !UNSERVED.has(file) && file !== FILM_SOURCE)
      assets.set(file, {
        id: `asset-${file}`,
        url: `https://images.prismic.io/media-studios/${file}`,
      });
  }
}
const film = { id: "film", url: `https://images.prismic.io/media-studios/${FILM}` };
const data = (uid: string) => pageData(uid, { ...pages[uid], assets, film, altText });
type Slot = {
  key: string;
  kind: string;
  text: { text: string }[];
  image: { id?: string; alt?: string };
  media_url: string | null;
};
const slots = (uid: string) => data(uid).slots as Slot[];

describe("decodeHtmlText", () => {
  it("decodes the entities a serializer writes into text", () => {
    expect(decodeHtmlText("Airport &amp; Regional")).toBe("Airport & Regional");
    expect(decodeHtmlText("&lt;b&gt; &quot;x&quot; &#39;y&#x27; a&nbsp;b")).toBe(
      "<b> \"x\" 'y' a b",
    );
  });

  it("leaves text with no entity, and an unknown name, as they are", () => {
    expect(decodeHtmlText("3100 Thornton")).toBe("3100 Thornton");
    expect(decodeHtmlText("&bogus;")).toBe("&bogus;");
  });
});

describe("the six documents", () => {
  it("are live's six pages", () => {
    expect([...PAGES].sort()).toEqual(
      [
        "home",
        "3100-thornton",
        "2255-ontario",
        "2233-ontario",
        "3333-empire",
        "3355-empire",
      ].sort(),
    );
  });

  it.each([
    // uid, slots, images bound, text — the counts the PR body reports
    ["home", 151, 56, 88],
    ["3100-thornton", 54, 19, 33],
    ["2255-ontario", 48, 16, 30],
    ["2233-ontario", 48, 16, 30],
    ["3333-empire", 48, 16, 30],
    ["3355-empire", 48, 16, 30],
  ])("%s has %i slots, %i images bound and %i text", (uid, total, bound, text) => {
    const s = slots(uid as string);
    expect(s).toHaveLength(total as number);
    expect(s.filter((x) => x.image.id)).toHaveLength(bound as number);
    expect(s.filter((x) => x.kind === "text")).toHaveLength(text as number);
  });

  it.each(PAGES)("%s fills every token its template names, once", (uid) => {
    expect(slots(uid).map((s) => s.key)).toEqual(
      templateSlots(pages[uid].template).map((s: { key: string }) => s.key),
    );
  });

  it.each(PAGES)("%s holds plain text, with no HTML entity left in it", (uid) => {
    const texts = slots(uid).flatMap((s) => s.text.map((t) => t.text));
    expect(texts.filter((t) => /&(?:#\d+|#x[0-9a-f]+|\w+);/i.test(t))).toEqual([]);
  });

  it("writes live's ampersands as ampersands", () => {
    const texts = PAGES.flatMap((uid: string) =>
      slots(uid).flatMap((s) => s.text.map((t) => t.text)),
    );
    expect(texts).toContain(
      "Walking distance and/or shuttle bus service to Hollywood Burbank Airport & Regional Transportation Hub, Metro Link, Marriott Hotel & Burbank Convention Center.",
    );
  });

  it("binds the film to the home page's video slot", () => {
    expect(slots("home").filter((s) => s.media_url)).toEqual([
      expect.objectContaining({ kind: "image", media_url: film.url }),
    ]);
  });

  it("gives every bound image its written alt text, or none for a decorative one", () => {
    for (const uid of PAGES) {
      for (const s of slots(uid).filter((x) => x.image.id)) {
        const file = s.image.id!.replace(/^asset-/, "");
        const entry = altText[file];
        expect(entry, file).toBeDefined();
        expect(s.image.alt, file).toBe(entry.decorative ? "" : entry.alt);
        if (!entry.decorative) expect(entry.alt.trim(), file).not.toBe("");
      }
    }
  });

  it("titles home with the site's name and each building with its own", () => {
    expect(TITLES.home).toBe("Media Studios");
    for (const uid of PAGES.filter((u: string) => u !== "home")) {
      expect(data(uid).meta_title).toBe(pages[uid].freeze.metaTitle);
    }
  });

  it("refuses a template token the freeze has no slot for", () => {
    expect(() => buildSlots({ template: "⟦t:nope⟧", freeze: [], assets, film, altText })).toThrow(
      /no slot nope/,
    );
  });
});
