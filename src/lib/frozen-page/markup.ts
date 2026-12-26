import { browser } from "$app/env";

import type { FrozenArtifact } from "./artifacts";
import { FROZEN_ENHANCE_CSS } from "./enhance";

// A frozen page's markup, fetched by uid as a file of its own. It used to
// travel in the page's data, so every page shipped its template twice: as
// HTML, and again as text in the hydration script (half of `/`'s 200KB, #9).

const htmls = import.meta.glob("./frozen/*.html", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

const styles = import.meta.glob("./frozen/*.style.css", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

/** The markup, and whether the slots are already filled in. */
export interface FrozenMarkup extends FrozenArtifact {
  drawn?: boolean;
}

/**
 * The first page's markup and stylesheet as the server wrote them, read out of
 * the document before anything has touched it.
 *
 * Svelte keeps an `{@html}` block's server markup without reading its value,
 * so any stand-in would do while hydration works. When the HTML was altered on
 * the way (a proxy strips comments, an extension adds an element) it clears
 * the page and draws it again from the props, so they must hold the real page.
 */
function fromDocument(): FrozenMarkup | null {
  const root = document.querySelector(".frozen-root");
  const css = [...document.querySelectorAll("style")]
    .map((style) => style.textContent)
    .find((text) => text.endsWith(FROZEN_ENHANCE_CSS));
  if (!root || css === undefined) return null;
  const phone = document.querySelector("style[data-rd-phone]");
  return {
    template: root.outerHTML + (phone?.outerHTML ?? ""),
    styleCss: css.slice(0, -FROZEN_ENHANCE_CSS.length),
    drawn: true,
  };
}

/**
 * The template and stylesheet for `uid`, for a universal `load`.
 *
 * On the first page the browser already has both, so nothing is fetched. The
 * root layout marks the page `data-hydrated` once that is over; a page opened
 * from another one, or refreshed in a preview, fetches the committed files.
 */
export async function frozenMarkup(uid: string): Promise<FrozenMarkup> {
  if (browser && !("hydrated" in document.documentElement.dataset)) {
    const drawn = fromDocument();
    if (drawn) return drawn;
  }
  const [template = "", styleCss = ""] = await Promise.all([
    htmls[`./frozen/${uid}.html`]?.(),
    styles[`./frozen/${uid}.style.css`]?.(),
  ]);
  return { template, styleCss };
}
