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

  it("listens for a visitor who moves the page while it loads, and only while it is up", () => {
    // holdSection's own listeners: nothing else here takes a touchstart.
    const on = vi.spyOn(window, "addEventListener");
    const off = vi.spyOn(window, "removeEventListener");
    const touches = (spy: typeof on | typeof off) =>
      spy.mock.calls.filter(([type]) => type === "touchstart").length;
    const { unmount } = render(FrozenPage, {
      props: { template: `<div class="frozen-root"></div>`, styleCss: "", slots: [] },
    });
    expect(touches(on)).toBe(1);
    unmount();
    expect(touches(off)).toBeGreaterThan(0);
    vi.restoreAllMocks();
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
  const overlay = () => document.querySelector<HTMLDialogElement>("dialog[open]");
  const glyph = () => document.querySelector<HTMLAnchorElement>("a.rd-play")!;

  beforeEach(() => {
    // jsdom has no <dialog> behaviour: open and close flip the attribute
    // (as Modal.test.ts does), and close fires the event a real one fires.
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function () {
        this.setAttribute("open", "");
      };
      HTMLDialogElement.prototype.close = function () {
        this.removeAttribute("open");
        this.dispatchEvent(new Event("close"));
      };
    }
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.style.overflow = "";
  });

  it("opens the hero's own film, not the band's, in an overlay", async () => {
    render(FrozenPage, { props: { template, styleCss: "", slots } });
    await fireEvent.click(glyph());
    const video = overlay()?.querySelector("video");
    expect(video?.getAttribute("src")).toBe(HERO);
    expect(video?.hasAttribute("controls")).toBe(true);
    expect(video?.hasAttribute("playsinline")).toBe(true);
    expect(video?.hasAttribute("autoplay")).toBe(true);
    expect(overlay()?.getAttribute("aria-label")).toBe("Video");
  });

  it("takes the click before SvelteKit's router sees it", async () => {
    // The router listens on <html> as a click bubbles; a film link it saw
    // unprevented counted as a navigation away (review round 1, lens A).
    render(FrozenPage, { props: { template, styleCss: "", slots } });
    let seenPrevented: boolean | undefined;
    const router = (e: Event) => (seenPrevented = e.defaultPrevented);
    document.documentElement.addEventListener("click", router);
    await fireEvent.click(glyph());
    document.documentElement.removeEventListener("click", router);
    expect(seenPrevented).toBe(true);
  });

  it("leaves a modified click to the browser (a new tab, a download)", async () => {
    render(FrozenPage, { props: { template, styleCss: "", slots } });
    for (const mod of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
      await fireEvent.click(glyph(), { [mod]: true });
      expect(overlay(), mod).toBeNull();
    }
    // A middle click (a new tab), not the primary button.
    await fireEvent.click(glyph(), { button: 1 });
    expect(overlay(), "button 1").toBeNull();
  });

  it("locks the page behind it while open", async () => {
    render(FrozenPage, { props: { template, styleCss: "", slots } });
    await fireEvent.click(glyph());
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("is a link to the hero's film without a script", () => {
    const { container } = render(FrozenPage, { props: { template, styleCss: "", slots } });
    expect(container.querySelector("a.rd-play")?.getAttribute("href")).toBe(HERO);
  });

  it("moves focus to the film, and back to the glyph when the dialog closes (Escape: the smoke test)", async () => {
    render(FrozenPage, { props: { template, styleCss: "", slots } });
    glyph().focus();
    await fireEvent.click(glyph());
    await waitFor(() => expect(document.activeElement?.tagName).toBe("VIDEO"));
    // Escape on a modal <dialog> closes it natively, wherever focus is.
    overlay()!.close();
    await waitFor(() => expect(overlay()).toBeNull());
    expect(document.querySelector("dialog video")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(glyph()));
  });

  it("closes from its close button, pausing the film, and returns focus", async () => {
    render(FrozenPage, { props: { template, styleCss: "", slots } });
    await fireEvent.click(glyph());
    const pause = HTMLMediaElement.prototype.pause as unknown as ReturnType<typeof vi.fn>;
    await fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(pause).toHaveBeenCalled();
    await waitFor(() => expect(overlay()).toBeNull());
    expect(document.body.style.overflow).toBe("");
    await waitFor(() => expect(document.activeElement).toBe(glyph()));
  });

  it("goes to the band's film while the hero's slot is empty", async () => {
    render(FrozenPage, { props: { template, styleCss: "", slots: slots.slice(0, 1) } });
    expect(glyph().getAttribute("href")).toBe("#page-block-7");
    await fireEvent.click(glyph());
    expect(overlay()).toBeNull();
    expect(document.querySelector("dialog")).toBeNull();
  });
});
