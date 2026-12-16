// Test tooling only: never imported by the site, never run in production or CI.
//
// Until the operator publishes the seed's Migration release, the `media-studios`
// Prismic repository has no published `frozen_page` document, so a build
// cannot prerender a page. This preload answers the Prismic content API from
// the seed's own output instead, so the gates (matching, Lighthouse, axe,
// overflow) can run on a real production build of the real content:
//
//   node scripts/seed/seed-frozen-pages.mjs --dry-run --out /tmp/frozen-pages.json
//   PRISMIC_FIXTURE=/tmp/frozen-pages.json \
//     NODE_OPTIONS="--import ./scripts/fixtures/prismic-fixture.mjs" pnpm build
//   PRISMIC_FIXTURE=… NODE_OPTIONS=… pnpm preview
//
// It replaces `globalThis.fetch` for one host, `media-studios.cdn.prismic.io`,
// and passes every other request through. Image URLs in the fixture are the
// real `images.prismic.io` ones the seed uploaded. NODE_OPTIONS carries it into
// SvelteKit's prerender child process.

import { readFileSync } from "node:fs";

const file = process.env.PRISMIC_FIXTURE;
if (!file) throw new Error("prismic-fixture: set PRISMIC_FIXTURE to the seed's --out JSON");

const HOST = "media-studios.cdn.prismic.io";
const REF = "fixture-master-ref";
const PUBLISHED = "2026-12-15T00:00:00+0000";

/** @type {Record<string, Record<string, unknown>>} */
const data = JSON.parse(readFileSync(file, "utf8"));
const docs = Object.entries(data).map(([uid, d]) => ({
  id: `fixture-${uid}`,
  uid,
  url: uid === "home" ? "/" : `/${uid}`,
  type: "frozen_page",
  href: `https://${HOST}/api/v2/documents/search?ref=${REF}&q=%5B%5B%3Ad+%3D+at%28document.id%2C+%22fixture-${uid}%22%29+%5D%5D`,
  tags: [],
  first_publication_date: PUBLISHED,
  last_publication_date: PUBLISHED,
  slugs: [],
  linked_documents: [],
  lang: "en-us",
  alternate_languages: [],
  data: d,
}));

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const repository = {
  refs: [{ id: "master", ref: REF, label: "Master", isMasterRef: true }],
  bookmarks: {},
  languages: [{ id: "en-us", name: "English - United States" }],
  types: { frozen_page: "Frozen page" },
  tags: [],
  forms: {
    everything: {
      method: "GET",
      enctype: "application/x-www-form-urlencoded",
      action: `https://${HOST}/api/v2/documents/search`,
      fields: {
        ref: { type: "String", multiple: false },
        q: { type: "String", multiple: true },
        lang: { type: "String", multiple: false },
        page: { type: "Integer", multiple: false, default: "1" },
        pageSize: { type: "Integer", multiple: false, default: "20" },
      },
    },
  },
  oauth_initiate: `https://${HOST}/auth`,
  oauth_token: `https://${HOST}/auth/token`,
  version: "fixture",
  license: "All Rights Reserved",
  experiments: { draft: [], running: [] },
};

/** Every `at(path, "value")` predicate in the query, as [path, value]. */
function predicates(params) {
  const out = [];
  for (const q of params.getAll("q")) {
    for (const m of q.matchAll(/at\(\s*([\w.]+)\s*,\s*"([^"]*)"\s*\)/g)) out.push([m[1], m[2]]);
    if (/\b(?!at\()\w+\(/.test(q.replace(/at\(/g, ""))) {
      throw new Error(`prismic-fixture: unsupported predicate in ${q}`);
    }
  }
  return out;
}

function matches(doc, [path, value]) {
  if (path === "document.type") return doc.type === value;
  if (path === "document.id") return doc.id === value;
  const uid = /^my\.(\w+)\.uid$/.exec(path);
  if (uid) return doc.type === uid[1] && doc.uid === value;
  throw new Error(`prismic-fixture: unsupported predicate path ${path}`);
}

function search(url) {
  const preds = predicates(url.searchParams);
  const found = docs.filter((d) => preds.every((p) => matches(d, p)));
  const pageSize = Number(url.searchParams.get("pageSize") ?? 20);
  const page = Number(url.searchParams.get("page") ?? 1);
  const results = found.slice((page - 1) * pageSize, page * pageSize);
  const total_pages = Math.max(1, Math.ceil(found.length / pageSize));
  return {
    page,
    results_per_page: pageSize,
    results_size: results.length,
    total_results_size: found.length,
    total_pages,
    next_page: page < total_pages ? "next" : null,
    prev_page: null,
    results,
    version: "fixture",
    license: "All Rights Reserved",
  };
}

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const url = new URL(raw);
  if (url.hostname !== HOST) return realFetch(input, init);
  if (url.pathname === "/api/v2" || url.pathname === "/api/v2/") return json(repository);
  if (url.pathname === "/api/v2/documents/search") return json(search(url));
  return json({ message: `prismic-fixture: no route for ${url.pathname}` }, 404);
};
