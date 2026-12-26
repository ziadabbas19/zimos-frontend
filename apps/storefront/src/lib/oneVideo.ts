"use client";

import { useEffect, useId } from "react";

/*
 * One video with sound at a time, whatever drew it: a player of another site
 * (which can't be paused from here, only taken away) tells the others when it
 * starts, and gives way when another one does, a plain <video> included. Muted
 * ones (a background, the reels' own previews) disturb nobody.
 */

const EVENT = "zimos:video-play";

/** While `playing`, `stop` is called once another video of the page starts. */
export function useOneVideo(playing: boolean, stop: () => void) {
  const id = useId();
  useEffect(() => {
    if (!playing) return;
    window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));
    document.querySelectorAll("video").forEach((video) => {
      if (!video.muted) video.pause();
    });
    const onPlayer = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== id) stop();
    };
    const onVideo = (e: Event) => {
      if (e.target instanceof HTMLVideoElement && !e.target.muted) stop();
    };
    window.addEventListener(EVENT, onPlayer);
    // "play" does not bubble: it is caught on its way down.
    document.addEventListener("play", onVideo, true);
    return () => {
      window.removeEventListener(EVENT, onPlayer);
      document.removeEventListener("play", onVideo, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a fresh `stop` each render must not say "started" again
  }, [playing, id]);
}
