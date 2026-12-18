import { FILM_BAND } from "./enhance";

/**
 * The band film opens on its frame at 0:01 (`filmStill`'s `#t=1`), so a
 * visitor who presses play would start a second in and lose the soundtrack's
 * first second. The first `play` resets it to 0; the listener then removes
 * itself, so later plays and the visitor's own seeks are untouched. Returns
 * the cleanup that removes the listener if the page goes before any play.
 */
export function startBandFilmAtZero(root: ParentNode = document): () => void {
  const video = root.querySelector<HTMLVideoElement>(`#${FILM_BAND} video`);
  if (!video) return () => {};
  const onFirstPlay = () => {
    video.currentTime = 0;
  };
  video.addEventListener("play", onFirstPlay, { once: true });
  return () => video.removeEventListener("play", onFirstPlay);
}
