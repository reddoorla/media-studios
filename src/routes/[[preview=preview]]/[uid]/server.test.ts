import { describe, expect, it, vi } from "vitest";

// Every page of this site is frozen. The building pages answer at live's five
// paths, from their committed templates; any other path answers 404 without a
// Prismic query (this repository has no `page` type, so a `page` lookup would
// be a 400, not a "not found").
const prismic = vi.hoisted(() => ({
  getSingle: vi.fn(),
  getByUID: vi.fn(),
  getAllByType: vi.fn(),
}));
vi.mock("$lib/prismicio", () => ({
  isPlaceholderRepo: false,
  createClient: () => prismic,
}));

const { load, entries } = await import("./+page.server");
const root = await import("../+page.server");

/** Live's paths, measured 2026-12-10 (the native brief's start state). */
const BUILDINGS = ["3100-thornton", "2255-ontario", "2233-ontario", "3333-empire", "3355-empire"];

const doc = (uid: string) => ({
  uid,
  type: "frozen_page",
  data: { title: uid, slots: [] },
});

type LoadArg = Parameters<typeof load>[0];
const run = (uid: string, preview?: string) =>
  load({ params: { uid, preview }, fetch: globalThis.fetch, cookies: {} } as unknown as LoadArg);

const status = async (p: Promise<unknown>) =>
  p.then(
    () => 200,
    (e: { status?: number }) => e.status,
  );

describe("the building pages' route", () => {
  it("prerenders exactly live's five building paths", async () => {
    expect((await entries()).map((e) => e.uid).sort()).toEqual([...BUILDINGS].sort());
  });

  it.each(BUILDINGS)("serves /%s from its document", async (uid) => {
    prismic.getByUID.mockReset();
    prismic.getByUID.mockResolvedValue(doc(uid));
    const data = await run(uid);
    expect(data.frozen).toBe(true);
    // The markup comes from the universal load (markup.ts), never in this
    // data, which the page would carry a second time as script (#9).
    expect(JSON.stringify(data)).not.toContain("page-content");
    expect(prismic.getByUID).toHaveBeenCalledWith("frozen_page", uid);
  });

  it("answers 404 for a path that is not a page, without asking Prismic", async () => {
    prismic.getByUID.mockReset();
    prismic.getAllByType.mockReset();
    expect(await status(run("not-a-building"))).toBe(404);
    expect(prismic.getByUID).not.toHaveBeenCalled();
    expect(prismic.getAllByType).not.toHaveBeenCalled();
  });

  it("answers 404 for /contact, which this site does not have", async () => {
    expect(await status(run("contact"))).toBe(404);
  });

  it("sends /home to /", async () => {
    await expect(run("home")).rejects.toMatchObject({ status: 308, location: "/" });
  });

  it("keeps /preview/home in preview mode", async () => {
    await expect(run("home", "preview")).rejects.toMatchObject({
      status: 308,
      location: "/preview",
    });
  });
});

describe("the home route", () => {
  type RootArg = Parameters<typeof root.load>[0];
  const runRoot = () => root.load({ fetch: globalThis.fetch, cookies: {} } as unknown as RootArg);

  it("serves the frozen home page", async () => {
    prismic.getByUID.mockReset();
    prismic.getByUID.mockResolvedValue(doc("home"));
    const data = await runRoot();
    expect(data.frozen).toBe(true);
    expect(prismic.getByUID).toHaveBeenCalledWith("frozen_page", "home");
  });

  it("answers 404, not a native page, when the home document is missing", async () => {
    prismic.getByUID.mockReset();
    prismic.getByUID.mockResolvedValue(null);
    expect(await status(runRoot())).toBe(404);
  });
});
