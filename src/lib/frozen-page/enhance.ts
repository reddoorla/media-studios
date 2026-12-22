import { escapeAttr, safeUrl, substitute, type SlotValue } from "./substitute";

// Render-time repairs for the frozen live-page markup, each one a line in the
// matching ledger ("2026-12-15, the six frozen pages"). The committed
// artifact stays byte-faithful to the freeze. The repairs run on the TEMPLATE,
// before slot values are substituted (`renderFrozen`), so they can only ever
// rewrite markup the freeze produced, never text an editor typed (review
// round 1: a text slot reached `rewriteCfEmails` and came out as markup).

/**
 * Decode one Cloudflare email-protection payload: first hex byte is the XOR
 * key, the rest are the address's chars.
 */
export function decodeCfEmail(hex: string): string {
  const key = parseInt(hex.slice(0, 2), 16);
  let out = "";
  for (let i = 2; i < hex.length; i += 2) {
    out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  }
  return out;
}

/**
 * The original site sat behind Cloudflare, whose email obfuscation rewrote
 * mailto links to `/cdn-cgi/l/email-protection#<hex>` hrefs and `[email
 * protected]` placeholder spans carrying `data-cfemail="<hex>"`. The decoding
 * script is gone with the CDN, so restore both from the baked payloads:
 * hrefs become real `mailto:`, placeholder text becomes the address.
 */
export function rewriteCfEmails(html: string): string {
  return html
    .replace(
      /href="\/cdn-cgi\/l\/email-protection#([0-9a-fA-F]+)"/g,
      (_, hex: string) => `href="mailto:${decodeCfEmail(hex)}"`,
    )
    .replace(
      /(<[^>]*data-cfemail="([0-9a-fA-F]+)"[^>]*>)[^<]*(<)/g,
      (_, open: string, hex: string, close: string) => `${open}${decodeCfEmail(hex)}${close}`,
    );
}

/** The name of the footer's portfolio link when its logo has no alt. */
export const PORTFOLIO_LINK_NAME = "The Burbank Portfolio";

/**
 * The footer's last link wraps only the Burbank Portfolio logo
 * (`TBP-Outline-Web.png`), a CSS background, which this site serves itself
 * while the Prismic slot is empty (substitute.ts `OWN_FILES`) and so has no alt.
 * A link round a nameless image has no name (WCAG 2.4.4, 4.1.2): name it after
 * where it goes. A link that already has a
 * name, from text or its logo's alt, is left alone. LEDGER "[patch] alt text".
 */
export function namePortfolioLink(html: string): string {
  return html.replace(
    /<a class="footer0ullia" href="https:\/\/www\.theburbankportfolio\.com\/">([\s\S]*?)<\/a>/,
    (whole, inner: string) => {
      // Text between tags, if any: a test, not a sanitizer (nothing is
      // removed from the markup).
      const hasText = /(?:^|>)[^<]*[^\s<][^<]*(?=<|$)/.test(inner);
      const hasName = /aria-label="/.test(inner) || hasText;
      if (hasName) return whole;
      return whole.replace("<a class=", `<a aria-label="${PORTFOLIO_LINK_NAME}" class=`);
    },
  );
}

/**
 * The privacy policy, linked from the footer (the original brief's done-when
 * 3; the GA disclosure check in the launch runbook, step 7). Appended as the
 * last item of the footer's contact column, in that column's own markup.
 * LEDGER "[patch] privacy link".
 */
export function addPrivacyLink(html: string): string {
  return html.replace(
    /<\/ul><\/div><\/div><\/footer>/,
    '<li class="footer0ulli" style="display: block;"><a class="footer0ullia rd-privacy" href="/privacy">Privacy</a></li></ul></div></div></footer>',
  );
}

/**
 * Live's nav links are `/#1`, `/#4`, … and its script scrolls the home page to
 * the matching band, from any page. The freeze wrote them as same-page
 * `#page-block-N`, which on a building page points at that page's own bands
 * (or nowhere). Point them at the home page's band, so they work from every
 * page and without JS. LEDGER "[patch] nav anchors".
 */
export function homeNavAnchors(html: string): string {
  return html.replace(
    /(<a class="navigation0ullia data-hashlink" href=")#(page-block-\d+")/g,
    "$1/#$2",
  );
}

/** The home page's sections the menu links to, by the menu's own words. */
const SECTION_NAMES: Readonly<Record<string, string>> = {
  "page-block-1": "vision",
  "page-block-4": "amenities",
  "page-block-6": "burbank",
  "page-block-12": "contact",
};

/**
 * Every link to a named section uses its name, so the address reads
 * `/#amenities` and not `/#page-block-4` (Nicole, 12-22; the same repair as
 * the Tower's, reddoorla/the-tower-burbank#38). The name's target is an empty
 * span just inside the band. The band keeps its id, so its stylesheet rules
 * still match and an old `/#page-block-4` link still lands. A building page
 * numbers its own, different bands from 1 too, so targets go only on the page
 * that has all four sections: home. LEDGER "[patch] named sections".
 */
export function nameSectionAnchors(html: string): string {
  const linked = html.replace(/href="\/#(page-block-\d+)"/g, (link, id: string) => {
    const name = SECTION_NAMES[id];
    return name ? `href="/#${name}"` : link;
  });
  if (!Object.keys(SECTION_NAMES).every((id) => html.includes(` id="${id}"`))) return linked;
  return linked.replace(/<[a-z]+\b[^>]*\bid="(page-block-\d+)"[^>]*>/g, (tag, id: string) => {
    const name = SECTION_NAMES[id];
    return name ? `${tag}<span id="${name}" class="rd-anchor" aria-hidden="true"></span>` : tag;
  });
}

/**
 * The nav's "Buildings" item opens its five links only from live's script (a
 * hover or a tap on a bare `<div>`), so without JS they cannot be reached, and
 * with it a keyboard never could. Make the trigger focusable: FROZEN_ENHANCE_CSS
 * opens the list on hover and while focus is inside it, as live's hover does.
 * LEDGER "[patch] nav anchors".
 */
export function focusableSubnav(html: string): string {
  return html.replace(
    /<div class="navigation0ullia" data-subnav-target="(\d+)">/g,
    '<div class="navigation0ullia" data-subnav-target="$1" tabindex="0">',
  );
}

/**
 * The freeze kept live's Google Fonts `<link>` in the body. Montserrat is
 * self-hosted (src/app.css, static/fonts), so the page must ask Google for
 * nothing (the fleet brief's done-when 1). LEDGER "[patch] no third-party
 * hosts".
 */
export function dropGoogleFonts(html: string): string {
  return html.replace(/<link\b[^>]*href="https:\/\/fonts\.googleapis\.com\/[^"]*"[^>]*>/g, "");
}

/**
 * The freeze kept live's dead Google map as it renders: a grey ground holding
 * Google's error box, whose icon is an `<img>` on maps.gstatic.com. Empty the
 * mount, as the Tower's is, so no request goes to Google and MapLibre draws
 * into a clean container (frozen-map.ts). The error's two text slots stay in
 * the document, unrendered. LEDGER "[patch] the map".
 */
export function emptyMapMount(html: string): string {
  return html.replace(
    /(<div id="burbank_map"[^>]*>)<div style="[^"]*"><div class="gm-err-container">[\s\S]*?<div class="gm-err-message">[^<]*<\/div><\/div><\/div><\/div><\/div>/,
    "$1</div>",
  );
}

/** WCAG relative luminance of an sRGB colour. */
export function luminance([r, g, b]: readonly number[]): number {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
}

/** White text's contrast ratio on an sRGB colour. */
export const whiteOn = (rgb: readonly number[]): number => 1.05 / (luminance(rgb) + 0.05);

/**
 * The colour with the same hue and saturation, darkened in 0.5% lightness steps
 * until white text on it reaches 4.5:1. A colour that already does is returned
 * as it is.
 */
export function darkenForWhite(rgb: readonly number[]): number[] {
  const [r, g, b] = rgb.map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  h = (h * 60 + 360) % 360;
  const toRgb = (light: number) => {
    const c = (1 - Math.abs(2 * light - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = light - c / 2;
    const [r1, g1, b1] =
      h < 60
        ? [c, x, 0]
        : h < 120
          ? [x, c, 0]
          : h < 180
            ? [0, c, x]
            : h < 240
              ? [0, x, c]
              : h < 300
                ? [x, 0, c]
                : [c, 0, x];
    return [r1, g1, b1].map((v) => Math.round((v + m) * 255));
  };
  let out = [...rgb];
  while (whiteOn(out) < 4.5 && l > 0) {
    l = Math.max(0, l - 0.005);
    out = toRgb(l);
  }
  return out;
}

/**
 * Every band ground on this site is a vertical gradient behind white text,
 * and most are pale: white on them falls to 1.36:1 (the specifications bands'
 * #cce0ee end). The 12-10 answer, for the Tower's grounds: darken the light
 * end (decisions/2026-12-10-2227-p1-145-tower-contrast-and-deletes.md in the
 * home base). Here both ends are often light, so each stop is darkened, hue
 * and saturation kept, just far enough for white to reach 4.5:1; a stop that
 * already clears it is left as live has it. LEDGER "[a11y] gradient grounds".
 */
export function darkenLightGrounds(html: string): string {
  return html.replace(/linear-gradient\((?:[^()]|\([^()]*\))*\)/g, (gradient) =>
    gradient.replace(/rgb\((\d+), (\d+), (\d+)\)/g, (stop, r: string, g: string, b: string) => {
      const rgb = [+r, +g, +b];
      if (whiteOn(rgb) >= 4.5) return stop;
      const [r2, g2, b2] = darkenForWhite(rgb);
      return `rgb(${r2}, ${g2}, ${b2})`;
    }),
  );
}

/**
 * The mobile menu's toggle is a bare checkbox whose label holds only the three
 * drawn lines, so it has no accessible name (axe "label"). Name it "Menu".
 * LEDGER "[patch] nav anchors".
 */
export function nameMenuToggle(html: string): string {
  return html.replace(
    /<input id="navigation0-menuicon" type="checkbox"(?![^>]*aria-label)/,
    '<input id="navigation0-menuicon" type="checkbox" aria-label="Menu"',
  );
}

/**
 * The bands' container is the page's main content: live has no `<main>`, so
 * `/` had no main landmark and the layout's skip link had nowhere to go. It
 * gets `role="main"` and is the skip link's target (`+layout.svelte`).
 */
export function markMainLandmark(html: string): string {
  return html.replace(
    /<div id="page-content">/,
    '<div id="page-content" role="main" tabindex="-1">',
  );
}

/**
 * The freeze caught the mobile menu button with the builder's script-set
 * inline position (`right:82px`): 78px left of live's. Live's served markup
 * has `right: 4px` (matching/spec/capture), and at 390 live's script leaves
 * it at `right: 4px; top: 50%; margin-top: -10px` (measured 2026-12-15).
 */
export function fixMenuButton(html: string): string {
  return html.replace(
    /(<div id="navigation0-menu" class="navigation0-menu" style=")right: 82px;( top: 50%; margin-top: -10px;")/,
    "$1right: 4px;$2",
  );
}

/** The accessible name of each `data-link` target, as its tile shows it. */
export const DATA_LINK_NAMES: Readonly<Record<string, string>> = {
  "/3100-thornton": "3100 Thornton",
  "/2255-ontario": "2255 Ontario",
  "/2233-ontario": "2233 Ontario",
  "/3333-empire": "3333 Empire",
  "/3355-empire": "3355 Empire",
  "http://tbpfit.com/": "TBP FIT",
  "https://www.theburbankportfolio.com/": "The Burbank Portfolio",
};

/**
 * Live's tiles and "next building" bands are `<div data-link="…">`, and live's
 * script sends a click on one to its target. With the script gone they were
 * dead: a pointer cursor and no navigation (review round 1). Each outermost
 * `data-link` element gets a real link as its first child, which
 * FROZEN_ENHANCE_CSS stretches over the element, so a click goes where live's
 * goes, with or without JS, and the keyboard can reach it. Nested `data-link`
 * elements (the bar and label inside a band) share their band's link, and a
 * named photo tile's caption bar is hidden from assistive technology. A target
 * with no known name gets a pointer-only link, out of the tab order and hidden
 * from assistive technology, rather than a link with no name. LEDGER "[patch]
 * data-link tiles".
 */
export function linkDataLinks(html: string): string {
  let outer: string | undefined;
  const captioned = new Set<string>();
  const linked = html.replace(
    /<(div|section)\b([^>]*?)\sdata-link="([^"]*)"([^>]*)>/g,
    (tag, _name: string, pre: string, href: string, post: string) => {
      const id = /\bid="([^"]*)"/.exec(pre + post)?.[1];
      if (outer !== undefined && id?.startsWith(`${outer}-`)) return tag;
      outer = id;
      if (!/^(https?:\/\/|\/)[^"<>\s]*$/.test(href)) return tag;
      const name = DATA_LINK_NAMES[href];
      if (name && id && /\bdata-bgmedia=/.test(tag)) captioned.add(id);
      const attrs = name ? `aria-label="${name}"` : 'tabindex="-1" aria-hidden="true"';
      return `${tag}<a class="rd-datalink" href="${href}" ${attrs}></a>`;
    },
  );
  // A building tile is a photo (`data-bgmedia`) whose first block is its
  // caption bar: the building's name and an arrow. The link laid over the
  // tile already names the building, so a screen reader heard it twice, as
  // the link and again as the caption's text (review round 3, lens B). The
  // bar is hidden from assistive technology on every named photo tile,
  // whether or not the builder marked it `data-link` too: on 2255 Ontario it
  // did not, and round 3's rule, keyed on that attribute, missed both tiles
  // (round 4, lens B).
  return linked.replace(/<div id="([^"]+)-item-0" class="blocks1"/g, (tag, holder: string) =>
    captioned.has(holder) ? `${tag} aria-hidden="true"` : tag,
  );
}

/** The film's band lower on the home page, which plays its own film (`cb588e7c-…`). */
export const FILM_BAND = "page-block-7";

/**
 * The home hero's own film: a slot of its own on `home`, since live's markup
 * holds no video there (scripts/seed `HERO_FILM_SLOT`, the same key).
 */
export const HERO_FILM_SLOT = "rd.hero-film";

/** The hero film's url, when its slot holds one a page may link to. */
export function heroFilmUrl(values: Map<string, SlotValue>): string {
  return safeUrl(values.get(HERO_FILM_SLOT)?.url);
}

/**
 * The home hero's play button (`data-expand-item-ref`). On live its script
 * opens the hero's own film (`48330707-…`, not the band's) in a full-screen
 * overlay. Here the glyph becomes a link to that film's file, so without JS a
 * visitor still gets the right film; with JS `FrozenPage.svelte` opens it in
 * an overlay instead (`data-rd-film`). Until the slot holds a film (a
 * document published before it had one, or an editor clearing it) the link
 * goes to the band's film, as it did before: a film, never a dead glyph.
 * The 12-16 correction: until then it always went to the band, which plays
 * a different film (LEDGER "[patch] hero play button").
 */
export function linkPlayButton(html: string, filmUrl = ""): string {
  if (!html.includes(`id="${FILM_BAND}"`)) return html;
  const link = filmUrl
    ? `<a class="rd-datalink rd-play" href="${escapeAttr(filmUrl)}" aria-label="Play video" data-rd-film>`
    : `<a class="rd-datalink rd-play" href="#${FILM_BAND}" aria-label="Play video">`;
  return html.replace(
    /<div id="page-block-0-item-0" class="blocks0" style="[^"]*" data-expand-item-ref="0">/,
    // A function, so a `$` in an editor's url is never a replacement pattern.
    (holder) => `${holder}${link}</a>`,
  );
}

/**
 * A band film's still is its frame at 0:01. Live's films open on a black
 * frame 0, and a video with no poster and the browser's default preload
 * paints that frame, so the band read as a black box (Nicole, MarkUp 12-17: "can frame 0:01 be
 * the still on this so its not just black?"). The media fragment `#t=1` makes
 * the browser paint 0:01 instead. The first play rewinds to 0 (`startBandFilmAtZero`
 * in `band-film.ts`), so the black fade-in still plays; a seek made before
 * that play is kept. It follows whichever film the editor puts in the slot,
 * so there is no poster file to keep in step. A film that already names a
 * fragment, autoplays (a loop, never seen still) or has no http(s) source
 * is left alone. Runs after substitution, since the url is a slot value.
 */
export function filmStill(html: string): string {
  return html.replace(/<video\b[^>]*>/g, (tag) => {
    if (/\sautoplay\b/.test(tag)) return tag;
    return tag.replace(
      /(\ssrc=")(https?:\/\/[^"#]+)"/,
      (_m, pre: string, url: string) => `${pre}${url}#t=1"`,
    );
  });
}

/** All markup repairs, applied to the template before substitution, in order. */
const REPAIRS: ReadonlyArray<(html: string) => string> = [
  dropGoogleFonts,
  emptyMapMount,
  rewriteCfEmails,
  linkDataLinks,
  fixMenuButton,
  nameMenuToggle,
  homeNavAnchors,
  nameSectionAnchors,
  focusableSubnav,
  darkenLightGrounds,
  addPrivacyLink,
  markMainLandmark,
];

/** The template-level repairs. Takes the freeze's tokenized template. */
export function enhanceFrozenHtml(html: string): string {
  return REPAIRS.reduce((out, repair) => repair(out), html);
}

/**
 * A frozen page's markup: the repairs on the template, then the play button
 * (its target is the hero film's slot), then the slot values, then the one
 * repair that depends on them (the portfolio link is named only when its logo
 * has no alt of its own). The play link goes in before substitution, so the
 * hero's alt text lands on a child beside it (substitute.ts `annotateAlts`).
 */
export function renderFrozen(template: string, values: Map<string, SlotValue>): string {
  const repaired = linkPlayButton(enhanceFrozenHtml(template), heroFilmUrl(values));
  return filmStill(namePortfolioLink(substitute(repaired, values)));
}

/**
 * Appended AFTER the artifact CSS (same injected <style>), so these win over
 * the freeze's reveal-force block by both order and specificity:
 * - `.rd-fx-wait/.rd-fx-run`: scroll-reveal for below-fold `.block-effects`
 *   elements — FrozenPage's hydration adds `wait` only to elements below the
 *   viewport (above-fold content never flashes) and swaps to `run` on
 *   intersection. No-JS and reduced-motion users keep the force-visible page.
 * - `scroll-margin-top`: anchor targets clear the fixed 70px nav. Live lands
 *   its bands 68px down (measured 2026-12-15, "Amenities" at 1280), under
 *   the nav's last 2px; 70px clears it.
 * - `scroll-behavior`: smooth native anchor scrolling, motion-gated.
 */
export const FROZEN_ENHANCE_CSS = [
  ".block-effects.rd-fx-wait{opacity:0!important;transform:translateY(18px)!important;transition:none!important}",
  ".block-effects.rd-fx-run{opacity:1!important;transform:none!important;transition:opacity .65s cubic-bezier(.2,.55,.88,.95),transform .65s cubic-bezier(.2,.55,.88,.95)!important}",
  '[id^="page-block-"]{scroll-margin-top:70px}',
  // The section names' targets (nameSectionAnchors): empty and out of flow,
  // with the same scroll margins as the bands they sit in.
  ".rd-anchor{position:absolute;width:0;height:0;overflow:hidden;scroll-margin-top:70px}",
  // The starter's base `html` rule reserves a scrollbar gutter and pads anchor
  // jumps by 100px. Live has neither: the gutter narrows every column by 15px
  // where scrollbars overlay, and the padding stacks on the scroll-margin
  // above. Tailwind's preflight also sets `line-height:1.5` on html, which
  // every line box with an inline-block in it inherits (live: `normal`).
  // Unlayered, so it beats `@layer base`.
  "html{scrollbar-gutter:auto;scroll-padding-top:0;line-height:normal}",
  // The skip link's target clears the fixed 70px nav.
  "#page-content{scroll-margin-top:70px}",
  // Live's script pads the page by its nav's height when the page loads: the
  // freeze baked the desktop 70px into `.frozen-root`, but at 800px and
  // narrower the bar is 40px (measured on live 2026-12-15 at 320 to 800; 70.4
  // from 801), so every phone page sat 30px low with a white strip over the
  // hero. Anchors clear the 40px bar there too.
  '@media (max-width:800px){.frozen-root{padding-top:40px!important}#page-content,[id^="page-block-"],.rd-anchor{scroll-margin-top:40px}}',
  // Live's script moves the menu button to the top corner when the menu
  // opens (`top:10px; margin-top:0`, measured at 390); the checkbox's checked
  // state does it here, with or without JS.
  // `!important`: the button's own inline `top:50%` otherwise wins, and the
  // close button sat mid-screen (review round 1).
  "#navigation0-menuicon:checked~.navigation0-menu{top:10px!important;margin-top:0!important}",
  // Keyboard focus that shows. Above 800px the menu checkbox is hidden with
  // its menu, so it leaves the tab order instead of being an invisible stop;
  // below, its focus rings the menu button. The Buildings trigger is
  // focusable here (enhance.ts `focusableSubnav`) and rings the same way.
  "@media not all and (max-width:800px){#navigation0-menuicon{display:none}}",
  "#navigation0-menuicon:focus-visible~.navigation0-menu .navigation0-menuiconholder{outline:2px solid #004f73;outline-offset:6px}",
  "[data-subnav-target]:focus-visible{outline:2px solid #004f73;outline-offset:4px}",
  // The Buildings list. Live's script shows it on hover under the trigger
  // (desktop, measured at 1280 and 900: the trigger's left edge, its bottom,
  // on the list's white ground) and, in the open mobile menu, as a static
  // list under "Buildings". Here hover and focus inside the item open it, so
  // it works without JS and from the keyboard. `!important` beats the
  // freeze's inline `display:none`.
  ".navigation0h-d .navigation0ulli:hover>.navigation0-subHolder,.navigation0h-d .navigation0ulli:focus-within>.navigation0-subHolder{display:inline-block!important;position:absolute;z-index:10;left:10px;top:calc(100% - 10px);min-width:75px}",
  // Live's script locks the page under the open phone menu (body
  // `overflow:hidden`); the checkbox does it here, with or without JS (review
  // round 2, lens B: the page scrolled underneath).
  "body:has(#navigation0-menuicon:checked){overflow:hidden}",
  // The nav's hover underline (`.navigation0right .navigation0ullia:hover`,
  // a border and a line 4px below) never reaches live's Buildings list,
  // which its script moves out of the nav; here the list stays in place, so
  // keep the underline off it (review round 2, lens B). The border stays,
  // transparent as at rest, so a row does not rise 1px on hover (round 3).
  ".navigation0-subHolder .navigation0ullia:hover{border-bottom-color:transparent}.navigation0-subHolder .navigation0ullia:hover:before{content:none}",
  // Nor in the open phone menu, where live's `-m` links have no underline:
  // the rows are full-width blocks here, so the hover rule drew a double rule
  // across the screen on hover or tap (round 3, lens B).
  "@media (max-width:800px){.navigation0right .navigation0ullia:hover{border-bottom:0}.navigation0right .navigation0ullia:hover:before{content:none}}",
  // Live's script makes each item a left-aligned block on one line (measured
  // at 1280: a 133px list, 46px rows); the nav's `text-align:right` and the
  // items' `inline-block` otherwise wrap every name in two (review round 1).
  "@media not all and (max-width:800px){.navigation0h-d .navigation0-subHolder{text-align:left}.navigation0h-d .navigation0-subHolder>.navigation0ulli{display:block;white-space:nowrap}}",
  "@media (max-width:800px){.navigation0h-d .navigation0ulli:hover>.navigation0-subHolder,.navigation0h-d .navigation0ulli:focus-within>.navigation0-subHolder{display:block!important;position:static}}",
  // In the open mobile menu live's script swaps the links to their `-m`
  // classes (weight 400, 20px padding, no margin); give the frozen links the
  // same styles at the stylesheet's own mobile breakpoint. The closed mobile
  // bar's logo link likewise.
  ".navigation0h-m .navigation0ullia{padding:20px;margin:0;display:block}.navigation0h-m .navigation0ulli{display:block;white-space:normal;list-style-type:none}",
  "@media (max-width:800px){.navigation0h-d .navigation0ullia{display:block;font-weight:400;padding:20px;margin:0;border:0}.navigation0h-d .navigation0ulli{display:block;white-space:normal}}",
  // Tailwind's preflight (`@layer base`) restyles every element the template's
  // CSS leaves to the browser: border-box sizing, a solid zero border, list
  // margins, link underlines, block images. Live has none of it. The order
  // statement puts this layer after Tailwind's four even though this style
  // lands before app.css in the head (layers rank by first mention), so it
  // outranks preflight, and it reverts each property to the browser's
  // default inside the frozen page only; the template's own CSS is unlayered
  // and still wins over it.
  "@layer properties,theme,base,components,utilities,frozen-ua;@layer frozen-ua{.frozen-root,.frozen-root *,.frozen-root ::before,.frozen-root ::after{all:revert}}",
  // Live scrolls without smoothing (`scroll-behavior:auto`); the starter's
  // base `html` rule smooths it, so set it back (review round 1).
  "html{scroll-behavior:auto}",
  // Map legend plus/minus glyph: the live CSS centers the horizontal bar at
  // 50% of the chip but hardcodes the vertical bar at top:10px (and the active
  // collapse at 17px) — correct only for a 34px chip, so the cross sits
  // off-center under our font metrics. Center both bars relatively; the
  // original .25s transition still animates the plus→minus collapse.
  ".map_icon_plusm:before{top:calc(50% - 7px);height:14px}",
  '.map_icon[data-clicked="1"] .map_icon_plusm:before{top:50%;height:0}',
  // The map's inactive legend chips: live is white on #919fad, 2.70:1, under
  // AA for 14px text. The same blue-grey darkened to #667789, white on it
  // 4.60:1 (the 12-10 answer: darken the light end). The active chip keeps
  // live's #4b4b6e on white. LEDGER "[a11y] map chips".
  '.map_icon:not([data-clicked="1"]){background-color:#667789}',
  // Two text colours on white under AA, as live has them: the links' #98abb9
  // (2.37:1; the map list's seven "Visit Website" links) and the building
  // pages' `.text6` #4b9fb4 (3.04:1). Each darkened, hue kept, to the first
  // shade at 4.5:1 (enhance.ts `darkenForWhite`). LEDGER "[a11y] text colours".
  "#page-content a.links{color:#607a8d}",
  ".text6{color:#3c7f90}",
  // The data-link tiles' links (linkDataLinks): each covers its tile, which
  // live already makes `position:relative`, and shows keyboard focus. z-index
  // 3 clears the bands' own `.block-holder` (2) and stays under the nav (10).
  ".rd-datalink{position:absolute;inset:0;z-index:3}",
  // White, dark, white, all inside the tile: the dark ring alone measured
  // 1.48:1 on the teal Buildings band (review round 2, lens B), and a white
  // ring outside a dark one vanished along a dark caption bar, white melting
  // into the white page and dark into the bar (round 3, lens B). With a white
  // ring on each side of the dark one, a white-on-dark or dark-on-light edge
  // shows on any ground.
  ".rd-datalink:focus-visible{outline:3px solid #fff;outline-offset:-3px;box-shadow:inset 0 0 0 6px #004f73,inset 0 0 0 9px #fff}",
  // The TBP FIT link is its 20px icon alone, which those 9px of rings covered
  // (round 4, lens B): the same white and dark rings, drawn outside it.
  '.rd-datalink[href="http://tbpfit.com/"]:focus-visible{outline:3px solid #004f73;outline-offset:3px;box-shadow:0 0 0 3px #fff}',
].join("");
