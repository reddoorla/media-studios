import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ browser: true }));
vi.mock("$app/env", () => ({
  get browser() {
    return env.browser;
  },
}));

import { frozenArtifacts } from "./artifacts";
import { droppedMarkup, frozenMarkup, SERVER_MARKUP } from "./markup";

beforeEach(() => {
  env.browser = true;
});
afterEach(() => {
  delete document.documentElement.dataset.hydrated;
});

describe("frozenMarkup", () => {
  it("gives the server each page's committed template and stylesheet", async () => {
    env.browser = false;
    expect(Object.keys(frozenArtifacts)).toHaveLength(6);
    for (const [uid, artifact] of Object.entries(frozenArtifacts)) {
      expect(await frozenMarkup(uid), uid).toEqual(artifact);
    }
  });

  it("fetches nothing while the first page hydrates: its markup is already there", async () => {
    expect(await frozenMarkup("home")).toEqual({ template: SERVER_MARKUP, styleCss: "" });
  });

  it("hands back the server's markup only once hydration has dropped it", async () => {
    document.body.innerHTML = `<div><div class="frozen-root"><p>Page</p></div></div>`;
    await frozenMarkup("home");
    expect(droppedMarkup()).toBeNull();
    document.body.textContent = "";
    expect(droppedMarkup()).toBe(`<div class="frozen-root"><p>Page</p></div>`);
    // The next page opened has its own.
    document.documentElement.dataset.hydrated = "";
    await frozenMarkup("3333-empire");
    expect(droppedMarkup()).toBeNull();
  });

  it("gives a page opened from another one its markup", async () => {
    document.documentElement.dataset.hydrated = "";
    expect(await frozenMarkup("3333-empire")).toEqual(frozenArtifacts["3333-empire"]);
  });
});
