import { describe, it, expect } from "vitest";
import {
  decodeCfEmail,
  rewriteCfEmails,
  enhanceFrozenHtml,
  renderFrozen,
  linkDataLinks,
  DATA_LINK_NAMES,
  FILM_BAND,
  HERO_FILM_SLOT,
  FROZEN_ENHANCE_CSS,
  markMainLandmark,
  fixMenuButton,
  homeNavAnchors,
  focusableSubnav,
  darkenLightGrounds,
  darkenForWhite,
  whiteOn,
  dropGoogleFonts,
  emptyMapMount,
  PORTFOLIO_LINK_NAME,
  filmStill,
} from "./enhance";
import { frozenArtifacts } from "./artifacts";
import { readFileSync } from "node:fs";

describe("decodeCfEmail", () => {
  it("decodes a real payload from the-pointe's footer", () => {
    expect(decodeCfEmail("7e2a111a1a503a11101b073e1d1c0c1b501d1113")).toBe("Todd.Doney@cbre.com");
  });
});

describe("rewriteCfEmails", () => {
  it("turns email-protection hrefs into mailto: and fills placeholder text", () => {
    const html =
      '<a class="footer0ullia" href="/cdn-cgi/l/email-protection#7e2a111a1a503a11101b073e1d1c0c1b501d1113">' +
      '<span class="__cf_email__" data-cfemail="7e2a111a1a503a11101b073e1d1c0c1b501d1113">[email&#160;protected]</span></a>';
    const out = rewriteCfEmails(html);
    expect(out).toContain('href="mailto:Todd.Doney@cbre.com"');
    expect(out).toContain(">Todd.Doney@cbre.com<");
    expect(out).not.toContain("email&#160;protected");
    expect(out).not.toContain("cdn-cgi");
  });
});

describe("enhanceFrozenHtml + css", () => {
  it("repairs the email links on the way out", () => {
    const html =
      '<a href="/cdn-cgi/l/email-protection#7e2a111a1a503a11101b073e1d1c0c1b501d1113">mail</a>';
    expect(enhanceFrozenHtml(html)).toContain('href="mailto:Todd.Doney@cbre.com"');
  });
});

// Every page of the site, as committed: the home page and the five buildings.
const PAGES = Object.keys(frozenArtifacts).sort();
const templateOf = (uid: string) => frozenArtifacts[uid]!.template;
/** The footer portfolio logo's image slot, per template. */
const PORTFOLIO_LOGO: Record<string, string> = {
  home: "h.i20",
  "3100-thornton": "h.i16",
  "2255-ontario": "h.i13",
  "2233-ontario": "h.i13",
  "3333-empire": "h.i13",
  "3355-empire": "h.i13",
};

it("has the six pages live has", () => {
  expect(PAGES).toEqual(
    ["2233-ontario", "2255-ontario", "3100-thornton", "3333-empire", "3355-empire", "home"].sort(),
  );
});

describe.each(PAGES)("the render-time patches on %s", (uid) => {
  const template = templateOf(uid);
  // Rendered as production renders it (renderFrozen: the repairs, then the
  // slot values). With no
  // slot values every image is empty, which is what live shows for the
  // footer's two broken images.
  const page = () =>
    new DOMParser().parseFromString(renderFrozen(template, new Map()), "text/html");

  it("asks no other host for anything: fonts are self-hosted, the dead map is emptied", () => {
    // The freeze carries live's Google Fonts link and Google's map error icon.
    expect(template).toMatch(/<link\b[^>]*fonts\.googleapis\.com/);
    const out = renderFrozen(template, new Map());
    const hosts = [...out.matchAll(/(?:src|href)="(https?:)?\/\/([^/"]+)/g)].map((m) => m[2]);
    expect(hosts.filter((h) => /google|gstatic|blux|cloudfront|typekit/.test(h!))).toEqual([]);
  });

  it("names the footer's portfolio link when its logo is empty", () => {
    const link = page().querySelector('footer a[href="https://www.theburbankportfolio.com/"]');
    expect(link?.getAttribute("aria-label")).toBe(PORTFOLIO_LINK_NAME);
  });

  it("leaves the portfolio link's name to its logo once the logo has alt text", () => {
    const key = PORTFOLIO_LOGO[uid]!;
    expect(template).toContain(`⟦i:${key}⟧`);
    const html = renderFrozen(
      template,
      new Map([[key, { url: "https://images.prismic.io/l.png", alt: "The Burbank Portfolio" }]]),
    );
    const doc = new DOMParser().parseFromString(html, "text/html");
    const link = doc.querySelector('footer a[href="https://www.theburbankportfolio.com/"]');
    expect(link?.hasAttribute("aria-label")).toBe(false);
    expect(link?.querySelector('[role="img"]')?.getAttribute("aria-label")).toBe(
      "The Burbank Portfolio",
    );
  });

  it("links the privacy policy from the footer", () => {
    const links = [...page().querySelectorAll<HTMLAnchorElement>("footer a")];
    expect(links.map((a) => a.getAttribute("href"))).toContain("/privacy");
  });

  it("keeps the two leasing emails as working mailto links", () => {
    const hrefs = [...page().querySelectorAll<HTMLAnchorElement>("footer a")].map((a) =>
      a.getAttribute("href"),
    );
    expect(hrefs.filter((h) => h?.startsWith("mailto:"))).toHaveLength(2);
    expect(hrefs.some((h) => h?.includes("/cdn-cgi/"))).toBe(false);
  });

  it("points the nav's band links at the home page's bands, as live's /#N links do", () => {
    const hrefs = [...page().querySelectorAll<HTMLAnchorElement>("nav a.data-hashlink")].map((a) =>
      a.getAttribute("href"),
    );
    expect(hrefs).toEqual(["/#vision", "/#amenities", "/#burbank", "/#contact"]);
  });

  it("makes the Buildings trigger focusable, so its five links can be reached", () => {
    const trigger = page().querySelector("nav [data-subnav-target]");
    expect(trigger?.getAttribute("tabindex")).toBe("0");
    const links = [...(trigger?.parentElement?.querySelectorAll("a") ?? [])].map((a) =>
      a.getAttribute("href"),
    );
    expect(links).toEqual([
      "/3100-thornton",
      "/2255-ontario",
      "/2233-ontario",
      "/3333-empire",
      "/3355-empire",
    ]);
  });

  it("names the menu toggle", () => {
    expect(template).toMatch(/<input id="navigation0-menuicon" type="checkbox" style/);
    expect(enhanceFrozenHtml(template)).toContain(
      'id="navigation0-menuicon" type="checkbox" aria-label="Menu"',
    );
  });

  it("marks the bands' container as the main landmark", () => {
    expect(enhanceFrozenHtml(template)).toContain(
      '<div id="page-content" role="main" tabindex="-1">',
    );
  });

  it("makes every data-link tile a link to where live's script sends it", () => {
    const tiles = [...page().querySelectorAll<HTMLElement>("[data-link]")].filter(
      (el) => !el.parentElement?.closest("[data-link]"),
    );
    expect(tiles.length).toBeGreaterThan(0);
    for (const tile of tiles) {
      const link = tile.querySelector<HTMLAnchorElement>(":scope > a.rd-datalink");
      expect(link?.getAttribute("href"), tile.id).toBe(tile.getAttribute("data-link"));
      expect(link?.getAttribute("aria-label"), tile.id).toBe(
        DATA_LINK_NAMES[tile.getAttribute("data-link")!],
      );
    }
    // One link per tile: the bar and label nested in a band share it, and are
    // silent beside it, so its name is heard once.
    expect(page().querySelectorAll("a.rd-datalink:not(.rd-play)")).toHaveLength(tiles.length);
    // A named photo tile's caption text is silent: the link names it. Read
    // from the template, where each caption is still its slot token.
    const raw = new DOMParser().parseFromString(enhanceFrozenHtml(template), "text/html");
    for (const a of raw.querySelectorAll<HTMLElement>(
      "[data-bgmedia] > a.rd-datalink[aria-label]",
    )) {
      const walker = raw.createTreeWalker(a.parentElement!, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent!.includes("⟦t:")) continue;
        expect(
          n.parentElement!.closest('[aria-hidden="true"]'),
          a.parentElement!.id,
        ).not.toBeNull();
      }
    }
  });
});

describe("the repairs never touch text an editor types", () => {
  const template =
    '<div style="background: linear-gradient(rgb(255, 255, 255), rgb(0, 0, 0));"><p>⟦t:k⟧</p></div>';
  const typed = (text: string) => renderFrozen(template, new Map([["k", { text }]]));

  it("leaves an email-protection href in slot text as text", () => {
    // XOR key 0x7e over `x"><img src=x onerror=alert(1)><a "`.
    const hex =
      "7e" +
      [...'x"><img src=x onerror=alert(1)><a "']
        .map((c) => (c.charCodeAt(0) ^ 0x7e).toString(16).padStart(2, "0"))
        .join("");
    const text = `Call us href="/cdn-cgi/l/email-protection#${hex}"`;
    const doc = new DOMParser().parseFromString(typed(text), "text/html");
    expect(doc.querySelector("img")).toBeNull();
    expect(doc.querySelector("p")?.textContent).toBe(text);
  });

  it("leaves a gradient in slot text as typed", () => {
    const text = "linear-gradient(rgb(200, 220, 240), rgb(1, 2, 3))";
    expect(typed(text)).toContain(`<p>${text}</p>`);
  });

  it("does link a data-link only from the template", () => {
    expect(typed('<div data-link="/x">')).not.toContain("rd-datalink");
  });
});

describe("linkPlayButton", () => {
  const HERO_FILM = "https://media-studios.cdn.prismic.io/media-studios/hero-film-720.mp4";
  const playLink = (values: Map<string, { url?: string }>) =>
    new DOMParser()
      .parseFromString(renderFrozen(frozenArtifacts.home!.template, values), "text/html")
      .querySelector<HTMLAnchorElement>("[data-expand-item-ref] > a.rd-play");

  it("links the home hero's play button to the hero's own film, which a script opens in place", () => {
    const link = playLink(new Map([[HERO_FILM_SLOT, { url: HERO_FILM }]]));
    expect(link?.getAttribute("href")).toBe(HERO_FILM);
    expect(link?.hasAttribute("data-rd-film")).toBe(true);
    expect(link?.getAttribute("aria-label")).toBeTruthy();
  });

  it("goes to the band's film while the hero's slot holds none", () => {
    const link = playLink(new Map());
    expect(link?.getAttribute("href")).toBe(`#${FILM_BAND}`);
    expect(link?.hasAttribute("data-rd-film")).toBe(false);
  });

  it("never links an unsafe url", () => {
    const link = playLink(new Map([[HERO_FILM_SLOT, { url: "javascript:alert(1)" }]]));
    expect(link?.getAttribute("href")).toBe(`#${FILM_BAND}`);
  });

  it("keeps an editor's url whole, `$` and quotes included", () => {
    const url = 'https://example.com/a$&b"c.mp4';
    expect(playLink(new Map([[HERO_FILM_SLOT, { url }]]))?.getAttribute("href")).toBe(url);
  });

  it("adds nothing to a building page, which has no film", () => {
    expect(
      renderFrozen(templateOf("3100-thornton"), new Map([[HERO_FILM_SLOT, { url: HERO_FILM }]])),
    ).not.toContain("rd-play");
  });
});

describe("linkDataLinks", () => {
  it("skips a target that is not http(s) or root-relative", () => {
    const html = '<div id="a" data-link="javascript:alert(1)">';
    expect(linkDataLinks(html)).toBe(html);
  });

  it("hides a named photo tile's caption bar, which its link already names", () => {
    // 2255 Ontario's bars carry no data-link of their own; the others' do.
    for (const bar of ['class="blocks1"', 'class="blocks1" data-link="/3355-empire"']) {
      const out = linkDataLinks(
        `<div id="t" data-link="/3355-empire" data-bgmedia="1"><div id="t-item-0" ${bar}><div class="block-body">3355 Empire</div></div></div>`,
      );
      const doc = new DOMParser().parseFromString(out, "text/html");
      expect(doc.querySelector("#t > a")?.getAttribute("aria-label"), bar).toBe("3355 Empire");
      expect(doc.querySelector("#t-item-0")?.getAttribute("aria-hidden"), bar).toBe("true");
    }
  });

  it("leaves an unnamed tile's caption readable", () => {
    const out = linkDataLinks(
      '<div id="t" data-link="/elsewhere" data-bgmedia="1"><div id="t-item-0" class="blocks1">Caption</div></div>',
    );
    const doc = new DOMParser().parseFromString(out, "text/html");
    expect(doc.querySelector("#t-item-0")?.hasAttribute("aria-hidden")).toBe(false);
  });

  it("leaves the first block of a named tile that is not a photo readable", () => {
    // Without a photo behind it the block is the tile's own content, not a
    // caption bar the link repeats (#11).
    const out = linkDataLinks(
      '<div id="t" data-link="/3355-empire"><div id="t-item-0" class="blocks1">Text</div></div>',
    );
    const doc = new DOMParser().parseFromString(out, "text/html");
    expect(doc.querySelector("#t > a")?.getAttribute("aria-label")).toBe("3355 Empire");
    expect(doc.querySelector("#t-item-0")?.hasAttribute("aria-hidden")).toBe(false);
  });

  it("gives an unnamed target a pointer-only link, kept out of the tab order", () => {
    expect(linkDataLinks('<div id="a" data-link="/elsewhere">')).toContain(
      '<a class="rd-datalink" href="/elsewhere" tabindex="-1" aria-hidden="true"></a>',
    );
  });
});

describe("the named sections (Nicole, 12-22)", () => {
  const parse = (uid: string) =>
    new DOMParser().parseFromString(enhanceFrozenHtml(templateOf(uid)), "text/html");

  it("names home's four sections, each in its own band", () => {
    const doc = parse("home");
    for (const [name, band] of [
      ["vision", "page-block-1"],
      ["amenities", "page-block-4"],
      ["burbank", "page-block-6"],
      ["contact", "page-block-12"],
    ] as const) {
      const targets = doc.querySelectorAll(`[id="${name}"]`);
      expect(targets.length, `#${name}`).toBe(1);
      expect(targets[0]!.closest('[id^="page-block-"]')?.id, `#${name}`).toBe(band);
      // An old link still lands: the band keeps the id the freeze gave it.
      expect(doc.querySelectorAll(`[id="${band}"]`).length, `#${band}`).toBe(1);
    }
  });

  it.each(PAGES)("leaves no builder name in a link on %s", (uid) => {
    expect(parse(uid).querySelectorAll('a[href*="#page-block-"]').length).toBe(0);
  });

  it.each(PAGES.filter((uid) => uid !== "home"))("names none of %s's own bands", (uid) => {
    expect(parse(uid).querySelectorAll(".rd-anchor").length).toBe(0);
  });
});

describe("the repairs leave markup they do not target alone", () => {
  it.each([
    ["markMainLandmark", markMainLandmark],
    ["fixMenuButton", fixMenuButton],
    ["homeNavAnchors", homeNavAnchors],
    ["focusableSubnav", focusableSubnav],
    ["dropGoogleFonts", dropGoogleFonts],
    ["darkenLightGrounds", darkenLightGrounds],
    ["emptyMapMount", emptyMapMount],
  ] as const)("%s", (_, repair) => {
    expect(repair('<div>x</div><a href="#page-block-1">y</a>')).toBe(
      '<div>x</div><a href="#page-block-1">y</a>',
    );
  });
});

describe("the CSS patches", () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const onWhite = (hex: string) => 1.05 / (lum(hex) + 0.05);

  it("gives the inactive map chips' white text at least 4.5:1, where live's is 2.70:1", () => {
    const style = readFileSync("src/lib/frozen-page/frozen/home.style.css", "utf8");
    const live = /\.map_icon\{[^}]*background-color:(#[0-9a-fA-F]{6})/.exec(style)?.[1];
    expect(live && onWhite(live)).toBeLessThan(4.5);
    const patched = /\.map_icon:not\(\[data-clicked="1"\]\)\{background-color:(#[0-9a-f]{6})/.exec(
      FROZEN_ENHANCE_CSS,
    )?.[1];
    expect(patched && onWhite(patched)).toBeGreaterThanOrEqual(4.5);
  });

  it("empties the home page's map mount for MapLibre", () => {
    const out = enhanceFrozenHtml(frozenArtifacts.home!.template);
    expect(out).toMatch(/<div id="burbank_map"[^>]*><\/div>/);
    expect(out).not.toContain("gm-err");
  });
});

describe("the band grounds behind white text", () => {
  const stops = (html: string) =>
    [...html.matchAll(/linear-gradient\((?:[^()]|\([^()]*\))*\)/g)].flatMap((g) =>
      [...g[0].matchAll(/rgb\((\d+), (\d+), (\d+)\)/g)].map((m) => [+m[1]!, +m[2]!, +m[3]!]),
    );

  it("finds pale grounds in the committed templates, below AA as live has them", () => {
    const live = PAGES.flatMap((uid) => stops(templateOf(uid)));
    expect(live.length).toBeGreaterThan(0);
    expect(live.filter((s) => whiteOn(s) < 4.5).length).toBeGreaterThan(0);
  });

  it.each(PAGES)("gives white text at least 4.5:1 on every stop of %s's grounds", (uid) => {
    const patched = stops(enhanceFrozenHtml(templateOf(uid)));
    expect(patched.length).toBe(stops(templateOf(uid)).length);
    for (const s of patched) expect(whiteOn(s), s.join(",")).toBeGreaterThanOrEqual(4.5);
  });

  it("leaves a stop that already clears AA as live has it", () => {
    expect(
      darkenLightGrounds("linear-gradient(rgb(0, 79, 115) 0%, rgb(205, 216, 219) 100%)"),
    ).toMatch(/^linear-gradient\(rgb\(0, 79, 115\) 0%, rgb\(\d+, \d+, \d+\) 100%\)$/);
  });

  it("darkens only as far as AA, keeping the hue", () => {
    const out = darkenForWhite([204, 224, 238]);
    expect(whiteOn(out)).toBeGreaterThanOrEqual(4.5);
    expect(whiteOn(out)).toBeLessThan(4.7);
    // blue stays the largest channel, red the smallest
    expect(out[2]).toBeGreaterThan(out[1]!);
    expect(out[1]).toBeGreaterThan(out[0]!);
  });
});

describe("filmStill (MarkUp 12-17: the band film's still is 0:01, not black)", () => {
  it("points a band film at 0:01", () => {
    const out = filmStill(
      '<video src="https://x.cdn.prismic.io/a/film.mp4" playsinline="playsinline" controls="controls">',
    );
    expect(out).toContain('src="https://x.cdn.prismic.io/a/film.mp4#t=1"');
  });
  it("leaves a looping autoplay film, a named fragment and an empty source alone", () => {
    for (const tag of [
      '<video src="https://x/loop.mp4" autoplay muted>',
      '<video src="https://x/film.mp4#t=5" controls>',
      '<video src="" controls>',
    ])
      expect(filmStill(tag)).toBe(tag);
  });
  it("is what production renders: the home band's film starts at 0:01", () => {
    const template = frozenArtifacts.home.template;
    const values = new Map([
      [
        /⟦i:([^⟧]+)⟧"\s+playsinline/.exec(template)![1],
        { url: "https://x.cdn.prismic.io/a/film.mp4" },
      ],
    ]);
    const doc = new DOMParser().parseFromString(renderFrozen(template, values), "text/html");
    expect(doc.querySelector(`#${FILM_BAND} video`)?.getAttribute("src")).toBe(
      "https://x.cdn.prismic.io/a/film.mp4#t=1",
    );
  });
});
