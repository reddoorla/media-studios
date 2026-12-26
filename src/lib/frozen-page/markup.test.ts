import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ browser: true }));
vi.mock("$app/env", () => ({
  get browser() {
    return env.browser;
  },
}));

import { frozenArtifacts } from "./artifacts";
import { renderFrozen } from "./enhance";
import { frozenMarkup } from "./markup";
import { styleTag } from "./substitute";

beforeEach(() => {
  env.browser = true;
});
afterEach(() => {
  delete document.documentElement.dataset.hydrated;
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

describe("frozenMarkup", () => {
  it("gives the server each page's committed template and stylesheet", async () => {
    env.browser = false;
    expect(Object.keys(frozenArtifacts)).toHaveLength(6);
    for (const [uid, artifact] of Object.entries(frozenArtifacts)) {
      expect(await frozenMarkup(uid), uid).toEqual(artifact);
    }
  });

  it("reads the first page back out of the document, whole", async () => {
    const { template } = frozenArtifacts["home"]!;
    // Not the committed one: Vitest reads a .css file as empty.
    const styleCss = ".rd-band{color:red} ";
    const key = /⟦i:([^⟧]+)⟧/.exec(template)![1]!;
    const url = "https://images.prismic.io/x/a.jpg";
    const drawn = renderFrozen(template, new Map([[key, { url, width: 4000, height: 3000 }]]));
    document.head.innerHTML = `<style>a{}</style>${styleTag(styleCss)}`;
    document.body.innerHTML = `<div><b></b>${drawn}<i></i></div>`;

    const read = await frozenMarkup("home");
    expect(read.drawn).toBe(true);
    expect(read.styleCss).toBe(styleCss);
    // The phone's photos are chosen in a <style> beside the markup.
    expect(read.template).toMatch(/@media \(max-width:800px\)/);
    // As the browser writes it, which is how the server's own reads back.
    const asServed = document.createElement("div");
    asServed.innerHTML = drawn;
    expect(read.template).toBe(asServed.innerHTML);
  });

  it("fetches the files when the document does not hold the page", async () => {
    expect(await frozenMarkup("home")).toEqual(frozenArtifacts["home"]);
  });

  it("gives a page opened from another one its markup", async () => {
    document.documentElement.dataset.hydrated = "";
    // The page it was opened from is still on the screen.
    document.body.innerHTML = `<div class="frozen-root">Home</div>`;
    expect(await frozenMarkup("3333-empire")).toEqual(frozenArtifacts["3333-empire"]);
  });
});
