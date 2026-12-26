import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ browser: true }));
vi.mock("$app/env", () => ({
  get browser() {
    return env.browser;
  },
}));

import { frozenArtifacts } from "./artifacts";
import { frozenMarkup, SERVER_MARKUP } from "./markup";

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

  it("gives a page opened from another one its markup", async () => {
    document.documentElement.dataset.hydrated = "";
    expect(await frozenMarkup("3333-empire")).toEqual(frozenArtifacts["3333-empire"]);
  });
});
