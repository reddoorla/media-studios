import { describe, it, expect } from "vitest";
import { startBandFilmAtZero } from "./band-film";

/** jsdom loads no media, so the film's `readyState` is set here: 1 is HAVE_METADATA, 2 HAVE_CURRENT_DATA. */
const loaded = (video: HTMLVideoElement, readyState: 0 | 1 | 2) =>
  Object.defineProperty(video, "readyState", { configurable: true, value: readyState });

function bandWithFilm(): HTMLVideoElement {
  document.body.innerHTML = `<div id="page-block-7"><video src="https://x/film.mp4#t=1" controls></video></div>`;
  const video = document.querySelector<HTMLVideoElement>("#page-block-7 video")!;
  loaded(video, 2);
  return video;
}

describe("startBandFilmAtZero (MarkUp 12-17 review: the still is 0:01, play starts at 0)", () => {
  it("resets the band film to 0 on its first play", () => {
    const video = bandWithFilm();
    const cleanup = startBandFilmAtZero(document);
    video.currentTime = 1;
    video.dispatchEvent(new Event("play"));
    expect(video.currentTime).toBe(0);
    cleanup();
  });
  it("a seek made before the first play is kept", () => {
    const video = bandWithFilm();
    const cleanup = startBandFilmAtZero(document);
    video.currentTime = 40;
    video.dispatchEvent(new Event("play"));
    expect(video.currentTime).toBe(40);
    cleanup();
  });
  it("only once: a later play after a user seek is left alone", () => {
    const video = bandWithFilm();
    const cleanup = startBandFilmAtZero(document);
    video.currentTime = 1;
    video.dispatchEvent(new Event("play"));
    video.currentTime = 5;
    video.dispatchEvent(new Event("play"));
    expect(video.currentTime).toBe(5);
    cleanup();
  });
  it("pressed before the film's metadata arrives, still starts at 0 (#16)", () => {
    const video = bandWithFilm();
    loaded(video, 0);
    const cleanup = startBandFilmAtZero(document);
    video.dispatchEvent(new Event("play"));
    // The browser goes to `#t=1` once it knows the film.
    loaded(video, 1);
    video.currentTime = 1;
    video.dispatchEvent(new Event("loadedmetadata"));
    expect(video.currentTime).toBe(0);
    cleanup();
  });
  it("still starts at 0 where the browser goes to 0:01 only with the first frame", () => {
    for (const pressedAt of [0, 1] as const) {
      const video = bandWithFilm();
      loaded(video, pressedAt);
      const cleanup = startBandFilmAtZero(document);
      video.dispatchEvent(new Event("play"));
      if (pressedAt === 0) video.dispatchEvent(new Event("loadedmetadata"));
      expect(video.currentTime).toBe(0);
      loaded(video, 2);
      video.currentTime = 1;
      video.dispatchEvent(new Event("loadeddata"));
      expect(video.currentTime, `play pressed at readyState ${pressedAt}`).toBe(0);
      cleanup();
    }
  });
  it("leaves the film alone if the page goes before the metadata arrives", () => {
    const video = bandWithFilm();
    loaded(video, 0);
    const cleanup = startBandFilmAtZero(document);
    video.dispatchEvent(new Event("play"));
    cleanup();
    video.currentTime = 1;
    video.dispatchEvent(new Event("loadedmetadata"));
    video.dispatchEvent(new Event("loadeddata"));
    expect(video.currentTime).toBe(1);
  });
  it("does nothing when the page has no band film", () => {
    document.body.innerHTML = `<div id="page-block-0"></div>`;
    const cleanup = startBandFilmAtZero(document);
    expect(() => cleanup()).not.toThrow();
  });
});
