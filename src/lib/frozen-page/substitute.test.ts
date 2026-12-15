import { describe, expect, it } from "vitest";
import { substitute, styleTag, ANY_TOKEN_RE, DECORATIVE_MEDIA, type SlotValue } from "./substitute";
import { frozenArtifacts } from "./artifacts";
import { enhanceFrozenHtml, renderFrozen } from "./enhance";
import { readFileSync } from "node:fs";

const vals = (o: Record<string, SlotValue>) => new Map(Object.entries(o));

describe("substitute", () => {
  it("replaces text tokens", () => {
    const out = substitute("<h1>⟦t:s0.t0⟧</h1>", vals({ "s0.t0": { text: "Hello" } }));
    expect(out).toBe("<h1>Hello</h1>");
  });

  it("replaces background-image tokens with a quoted url (comma-safe)", () => {
    const out = substitute(
      `<div style="background-image:url(⟦i:s0.i0⟧)"></div>`,
      vals({ "s0.i0": { url: "https://img/x.jpg?auto=format,compress" } }),
    );
    expect(out).toContain(`url('https://img/x.jpg?auto=format,compress')`);
  });

  it("replaces bare image tokens in src/href", () => {
    const out = substitute(
      `<video src="⟦i:s1.i0⟧"></video>`,
      vals({ "s1.i0": { url: "https://cdn/v.mp4" } }),
    );
    expect(out).toBe(`<video src="https://cdn/v.mp4"></video>`);
  });

  it("resolves a missing key to empty and never leaves a raw token", () => {
    const out = substitute(
      "<p>⟦t:missing⟧</p><i style='background-image:url(⟦i:gone⟧)'></i>",
      vals({}),
    );
    expect(ANY_TOKEN_RE.test(out)).toBe(false);
  });
});

describe("styleTag", () => {
  it("wraps css in a style element", () => {
    expect(styleTag(".x{color:red}")).toBe("<style>.x{color:red}</style>");
  });

  describe("alt text on background images", () => {
    const tpl =
      `<div class="img" data-media="a.jpg" style="width: 10px;background-image:url(⟦i:s0.i0⟧)"><div class="mediaRatio"></div></div>` +
      `<div class="img" style="background-image:url(⟦i:s0.i1⟧)"></div>`;

    it("makes an image with alt text an img with that name", () => {
      const out = substitute(
        tpl,
        new Map([
          ["s0.i0", { url: "https://images.prismic.io/a.jpg", alt: 'Lobby "east" & desk' }],
          ["s0.i1", { url: "https://images.prismic.io/b.png", alt: "" }],
        ]),
      );
      const doc = new DOMParser().parseFromString(out, "text/html");
      const [named, decorative] = [...doc.querySelectorAll<HTMLElement>(".img")];
      expect(named!.getAttribute("role")).toBe("img");
      expect(named!.getAttribute("aria-label")).toBe('Lobby "east" & desk');
      expect(named!.getAttribute("style")).toContain("url('https://images.prismic.io/a.jpg')");
      // Empty alt is decorative: nothing names it, as nothing names a CSS background.
      expect(decorative!.hasAttribute("role")).toBe(false);
      expect(decorative!.hasAttribute("aria-label")).toBe(false);
    });

    it("leaves an image with no slot value unnamed", () => {
      const out = substitute(tpl, new Map());
      expect(out).not.toContain("role=");
      expect(out).not.toContain("⟦");
    });
  });
});

describe("substitute — editor-typed URLs", () => {
  const one = (template: string, url: string) =>
    substitute(template, new Map<string, SlotValue>([["k", { url }]]));

  it("cannot break out of a video src attribute", () => {
    const out = one('<video src="⟦i:k⟧" controls>', 'https://x/a.mp4" onloadstart="alert(1)');
    expect(out).toBe('<video src="https://x/a.mp4&quot; onloadstart=&quot;alert(1)" controls>');
  });

  it("cannot break out of a CSS url() or its style attribute", () => {
    const out = one(
      '<div style="background-image: url(⟦i:k⟧);">',
      'https://x/a.png\') ;" onmouseover="alert(1)',
    );
    expect(out).not.toMatch(/onmouseover="/);
    expect(out).toMatch(
      /^<div style="background-image: url\('https:\/\/x\/a\.png%27%29%20;%22%20onmouseover=%22alert%281%29'\);">$/,
    );
  });

  it("cannot break out through an entity the HTML parser decodes", () => {
    const out = one(
      '<div style="background-image: url(⟦i:k⟧);">',
      "https://x/a.png&apos;&#41;;position:fixed;x:&apos;",
    );
    // Every & reaches the parser as &amp;, so no entity decodes into a quote
    // or a parenthesis that would close the url().
    expect(out.match(/&(?!amp;)/g)).toBeNull();
    expect(out).toBe(
      "<div style=\"background-image: url('https://x/a.png&amp;apos;&amp;#41;;position:fixed;x:&amp;apos;');\">",
    );
  });

  it("keeps a Prismic image URL's query string intact once the attribute is parsed", () => {
    const url = "https://images.prismic.io/r/a.png?auto=format,compress&rect=0,0,10,10&w=10&h=10";
    const out = one('<div style="background-image: url(⟦i:k⟧);">', url);
    expect(out).toContain(`url('${url.replace(/&/g, "&amp;")}')`);
  });

  it("drops a URL that is not http(s) or root-relative", () => {
    expect(one('<video src="⟦i:k⟧">', "javascript:alert(1)")).toBe('<video src="">');
  });

  it("keeps a root-relative URL (the self-hosted film)", () => {
    expect(one('<video src="⟦i:k⟧">', "/media/film.mp4")).toBe('<video src="/media/film.mp4">');
  });
});

describe("substitute — decorative images", () => {
  // Every image tag in every committed template, with the media file it shows.
  const tags = Object.entries(frozenArtifacts).flatMap(([uid, { template }]) =>
    [...template.matchAll(/<[a-z][^>]*\bdata-media="([^"]+)"[^>]*url\(⟦i:([^⟧]+)⟧\)[^>]*>/g)].map(
      (m) => ({ uid, tag: m[0], media: m[1]!, key: m[2]! }),
    ),
  );
  const decorative = tags.filter((t) => DECORATIVE_MEDIA.has(t.media));
  const withAlt = (key: string) =>
    new Map<string, SlotValue>([[key, { url: "https://x/i.png", alt: "Typed by an editor" }]]);

  it("finds the record's decorative images in the templates", () => {
    // The amenity icons, the outline drawings, the rules and the arrows, on
    // every page: not a list of five icons on one.
    expect(new Set(decorative.map((t) => t.uid)).size).toBe(6);
    expect(decorative.length).toBeGreaterThan(20);
  });

  it("never names a decorative image, whatever alt an editor gives it", () => {
    for (const { tag, key } of decorative) {
      const out = substitute(tag, withAlt(key));
      expect(out, tag).not.toContain("aria-label");
      expect(out, tag).not.toContain('role="img"');
    }
  });

  it("keeps decorative-media.json in step with the alt-text record", () => {
    const record = JSON.parse(readFileSync("scripts/seed/alt-text.json", "utf8")) as Record<
      string,
      { decorative?: boolean }
    >;
    const fromRecord = Object.keys(record).filter((m) => record[m]!.decorative);
    expect([...DECORATIVE_MEDIA].sort()).toEqual(fromRecord.sort());
  });

  it("never makes an element that holds a link an image", () => {
    // axe nested-interactive: an image's content is presentational, so a link
    // inside a role="img" element is hidden from assistive technology.
    for (const [uid, { template }] of Object.entries(frozenArtifacts)) {
      const values = new Map<string, SlotValue>(
        tags
          .filter((t) => t.uid === uid)
          .map((t) => [t.key, { url: "https://x/i.png", alt: "Alt" }]),
      );
      const doc = new DOMParser().parseFromString(renderFrozen(template, values), "text/html");
      expect([...doc.querySelectorAll('[role="img"] a')].length, uid).toBe(0);
      // Exactly the named backgrounds that hold a link get their alt on an
      // empty child beside it (1 on home: the hero under its play button; 2 on
      // a building: its two tiles). Counted from the repaired template's own DOM, so a
      // looser link test (any later link) or a stricter one shows here.
      const tpl = new DOMParser().parseFromString(enhanceFrozenHtml(template), "text/html");
      const holders = [...tpl.querySelectorAll<HTMLElement>("[style*='url(⟦i:']")].filter(
        (el) => !DECORATIVE_MEDIA.has(el.dataset.media ?? "") && el.querySelector("a"),
      );
      expect(holders.length, uid).toBe(uid === "home" ? 1 : 2);
      expect(doc.querySelectorAll('span[role="img"]').length, uid).toBe(holders.length);
      // The alt is kept, on an empty child beside the link.
      if (uid !== "home") continue;
      expect(
        doc.querySelector('#page-block-0 > span[role="img"]')?.getAttribute("aria-label"),
      ).toBe("Alt");
    }
  });

  it("names each building once on home: its tile's link, not its drawn name as well", () => {
    const values = new Map<string, SlotValue>(
      tags
        .filter((t) => t.uid === "home")
        .map((t) => [t.key, { url: "https://x/i.png", alt: "Alt" }]),
    );
    const doc = new DOMParser().parseFromString(
      renderFrozen(frozenArtifacts.home!.template, values),
      "text/html",
    );
    const tiles = [...doc.querySelectorAll<HTMLAnchorElement>('a.rd-datalink[href^="/"]')];
    expect(tiles).toHaveLength(5);
    for (const a of tiles) {
      expect(a.getAttribute("aria-label"), a.href).toBeTruthy();
      expect(a.parentElement!.querySelectorAll('[role="img"]'), a.href).toHaveLength(0);
    }
  });

  it("names every other image from its alt", () => {
    const named = tags.filter((t) => !DECORATIVE_MEDIA.has(t.media));
    expect(named.length).toBeGreaterThan(0);
    for (const { tag, key } of named) {
      expect(substitute(tag, withAlt(key)), tag).toContain('aria-label="Typed by an editor"');
    }
  });
});

describe("substitute — live's image widths", () => {
  const tag = '<div data-size="600" style="background-image:url(⟦i:k⟧)">';
  const sized = (url: string, width?: number) =>
    substitute(tag, new Map([["k", { url, width, height: width ? width / 2 : undefined }]]));

  it("asks Prismic for the width live serves, not the original", () => {
    expect(sized("https://images.prismic.io/r/a.jpg?auto=format,compress", 5000)).toContain(
      "a.jpg?auto=format,compress&amp;w=600')",
    );
    // Size unknown: still capped.
    expect(sized("https://images.prismic.io/r/a.jpg")).toContain("a.jpg?w=600')");
  });

  it("leaves an image no wider than that, a width the url names, and other hosts alone", () => {
    expect(sized("https://images.prismic.io/r/a.jpg", 600)).toContain("a.jpg')");
    expect(sized("https://images.prismic.io/r/a.jpg?rect=0,0,10,10&w=300&h=300", 5000)).toContain(
      "w=300&amp;h=300')",
    );
    expect(sized("https://example.com/a.jpg", 5000)).toContain("example.com/a.jpg')");
  });

  it("caps a photo whose original is wider than live ever serves at 1920", () => {
    // 3100 Thornton's hero: its tag records the original's 4950.
    const hero = '<div data-size="4950" style="background-image:url(⟦i:k⟧)">';
    const out = substitute(
      hero,
      new Map([
        ["k", { url: "https://images.prismic.io/r/h.jpg?auto=format", width: 4950, height: 2599 }],
      ]),
    );
    expect(out).toContain("h.jpg?auto=format&amp;w=1920')");
  });

  it("caps every image on every page at its tag's width", () => {
    for (const [uid, { template }] of Object.entries(frozenArtifacts)) {
      const keys = [...template.matchAll(/url\(⟦i:([^⟧]+)⟧\)/g)].map((m) => m[1]!);
      const values = new Map<string, SlotValue>(
        keys.map((k) => [
          k,
          { url: `https://images.prismic.io/r/${k}.jpg`, width: 9000, height: 6000 },
        ]),
      );
      const out = substitute(template, values);
      const urls = [...out.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]!);
      expect(urls.length, uid).toBe(keys.length);
      for (const u of urls) expect(u, uid).toMatch(/[?&]amp;w=\d+$|[?]w=\d+$/);
    }
  });
});

describe("substitute — live's image crops", () => {
  const hero = frozenArtifacts["2233-ontario"]!.template.match(
    /<[a-z][^>]*data-opt="crop:1920x1000x0x0"[^>]*url\(⟦i:([^⟧]+)⟧\)[^>]*>/,
  )!;
  const out = (url: string, width?: number, height?: number) =>
    substitute(hero[0], new Map([[hero[1]!, { url, width, height }]]));

  it("crops 2233 Ontario's published hero (1920x1080) as live serves it", () => {
    expect(out("https://images.prismic.io/r/hero.jpg?auto=format,compress", 1920, 1080)).toContain(
      "hero.jpg?auto=format,compress&amp;rect=0,0,1920,1000",
    );
  });

  it("scales the crop to a larger photo an editor puts in its place", () => {
    // The same share of the width from the same corner: 4908/1920 of 1920x1000.
    expect(out("https://images.prismic.io/r/big.jpg?auto=format", 4908, 2761)).toContain(
      "big.jpg?auto=format&amp;rect=0,0,4908,2556&amp;w=1920",
    );
  });

  it("keeps a crop the editor made in Prismic", () => {
    const html = out(
      "https://images.prismic.io/r/hero.jpg?rect=10,20,300,200&w=300&h=200",
      1920,
      1080,
    );
    expect(html).toContain("hero.jpg?rect=10,20,300,200&amp;w=300&amp;h=200')");
    expect(html).not.toContain("1920,1000");
  });

  it("leaves the photo uncropped when its size is unknown or the crop does not fit", () => {
    expect(out("https://images.prismic.io/r/a.jpg", undefined, undefined)).not.toContain("rect=");
    // A wide strip: 1920/1920 of its width is 1000 tall, but it is 600 tall.
    expect(out("https://images.prismic.io/r/strip.jpg", 1920, 600)).not.toContain("rect=");
  });

  it("counts live's crop in pixels of the tag's data-size", () => {
    // A crop made on a 2400-wide original, shown here on a 1200-wide photo:
    // half of each number, not the crop's own x + w.
    const tag =
      '<div data-size="2400" data-opt="crop:1000x500x200x100" style="background-image:url(⟦i:k⟧)">';
    expect(
      substitute(
        tag,
        new Map([["k", { url: "https://images.prismic.io/r/a.jpg", width: 1200, height: 800 }]]),
      ),
    ).toContain("a.jpg?rect=100,50,500,250");
  });

  it("leaves an image on any other host as it is", () => {
    expect(out("https://example.com/hero.jpg", 1920, 1080)).toContain(
      "url('https://example.com/hero.jpg')",
    );
  });
});
