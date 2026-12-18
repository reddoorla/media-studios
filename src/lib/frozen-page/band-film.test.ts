import { describe, it, expect } from "vitest";
import { startBandFilmAtZero } from "./band-film";

function bandWithFilm(): HTMLVideoElement {
  document.body.innerHTML = `<div id="page-block-7"><video src="https://x/film.mp4#t=1" controls></video></div>`;
  return document.querySelector<HTMLVideoElement>("#page-block-7 video")!;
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
  it("does nothing when the page has no band film", () => {
    document.body.innerHTML = `<div id="page-block-0"></div>`;
    const cleanup = startBandFilmAtZero(document);
    expect(() => cleanup()).not.toThrow();
  });
});
