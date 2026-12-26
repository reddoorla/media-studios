import { browser } from "$app/env";

import type { FrozenArtifact } from "./artifacts";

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

/**
 * What the template is while the first page hydrates: a comment, never drawn.
 * Not an empty string, which Svelte takes for a block with nothing in it: it
 * then finds the server's markup, calls it a mismatch and clears the page.
 */
export const SERVER_MARKUP = "<!-- the server's markup -->";

/** The server's markup, held while the first page hydrates. */
let serverRoot: Element | null = null;

/**
 * The server's markup if hydration threw it away, else null.
 *
 * When the HTML is not what the server wrote (a proxy strips comments, an
 * extension adds an element), Svelte clears the page and draws it again from
 * the props, which hold only the placeholder. The element it cleared is still
 * whole, so the page is redrawn from that, at once and with nothing to fetch.
 * Its stylesheet is in the head, which Svelte does not clear.
 */
export const droppedMarkup = () =>
  serverRoot && !serverRoot.isConnected ? serverRoot.outerHTML : null;

/**
 * The committed template and stylesheet for `uid`, for a universal `load`.
 *
 * Neither while the first page hydrates: the server has already written the
 * markup, and Svelte keeps an `{@html}` block's server markup without reading
 * its value (FrozenPage.svelte), so the file would be fetched to be thrown
 * away. The root layout marks the page `data-hydrated` once that is over; a
 * page opened from another one, or refreshed in a preview, needs the file.
 */
export async function frozenMarkup(uid: string): Promise<FrozenArtifact> {
  if (browser && !("hydrated" in document.documentElement.dataset)) {
    serverRoot = document.querySelector(".frozen-root");
    return { template: SERVER_MARKUP, styleCss: "" };
  }
  serverRoot = null;
  const [template = "", styleCss = ""] = await Promise.all([
    htmls[`./frozen/${uid}.html`]?.(),
    styles[`./frozen/${uid}.style.css`]?.(),
  ]);
  return { template, styleCss };
}
