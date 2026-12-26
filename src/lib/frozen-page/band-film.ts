import { FILM_BAND } from "./enhance";

/**
 * The band film opens on its frame at 0:01 (`filmStill`'s `#t=1`), so a
 * visitor who presses play would start a second in and lose the soundtrack's
 * first second. The first `play` resets it to 0 while the playhead is still at
 * that still; the listener then removes itself, so later plays and the
 * visitor's own seeks are untouched. A play pressed before the film has loaded
 * reads 0, and the browser goes to 0:01 later, so that one waits for it (#16):
 * by `loadedmetadata` in Chromium (measured), and by `loadeddata` in WebKit
 * (read in its source, not run). Returns the cleanup that removes the listeners if the
 * page goes first.
 */
export function startBandFilmAtZero(root: ParentNode = document): () => void {
  const video = root.querySelector<HTMLVideoElement>(`#${FILM_BAND} video`);
  if (!video) return () => {};
  const rewind = () => {
    // Rewind only from the still's 0:01: a seek the visitor made while paused
    // (the browser's own #t=1 seek may also land here) is theirs to keep.
    if (Math.abs(video.currentTime - 1) < 0.25) video.currentTime = 0;
  };
  const onFirstPlay = () => {
    rewind();
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return;
    video.addEventListener("loadedmetadata", rewind, { once: true });
    video.addEventListener("loadeddata", rewind, { once: true });
  };
  video.addEventListener("play", onFirstPlay, { once: true });
  return () => {
    video.removeEventListener("play", onFirstPlay);
    video.removeEventListener("loadedmetadata", rewind);
    video.removeEventListener("loadeddata", rewind);
  };
}
