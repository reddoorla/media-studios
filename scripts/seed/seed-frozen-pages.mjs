#!/usr/bin/env node
// Seeds Media Studios' six frozen pages into Prismic: one `frozen_page`
// document per live path (uid `home` for `/`, the path for each building), whose
// slots fill src/lib/frozen-page/frozen/<uid>.html.
//
//   node scripts/seed/seed-frozen-pages.mjs [--film-dir <dir>] [--dry-run] [--assets-only] [--out <file>]
//
// Needs PRISMIC_TOKEN_MEDIA_STUDIOS (or PRISMIC_WRITE_TOKEN). Re-runnable: an
// asset is uploaded only when no asset in the library carries its
// `sha256:<hash>` note, so a second run uploads nothing.
//
// - The slots are each template's own tokens, in page order: one slot per
//   `⟦t:KEY⟧` / `⟦i:KEY⟧`, so every token has a value and nothing else is kept.
// - Text is the freeze's own, from matching/spec/freeze/<uid>.slots.json (the
//   live page's settled DOM, `reddoor-maint blux freeze`), with the HTML
//   entities the freezer keeps (`&amp;`) decoded, so an editor reads `&`.
// - Images are the live originals on Blux's originals host, checked against the
//   sha256 in matching/spec/capture/manifest.json before upload. Each carries its
//   alt text from scripts/seed/alt-text.json. The two images live served as HTTP
//   403/500 at capture have no file in the manifest and stay empty here; the
//   page draws its own copies of them (substitute.ts `OWN_FILES`).
// - The film slot (`<video src>`) is the 67.5 MB original re-encoded first:
//     reddoor-maint video <original.mp4> --profile player --name media-studios-film --out <dir>
// - The home hero's film (`48330707-…mp4`, 61.9 MB) is not in live's markup:
//   live's script opens it in an overlay when the hero's play glyph is clicked.
//   It gets a slot of its own on `home`, `rd.hero-film`, after the template's
//   (enhance.ts `HERO_FILM_SLOT` reads it), re-encoded the same way:
//     reddoor-maint video <original.mp4> --profile player --name media-studios-hero-film --out <dir>
//   Both films' outputs go in the one `--film-dir`.
//
// `--assets-only` uploads what is missing and stops before the documents, for
// a change that reaches Prismic as a release instead of the Migration release.
//
// It writes through the Migration API: drafts in the repository's Migration
// release, published from the Prismic dashboard. `--out` also writes the
// documents' data as JSON, for the local fixture build
// (scripts/fixtures/prismic-fixture.mjs).
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
export const REPOSITORY = "media-studios";

/** The live paths, as `frozen_page` uids. */
export const PAGES = [
  "home",
  "3100-thornton",
  "2255-ontario",
  "2233-ontario",
  "3333-empire",
  "3355-empire",
];

/** Each page's title as live gives it (og:title), the site's name for home. */
export const TITLES = {
  home: "Media Studios",
  "3100-thornton": "3100 Thornton",
  "2255-ontario": "2255 Ontario",
  "2233-ontario": "2233 Ontario",
  "3333-empire": "3333 Empire",
  "3355-empire": "3355 Empire",
};

export const FILM = "media-studios-film-720.mp4";
/** The live film's file: a `<video src>` slot, so it takes a media URL. */
export const FILM_SOURCE = "cb588e7c-da36-483d-b630-1143bed8ea3d.mp4";

/** The home hero's own film, which live opens in an overlay from its play glyph. */
export const HERO_FILM = "media-studios-hero-film-720.mp4";
/** Its slot on `home`: no template token names it (live's markup holds no
 *  video there), so it follows the template's slots. enhance.ts reads it. */
export const HERO_FILM_SLOT = "rd.hero-film";
/** The re-encoded files, found in the library by file name on a later run. The
 *  posters `reddoor-maint video` writes beside them are not uploaded: no page
 *  shows one (the band film rests on its own frame, enhance.ts `filmStill`,
 *  and the hero film plays as it opens). */
export const FILM_FILES = [FILM, HERO_FILM];

const ORIGINALS = "dv4tl7yyk1zlp.cloudfront.net";
const MEDIA_FILE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.\w+/;

/**
 * @typedef {{ id: string, url: string, width?: number, height?: number, filename?: string, notes?: string }} Asset
 * @typedef {Record<string, { title: string, alt: string, decorative: boolean, clientReview: boolean, note?: string }>} AltText
 * @typedef {{ key: string, kind: "text" | "image" }} TemplateSlot
 * @typedef {{ key: string, kind: string, text?: string, url?: string }} FreezeSlot
 */

/** @param {Uint8Array} bytes */
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** @param {string | undefined} url */
export const mediaFile = (url) => MEDIA_FILE.exec(url ?? "")?.[0];

/**
 * Every slot the template names, in the order it first names them.
 * @param {string} template
 * @returns {TemplateSlot[]}
 */
export function templateSlots(template) {
  /** @type {Map<string, TemplateSlot>} */
  const seen = new Map();
  for (const m of template.matchAll(/⟦([ti]):([^⟧]+)⟧/g)) {
    const key = /** @type {string} */ (m[2]);
    if (!seen.has(key)) seen.set(key, { key, kind: m[1] === "t" ? "text" : "image" });
  }
  return [...seen.values()];
}

/** The named entities an HTML serializer writes into text. */
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };

/**
 * A freeze slot's text as a person reads it. The freezer records each text
 * node as it sits in the serialized HTML, entities and all
 * (`Airport &amp; Regional`), and a Prismic rich-text field holds plain text:
 * written as it came, an editor would see `&amp;` and the page would render
 * it double-escaped (from-doc.ts escapes the text again).
 * @param {string} text
 */
export function decodeHtmlText(text) {
  return text.replace(/&(?:#(\d+)|#x([0-9a-fA-F]+)|(\w+));/g, (whole, dec, hex, name) => {
    if (dec) return String.fromCodePoint(Number(dec));
    if (hex) return String.fromCodePoint(parseInt(hex, 16));
    return Object.hasOwn(ENTITIES, name)
      ? ENTITIES[/** @type {keyof typeof ENTITIES} */ (name)]
      : whole;
  });
}

/** @param {string} hex */
export function decodeCfEmail(hex) {
  const key = parseInt(hex.slice(0, 2), 16);
  let s = "";
  for (let i = 2; i < hex.length; i += 2)
    s += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  return s;
}

/**
 * The email address behind each text slot the template wraps in a Cloudflare
 * email-protection span (`data-cfemail="<hex>">⟦t:KEY⟧`).
 * @param {string} template
 * @returns {Map<string, string>}
 */
export function emailSlots(template) {
  return new Map(
    [...template.matchAll(/data-cfemail="([0-9a-fA-F]+)"[^>]*>⟦t:([^⟧]+)⟧/g)].map((m) => [
      /** @type {string} */ (m[2]),
      decodeCfEmail(/** @type {string} */ (m[1])),
    ]),
  );
}

/**
 * The source of each media file the freezes place, with the capture's sha256:
 * the original on Blux's originals host, under whichever site's uuid served it
 * (the Pinnacle's, for six of them); or, where that original answers 403, the
 * full-size rendition the capture committed in its place (`renditionOf`). A
 * file live did not serve at capture (HTTP 403/500 on both hosts) has no entry.
 * @param {{ files: Array<{ url: string, sha256?: string, title?: string, path?: string, renditionOf?: string }> }} manifest
 * @param {Set<string>} wanted
 * @returns {Map<string, { file: string, sha256: string, title?: string, source: { url?: string, path?: string } }>}
 */
export function originalsFor(manifest, wanted) {
  const out = new Map();
  for (const f of manifest.files) {
    const file = mediaFile(f.renditionOf ?? f.url);
    if (!file || !wanted.has(file) || !f.sha256) continue;
    if (f.renditionOf !== undefined && f.path) {
      const path = join(root, "matching/spec/capture", f.path);
      out.set(file, { file, sha256: f.sha256, title: f.title, source: { path } });
    } else if (new URL(f.url).host === ORIGINALS) {
      out.set(file, { file, sha256: f.sha256, title: f.title, source: { url: f.url } });
    }
  }
  return out;
}

/**
 * The alt text a placed image carries.
 * @param {string} file
 * @param {AltText} altText
 */
export function altInPlace(file, altText) {
  const entry = altText[file];
  if (entry === undefined) throw new Error(`no alt text written for ${file}`);
  return entry.decorative ? "" : entry.alt;
}

/**
 * An image field for a live media file: its uploaded original with its alt
 * text. A file with no upload is an empty field, as a visitor sees it today.
 * @param {string | undefined} file
 * @param {Map<string, Asset>} assets
 * @param {AltText} altText
 * @returns {any}
 */
export function imageField(file, assets, altText) {
  const a = file ? assets.get(file) : undefined;
  if (!file || !a) return {};
  return {
    id: a.id,
    url: a.url,
    dimensions: { width: a.width ?? 0, height: a.height ?? 0 },
    edit: { x: 0, y: 0, zoom: 1, background: "transparent" },
    alt: altInPlace(file, altText),
    copyright: null,
  };
}

/**
 * One page's slot group, in the Migration API's shape.
 * @param {{ template: string, freeze: FreezeSlot[], assets: Map<string, Asset>, film: Asset | undefined, altText: AltText }} input
 * @returns {any[]}
 */
export function buildSlots({ template, freeze, assets, film, altText }) {
  const emails = emailSlots(template);
  const byKey = new Map(freeze.map((s) => [s.key, s]));
  return templateSlots(template).map(({ key, kind }) => {
    const from = byKey.get(key);
    if (!from) throw new Error(`the freeze has no slot ${key}`);
    if (from.kind !== kind)
      throw new Error(`slot ${key} is ${from.kind} in the freeze, ${kind} here`);
    if (kind === "text") {
      const text = emails.get(key) ?? decodeHtmlText(from.text ?? "");
      return {
        key,
        kind,
        text: text.trim() ? [{ type: "paragraph", text, spans: [] }] : [],
        image: {},
        media_url: null,
      };
    }
    const file = mediaFile(from.url);
    if (file === FILM_SOURCE) {
      return { key, kind, text: [], image: {}, media_url: film?.url ?? null };
    }
    return { key, kind, text: [], image: imageField(file, assets, altText), media_url: null };
  });
}

/**
 * The page's document data.
 * @param {string} uid
 * @param {{ template: string, freeze: { metaImageUrl?: string, slots: FreezeSlot[] }, assets: Map<string, Asset>, film: Asset | undefined, heroFilm?: Asset | undefined, altText: AltText }} input
 */
export function pageData(uid, { template, freeze, assets, film, heroFilm, altText }) {
  const title = /** @type {Record<string, string>} */ (TITLES)[uid];
  if (!title) throw new Error(`no title for ${uid}`);
  return {
    title,
    meta_title: title,
    meta_description: null,
    // Live's og:image for the page.
    meta_image: imageField(mediaFile(freeze.metaImageUrl), assets, altText),
    slots: [
      ...buildSlots({ template, freeze: freeze.slots, assets, film, altText }),
      ...(uid === "home" ? [heroFilmSlot(heroFilm)] : []),
    ],
  };
}

/**
 * The home hero's film slot: a media url, as the band film's `<video src>`
 * slot holds one, so an editor replaces it the same way.
 * @param {Asset | undefined} heroFilm
 */
export function heroFilmSlot(heroFilm) {
  return {
    key: HERO_FILM_SLOT,
    kind: "image",
    text: [],
    image: {},
    media_url: heroFilm?.url ?? null,
  };
}

/**
 * The re-encoded films: each one the library already holds, by
 * file name, and an upload for each it does not, from `filmDir`. Without
 * `filmDir` a missing one stops the run.
 * @param {Asset[]} existing
 * @param {string | undefined} filmDir
 */
export function filmPlan(existing, filmDir) {
  /** @type {Map<string, Asset>} */
  const found = new Map();
  /** @type {Array<{ file: string, title: string, source: { path: string } }>} */
  const uploads = [];
  for (const file of FILM_FILES) {
    const asset = existing.find((a) => a.filename === file);
    if (asset) found.set(file, asset);
    else if (filmDir) uploads.push({ file, title: file, source: { path: join(filmDir, file) } });
    else throw new Error(`${file} is not uploaded: pass --film-dir (see the header)`);
  }
  return { found, uploads };
}

/** @param {string} token */
export async function listAssets(token) {
  /** @type {Asset[]} */
  const all = [];
  let cursor;
  for (;;) {
    const url = new URL("https://asset-api.prismic.io/assets");
    url.searchParams.set("limit", "100");
    if (cursor) url.searchParams.set("cursor", cursor);
    const res = await fetch(url, {
      headers: { repository: REPOSITORY, authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Asset API list: HTTP ${res.status}`);
    const body = await res.json();
    all.push(...(body.items ?? []));
    if (!body.cursor || (body.items ?? []).length === 0) return all;
    cursor = body.cursor;
  }
}

/** @param {{ path?: string, url?: string }} source */
async function bytesOf(source) {
  if (source.path) return readFile(source.path);
  if (!source.url) throw new Error("a source needs a path or a url");
  const res = await fetch(source.url);
  if (!res.ok) throw new Error(`${source.url}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const assetsOnly = args.includes("--assets-only");
  const flag = (/** @type {string} */ name) => {
    const i = args.indexOf(name);
    const v = i >= 0 ? args[i + 1] : undefined;
    return v && !v.startsWith("--") ? v : undefined;
  };
  // Needed only until the film is uploaded: after that it is found in the
  // library by its file name.
  const filmDir = flag("--film-dir");
  const outFile = flag("--out");
  const token = process.env.PRISMIC_TOKEN_MEDIA_STUDIOS || process.env.PRISMIC_WRITE_TOKEN;
  if (!token) throw new Error("PRISMIC_TOKEN_MEDIA_STUDIOS is not set");

  const manifest = JSON.parse(
    await readFile(join(root, "matching/spec/capture/manifest.json"), "utf8"),
  );
  const altText = JSON.parse(await readFile(join(here, "alt-text.json"), "utf8"));
  /** @type {Record<string, { template: string, freeze: any }>} */
  const pages = {};
  for (const uid of PAGES) {
    pages[uid] = {
      template: await readFile(join(root, `src/lib/frozen-page/frozen/${uid}.html`), "utf8"),
      freeze: JSON.parse(
        await readFile(join(root, `matching/spec/freeze/${uid}.slots.json`), "utf8"),
      ),
    };
  }

  // Every media file a template places, plus each page's og:image.
  const wanted = new Set();
  for (const { template, freeze } of Object.values(pages)) {
    const byKey = new Map(freeze.slots.map((/** @type {FreezeSlot} */ s) => [s.key, s]));
    for (const s of templateSlots(template)) {
      const f = s.kind === "image" ? mediaFile(byKey.get(s.key)?.url) : undefined;
      if (f && f !== FILM_SOURCE) wanted.add(f);
    }
    const og = mediaFile(freeze.metaImageUrl);
    if (og) wanted.add(og);
  }
  const originals = originalsFor(manifest, wanted);
  const unserved = [...wanted].filter((f) => !originals.has(f));

  /** @type {Array<{ file: string, title: string, sha256?: string, source: { path?: string, url?: string } }>} */
  const uploads = [
    ...[...originals.values()].map((o) => ({
      file: o.file,
      title: o.title ?? o.file,
      sha256: o.sha256,
      source: o.source,
    })),
  ];

  const prismic = await import("@prismicio/client");
  const writeClient = prismic.createWriteClient(REPOSITORY, { writeToken: token });
  const existing = await listAssets(token);
  const byNote = new Map(
    existing.flatMap((a) =>
      (/sha256:([0-9a-f]{64})/.exec(a.notes ?? "") ?? []).slice(1).map((h) => [h, a]),
    ),
  );

  /** @type {Map<string, Asset>} */
  const assets = new Map();
  const films = filmPlan(existing, filmDir);
  for (const [file, asset] of films.found) assets.set(file, asset);
  uploads.push(...films.uploads);
  let uploaded = 0;
  for (const u of uploads) {
    const bytes = await bytesOf(u.source);
    const hash = sha256(bytes);
    if (u.sha256 && hash !== u.sha256)
      throw new Error(`${u.file}: sha256 ${hash} is not the manifest's`);
    const found = byNote.get(hash);
    if (found) {
      assets.set(u.file, found);
      continue;
    }
    const alt = FILM_FILES.includes(u.file) ? undefined : altText[u.file]?.alt || undefined;
    if (dryRun) {
      assets.set(u.file, {
        id: `dry-${u.file}`,
        url: `https://example.invalid/${u.file}`,
        width: 1,
        height: 1,
      });
    } else {
      // createAsset is the client's own upload call (public in its JS, private
      // in its types); the Migration helper would re-upload on every run.
      const asset = await /** @type {any} */ (writeClient).createAsset(bytes, u.title, {
        alt,
        notes: `sha256:${hash} · seeded from ${u.source.url ?? u.file} · alt for client review`,
        tags: ["media-studios-seed"],
      });
      assets.set(u.file, asset);
      byNote.set(hash, asset);
    }
    uploaded++;
    console.log(`upload ${u.file} (${bytes.length} bytes)${dryRun ? " [dry]" : ""}`);
  }
  console.log(
    `assets: ${uploads.length} in all, ${uploaded} uploaded, ${uploads.length - uploaded} already there; ${unserved.length} not in the capture: ${unserved.join(", ")}`,
  );

  if (assetsOnly) return console.log("--assets-only: no document written");

  const film = assets.get(FILM);
  const heroFilm = assets.get(HERO_FILM);
  /** @type {Record<string, any>} */
  const data = {};
  for (const uid of PAGES) {
    data[uid] = pageData(uid, { ...pages[uid], assets, film, heroFilm, altText });
    const slots = data[uid].slots;
    console.log(
      `frozen_page/${uid}: ${slots.length} slots (${slots.filter((/** @type {any} */ s) => s.image?.id).length} images bound, ${slots.filter((/** @type {any} */ s) => s.kind === "text").length} text)`,
    );
  }
  if (outFile) await writeFile(outFile, `${JSON.stringify(data, null, 2)}\n`);
  if (dryRun) return console.log("dry run: nothing written to Prismic");

  const client = prismic.createClient(REPOSITORY);
  const migration = prismic.createMigration();
  for (const uid of PAGES) {
    // Only "not found" means there is no published page to update; anything
    // else stops the run rather than creating a second document.
    const doc = await client
      .getByUID("frozen_page", uid)
      .catch((e) =>
        e instanceof prismic.NotFoundError || e instanceof prismic.ParsingError
          ? null
          : Promise.reject(e),
      );
    const label = `${TITLES[/** @type {keyof typeof TITLES} */ (uid)]} (frozen)`;
    if (doc) migration.updateDocument({ ...doc, data: data[uid] }, label);
    else
      migration.createDocument({ type: "frozen_page", uid, lang: "en-us", data: data[uid] }, label);
  }
  await writeClient.migrate(migration, {
    reporter: (e) =>
      e.type.endsWith(":done") || e.type === "end" ? console.log(e.type) : undefined,
  });
  console.log(
    "frozen_page documents written to the Migration release: publish it in the dashboard",
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    // The Migration API's validation errors carry the field-level reasons here.
    if (e?.response) console.error(JSON.stringify(e.response, null, 2));
    process.exit(1);
  });
}
