import { render, cleanup, fireEvent, screen, waitFor } from "@testing-library/svelte";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import FrozenPage from "./FrozenPage.svelte";

afterEach(() => cleanup());

describe("FrozenPage", () => {
  it("substitutes text + background-image slots, leaks no token", () => {
    const { container } = render(FrozenPage, {
      props: {
        template: `<div class="frozen-root"><h1>⟦t:s0.t0⟧</h1><div class="bg" style="background-image:url(⟦i:s0.i0⟧)"></div></div>`,
        styleCss: ".x{color:red}",
        slots: [
          { key: "s0.t0", kind: "text", text: "Distinguished Design" },
          { key: "s0.i0", kind: "image", url: "https://img.prismic.io/x.jpg" },
        ],
      },
    });
    expect(container.querySelector("h1")?.textContent).toBe("Distinguished Design");
    expect(container.querySelector(".bg")?.getAttribute("style")).toContain(
      "url('https://img.prismic.io/x.jpg')",
    );
    expect(container.innerHTML).not.toContain("⟦");
    // The freeze's stylesheet lands in the head: without it the page renders
    // unstyled and nothing else here would notice.
    expect(document.head.innerHTML).toContain(".x{color:red}");
  });

  it("renders missing slots as empty without leaving a raw token", () => {
    const { container } = render(FrozenPage, {
      props: {
        template: `<div class="frozen-root"><p>⟦t:absent⟧</p></div>`,
        styleCss: "",
        slots: [],
      },
    });
    expect(container.innerHTML).not.toContain("⟦");
  });
});

// The home hero's play button and its film (enhance.ts `linkPlayButton`): the
// two films are different, and the glyph opens the hero's own, as live does.
describe("FrozenPage — the hero's film", () => {
  const HERO = "https://media-studios.cdn.prismic.io/media-studios/hero-film-720.mp4";
  const BAND = "https://media-studios.cdn.prismic.io/media-studios/band-film-720.mp4";
  const template =
    `<div class="frozen-root"><div id="page-block-0"><div id="page-block-0-item-0" class="blocks0" style="cursor: pointer;" data-expand-item-ref="0"></div></div>` +
    `<div id="page-block-7"><video src="⟦i:h.i24⟧" controls></video></div></div>`;
  const slots = [
    { key: "h.i24", kind: "image" as const, url: BAND },
    { key: "rd.hero-film", kind: "image" as const, url: HERO },
  ];
  const overlay = () => document.querySelector<HTMLElement>('[role="dialog"]');
  const glyph = () => document.querySelector<HTMLAnchorElement>("a.rd-play")!;

  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  });
  afterEach(() => vi.restoreAllMocks());

  it("opens the hero's own film, not the band's, in an overlay", async () => {
    render(FrozenPage, { props: { template, styleCss: "", slots } });
    await fireEvent.click(glyph());
    const video = overlay()?.querySelector("video");
    expect(video?.getAttribute("src")).toBe(HERO);
    expect(video?.hasAttribute("controls")).toBe(true);
    expect(video?.hasAttribute("playsinline")).toBe(true);
    expect(video?.hasAttribute("autoplay")).toBe(true);
    expect(overlay()?.getAttribute("aria-modal")).toBe("true");
  });

  it("is a link to the hero's film without a script", () => {
    const { container } = render(FrozenPage, { props: { template, styleCss: "", slots } });
    expect(container.querySelector("a.rd-play")?.getAttribute("href")).toBe(HERO);
  });

  it("moves focus to the film, and back to the glyph when Escape closes it", async () => {
    render(FrozenPage, { props: { template, styleCss: "", slots } });
    glyph().focus();
    await fireEvent.click(glyph());
    await waitFor(() => expect(document.activeElement?.tagName).toBe("VIDEO"));
    await fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(overlay()).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(glyph()));
  });

  it("closes from its close button, pausing the film, and returns focus", async () => {
    render(FrozenPage, { props: { template, styleCss: "", slots } });
    await fireEvent.click(glyph());
    const pause = HTMLMediaElement.prototype.pause as unknown as ReturnType<typeof vi.fn>;
    await fireEvent.click(screen.getByRole("button", { name: "Close video" }));
    expect(pause).toHaveBeenCalled();
    await waitFor(() => expect(overlay()).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(glyph()));
  });

  it("goes to the band's film while the hero's slot is empty", async () => {
    render(FrozenPage, { props: { template, styleCss: "", slots: slots.slice(0, 1) } });
    expect(glyph().getAttribute("href")).toBe("#page-block-7");
    await fireEvent.click(glyph());
    expect(overlay()).toBeNull();
  });
});
