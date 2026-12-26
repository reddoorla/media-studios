// Frozen-page render: substitute the freeze template's slot tokens with current
// content values. The freeze (reddoor-maintenance freeze command) tokenizes every
// editable leaf — text runs as `⟦t:KEY⟧`, image urls as `⟦i:KEY⟧` (inside a CSS
// `url(...)` for backgrounds, or bare in a `src`/`href`). This is the inverse.
// The token grammar is single-sourced there; kept in lockstep by the gate tests.

import decorativeMedia from "./decorative-media.json";

export interface SlotValue {
  /** For text slots — already HTML-safe (see FrozenPage). */
  text?: string;
  /** For image slots — a resolved url (Prismic-hosted in production). */
  url?: string;
  /** For image slots — the Prismic image's alt text; empty means decorative. */
  alt?: string;
  /** For image slots — the Prismic image's real size, which scales live's crop. */
  width?: number;
  height?: number;
}

const TEXT_RE = /⟦t:([^⟧]+)⟧/g;
const IMG_URL_RE = /url\(⟦i:([^⟧]+)⟧\)/g;
const IMG_BARE_RE = /⟦i:([^⟧]+)⟧/g;
/** Any residual token — a render bug if one survives substitution. */
export const ANY_TOKEN_RE = /⟦[ti]:[^⟧]+⟧/;

/**
 * The images the alt-text record marks decorative (`scripts/seed/alt-text.json`,
 * by media file): the amenity icons beside their own labels, the building
 * outline drawings, the rules and the arrows. They stay silent whatever alt the
 * field carries, since Prismic fills an empty image alt from the asset's library
 * alt, so an editor cannot clear it to mark one decorative; the record decides.
 * Each frozen tag names its media file in `data-media` (review round 1: the
 * Tower's slot-key list covered five of this site's images). The ids are
 * `decorative-media.json`, a hand-kept copy of the record's decorative ids, so
 * the record itself (titles, review notes) never ships to the browser (review
 * round 2); a test fails when the two differ.
 */
export const DECORATIVE_MEDIA: ReadonlySet<string> = new Set(decorativeMedia);

/** An image this site serves itself: at one pixel density, and at two. */
export type OwnFile = readonly [one: string, two?: string];

/**
 * Live's images that this site serves itself, for a slot that holds no image:
 * by media file, then by the width of the box its tag draws it in. Live's CDN
 * refused both files (HTTP 403/500) when the site was captured, so their slots
 * were seeded empty, and the logo under "A Property Within" was a link round
 * nothing (#20). The CDN served them again on 2026-12-22; these are its bytes,
 * unchanged. An image an editor puts in the slot wins.
 *
 * The logo is hairlines, so its size matters: shrunk by the browser from the
 * 1183-wide original, some strokes came out black and others vanished (review
 * round 1). These are three of the resized copies live's own loader asks for
 * (`w:300`, `w:500`, `w:800`), the nearest to each box at one and two pixel
 * densities; its loader picks among more sizes, by viewport.
 */
export const OWN_FILES: Readonly<Record<string, Readonly<Record<string, OwnFile>>>> = {
  // TBP-Outline-Web.png: the Burbank Portfolio logo.
  "f4d5a5fe-fd7a-49f2-a4d9-4d5eceb6c3b9.png": {
    // Under "A Property Within" on home, where it fills the column.
    "1183px": [
      "/brand/the-burbank-portfolio-logo-500.png",
      "/brand/the-burbank-portfolio-logo-800.png",
    ],
    // In every footer.
    "300px": [
      "/brand/the-burbank-portfolio-logo-300.png",
      "/brand/the-burbank-portfolio-logo-500.png",
    ],
  },
  // 40px_lines.png, 40x7: the double rule under section headings.
  "bf56be7d-863c-4f44-8247-6d92ea7762a9.png": { "40px": ["/brand/section-rule.png"] },
};

const mediaOf = (tag: string): string | undefined => /\bdata-media="([^"]+)"/.exec(tag)?.[1];

export const escapeAttr = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// An opening tag whose style carries an image token: every image on the frozen
// page is a CSS background on a `div`, so it has no `alt` to fill.
const BG_TAG_RE =
  /<([a-z][\w-]*)\b((?:[^>"]|"[^"]*")*?\sstyle="[^"]*url\(⟦i:([^⟧]+)⟧\)[^"]*")([^>]*)>/g;

/**
 * Give each background image its alt text (LEDGER "[patch] alt text"). A slot
 * whose Prismic image has alt text makes its element `role="img"` with that
 * text as its `aria-label`; an image with empty alt is decorative and gets
 * nothing, so assistive technology skips it, as it skips any CSS background.
 * Runs before substitution, while the token still names the slot.
 */
export function annotateAlts(template: string, values: Map<string, SlotValue>): string {
  return template.replace(
    BG_TAG_RE,
    (tag, name: string, attrs: string, key: string, rest: string, offset: number) => {
      const media = mediaOf(tag);
      const alt = media && DECORATIVE_MEDIA.has(media) ? "" : values.get(key)?.alt?.trim();
      if (!alt || /\brole=/.test(tag)) return tag;
      const label = `role="img" aria-label="${escapeAttr(alt)}"`;
      // An element holding a link (a data-link tile, the hero under its play
      // button) cannot itself be an image: an image's content is
      // presentational, so the link inside would be hidden (axe
      // nested-interactive, review round 2). Its alt goes on an empty child.
      if (holdsLink(template, offset + tag.length, name)) return `${tag}<span ${label}></span>`;
      return `<${name}${attrs}${rest} ${label}>`;
    },
  );
}

/** Whether the element opened just before `from` (a `<name>`) contains a link. */
function holdsLink(html: string, from: number, name: string): boolean {
  const re = new RegExp(`<(/?)${name}\\b[^>]*>|<a\\b`, "g");
  re.lastIndex = from;
  let depth = 1;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    if (m[0].startsWith("<a")) return true;
    depth += m[1] ? -1 : 1;
    if (depth === 0) return false;
  }
  return false;
}

/** Only an http(s) or root-relative URL reaches the markup. A slot's
 *  `media_url` is free text an editor types, so anything else renders empty. */
export function safeUrl(url: string | undefined): string {
  const u = (url ?? "").trim();
  return /^(https?:\/\/|\/)/i.test(u) ? u : "";
}

/** A URL inside `style="…url('…')…"`: the quote, the parentheses and the
 *  attribute's own quote are percent-encoded, so the value cannot close the
 *  `url()`, the declaration or the attribute; and the result is attribute-
 *  escaped, so an entity (`&apos;`, `&#41;`) cannot decode back into one. Every
 *  `url(⟦i:…⟧)` in the template is inside a `style` attribute, where the parser
 *  turns `&amp;` back into the `&` an imgix query needs (review round 2). */
function cssUrl(url: string | undefined): string {
  return safeUrl(url).replace(
    /['"()\\<>\s]/g,
    (c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0").toUpperCase(),
  );
}

/** The file of ours each background token falls back to, where it has one. */
function ownFilesOf(template: string): Map<string, OwnFile> {
  const own = new Map<string, OwnFile>();
  for (const m of template.matchAll(BG_TAG_RE)) {
    const width = /\bstyle="(?:[^"]*;)?\s*width:\s*([\d.]+px)/.exec(m[0])?.[1];
    const file = OWN_FILES[mediaOf(m[0]) ?? ""]?.[width ?? ""];
    if (file) own.set(m[3]!, file);
  }
  return own;
}

/** One of our files as a `background-image` value. With a second density it is
 *  declared twice, so a browser without `image-set` keeps the first. */
const ownBackground = ([one, two]: OwnFile): string =>
  two
    ? `url('${one}');background-image:image-set(url('${one}') 1x, url('${two}') 2x)`
    : `url('${one}')`;

interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
  /** The width of the image the crop's pixels are counted in. */
  ref: number;
}

/**
 * Live's builder crops some images before it serves them: the tag says so in
 * `data-opt="crop:<w>x<h>x<x>x<y>"`, counted in pixels of the `data-size`-wide
 * image it cropped (2233 Ontario's hero: the top 1920x1000 of the 1920x1080
 * photo), and the page frames that crop (review round 2, lens B: without it
 * the hero showed 8% more width and the building looked smaller).
 */
function cropsOf(template: string): Map<string, Crop> {
  const crops = new Map<string, Crop>();
  for (const m of template.matchAll(BG_TAG_RE)) {
    const c = /\bdata-opt="crop:(\d+)x(\d+)x(\d+)x(\d+)"/.exec(m[0]);
    if (!c) continue;
    const [w, h, x, y] = c.slice(1, 5).map(Number) as [number, number, number, number];
    const ref = Number(/\bdata-size="(\d+)"/.exec(m[0])?.[1] ?? x + w);
    crops.set(m[3]!, { x, y, w, h, ref });
  }
  return crops;
}

/**
 * The url with live's crop as Prismic's `rect=<x>,<y>,<w>,<h>`, scaled to the
 * image the slot holds now, so an editor's new photo is framed as live frames
 * the old one: the same share of its width, from the same corner. Left as it
 * is on any other host, when the url already carries a `rect` (the editor's
 * own crop in Prismic wins), when the image's size is unknown, or when the
 * scaled crop would not fit inside it (review round 3: a fixed rect showed the
 * top-left corner of a larger photo, and replaced the editor's crop).
 */
function withCrop(value: SlotValue | undefined, crop: Crop | undefined): string | undefined {
  const url = value?.url;
  if (!url || !crop || !/^https:\/\/images\.prismic\.io\//.test(url)) return url;
  if (/[?&]rect=/.test(url)) return url;
  const { width, height } = value;
  if (!width || !height || !crop.ref) return url;
  const k = width / crop.ref;
  const [x, y, w, h] = [crop.x, crop.y, crop.w, crop.h].map((n) => Math.round(n * k)) as [
    number,
    number,
    number,
    number,
  ];
  if (w < 1 || h < 1 || x + w > width || y + h > height) return url;
  return `${url}${url.includes("?") ? "&" : "?"}rect=${x},${y},${w},${h}`;
}

/**
 * The widest live's builder serves a photo, at any viewport: its loader asks
 * its CDN for a width bucket by viewport (`w:800` for the photos on a 390
 * phone at 3x, measured 12-15), never above
 * this.
 */
export const MAX_IMAGE_WIDTH = 1920;

/** Each image token's cap: its tag's `data-size` (the original's own width,
 *  as live's builder recorded it), but no more than live ever serves. */
function sizesOf(template: string): Map<string, number> {
  const sizes = new Map<string, number>();
  for (const m of template.matchAll(BG_TAG_RE)) {
    const n = Number(/\bdata-size="(\d+)"/.exec(m[0])?.[1]);
    if (n > 0) sizes.set(m[3]!, Math.min(n, MAX_IMAGE_WIDTH));
  }
  return sizes;
}

const param = (url: string, name: string): string | undefined =>
  new RegExp(`[?&]${name}=([^&]*)`).exec(url)?.[1];

/**
 * The width of the picture the url serves with no cap: its crop's, live's or
 * the editor's, or else the whole image's; `undefined` when that is unknown.
 * `null` when the editor asked for a width of their own. A crop made in Prismic
 * names a `w` and `h` too, but they only repeat the size of its `rect`: that is
 * a crop, not a width anyone chose (#13).
 */
function uncappedWidth(url: string, value: SlotValue | undefined): number | null | undefined {
  const rect = param(url, "rect")?.split(/,|%2C/i).map(Number);
  const w = param(url, "w");
  if (w !== undefined && (Number(w) !== rect?.[2] || Number(param(url, "h")) !== rect[3]))
    return null;
  return rect?.[2] || value?.width;
}

/** The url at `width`, which replaces the `w` and `h` of a crop made in Prismic. */
function atWidth(url: string, width: number): string {
  const [path, query = ""] = url.split("?") as [string, string?];
  const cropped = param(url, "w") !== undefined;
  const kept = query.split("&").filter((p) => p && !(cropped && /^[wh]=/.test(p)));
  return `${path}?${[...kept, `w=${width}`].join("&")}`;
}

/**
 * The url capped at live's width for that image, as Prismic's `w=<n>`. Live's
 * builder never sends a full original: it serves each photo resized, 1920 wide
 * at most and narrower on a phone. Prismic's CDN serves the original unless
 * asked, so 3100 Thornton's page sent its 4950-wide hero, 3.1MB, to a phone,
 * and Lighthouse mobile performance read 75 against live's 94 (P5, LCP 17s).
 * Left as it is on any other host, when the editor named a width, or when the
 * picture, after any crop, is no wider than the cap: a cap above the crop's own
 * width would enlarge it (#12).
 */
function withSize(
  url: string | undefined,
  value: SlotValue | undefined,
  size: number | undefined,
): string | undefined {
  if (!url || !size || !/^https:\/\/images\.prismic\.io\//.test(url)) return url;
  const width = uncappedWidth(url, value);
  if (width === null || (width && width <= size)) return url;
  return atWidth(url, size);
}

/**
 * The width a phone gets, and the widest screen that counts as one: the
 * frozen stylesheet's own phone breakpoint. A 390-wide phone at 2x needs 780.
 * Live's loader serves a 390 phone at 3x `w:800` for its heroes and tiles
 * (measured 12-15), so a phone gets what live sends.
 */
export const PHONE_IMAGE_WIDTH = 800;

/**
 * The url a phone takes instead, as Prismic's `w=800`, or nothing when the
 * inline url is already no wider: an image on another host, a width the
 * editor named, or a picture (or its tag's `data-size`) no wider than 800.
 * Takes the url after live's crop, so the phone frames it the same way.
 */
function phoneUrl(
  url: string | undefined,
  value: SlotValue | undefined,
  size: number | undefined,
): string | undefined {
  if (!url || !/^https:\/\/images\.prismic\.io\//.test(url)) return undefined;
  const width = uncappedWidth(url, value);
  if (width === null) return undefined;
  const widest = Math.min(width || Infinity, size || Infinity);
  if (widest === Infinity || widest <= PHONE_IMAGE_WIDTH) return undefined;
  return atWidth(url, PHONE_IMAGE_WIDTH);
}

/**
 * Replace every slot token in `template` with its value from `values`. A missing
 * key resolves to empty (never leaves a raw token), or to the site's own file
 * for the two images in `OWN_FILES`. CSS `url(...)` image tokens
 * are quoted so query-string commas (`?auto=format,compress`) stay valid.
 *
 * A background's url sits in an inline `style`, which cannot choose by
 * viewport, so every Prismic background wider than a phone needs is marked
 * `data-rd-img="<n>"` and gets a rule, in one `<style>` after the markup, that
 * a screen up to 800px wide takes over the inline url (`!important` beats an
 * inline declaration that is not). P5: before this a phone fetched every
 * photo 1920 wide (330 to 620KB each) where live sends `w:800`. The rule is
 * CSS text, not an attribute, so its url is `cssUrl`-encoded and never
 * entity-escaped: `<`, `>`, quotes and parentheses are percent-encoded, so an
 * editor's url cannot close the rule or the element.
 */
export function substitute(template: string, values: Map<string, SlotValue>): string {
  const crops = cropsOf(template);
  const sizes = sizesOf(template);
  const own = ownFilesOf(template);
  const imageUrl = (key: string): string => {
    const value = values.get(key);
    return cssUrl(withSize(withCrop(value, crops.get(key)), value, sizes.get(key)));
  };
  const phoneRules: string[] = [];
  const marked = template.replace(BG_TAG_RE, (tag, _n, _a, key: string) => {
    const value = values.get(key);
    const phone = phoneUrl(withCrop(value, crops.get(key)), value, sizes.get(key));
    if (!phone) return tag;
    const n = phoneRules.length;
    phoneRules.push(`[data-rd-img="${n}"]{background-image:url('${cssUrl(phone)}')!important}`);
    return `${tag.slice(0, -1)} data-rd-img="${n}">`;
  });
  const phoneStyle = phoneRules.length
    ? `<style data-rd-phone>@media (max-width:${PHONE_IMAGE_WIDTH}px){${phoneRules.join("")}}</style>`
    : "";
  return (
    annotateAlts(marked, values)
      .replace(TEXT_RE, (_, key: string) => values.get(key)?.text ?? "")
      .replace(IMG_URL_RE, (_, key: string) => {
        const url = imageUrl(key);
        const file = own.get(key);
        return !url && file ? ownBackground(file) : `url('${escapeAttr(url)}')`;
      })
      .replace(IMG_BARE_RE, (_, key: string) => escapeAttr(safeUrl(values.get(key)?.url))) +
    phoneStyle
  );
}

/**
 * Wrap the freeze's extracted CSS in a `<style>` element for injection via
 * `{@html}` in `<svelte:head>`. This lives in a `.ts` module on purpose: a
 * literal `<style>`/`</style>` token in `.svelte` source makes Svelte's parser
 * try to extract it as the component's own style block, which breaks
 * `svelte-check` (`element_unclosed: <script> was left open`). Building the tag
 * in TS keeps that token out of the component source.
 */
export function styleTag(css: string): string {
  return `<style data-rd-page>${css}</style>`;
}
