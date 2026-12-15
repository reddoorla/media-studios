import { error, redirect } from "@sveltejs/kit";

import { frozenArtifacts } from "$lib/frozen-page/artifacts";
import { resolveFrozen } from "$lib/frozen-page/load";
import { createClient, isPlaceholderRepo } from "$lib/prismicio";

export async function load({ params, fetch, cookies }) {
  if (params.uid === "home") redirect(308, "/");

  // See the root route: an unconfigured template answers 404 rather than
  // asking a repository that does not exist.
  if (isPlaceholderRepo) error(404, "Page not found");

  // Every page of this site is frozen: the five building pages
  // (src/lib/frozen-page/frozen/<uid>.html). A path with no committed
  // template is not a page, and answers 404 without asking Prismic: this
  // repository has no `page` type, so a `page` lookup would be a 400, not a
  // "not found".
  if (!Object.hasOwn(frozenArtifacts, params.uid)) error(404, "Page not found");

  const frozen = await resolveFrozen(createClient({ fetch, cookies }), params.uid);
  if (!frozen) error(404, "Page not found");
  return frozen;
}

// Prerender every frozen page at its live path, from the committed templates.
// "home" renders at "/" via the root route, so it is excluded here.
export function entries() {
  if (isPlaceholderRepo) return [];
  return Object.keys(frozenArtifacts)
    .filter((uid) => uid !== "home")
    .map((uid) => ({ uid }));
}
