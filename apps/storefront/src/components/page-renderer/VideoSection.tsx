"use client";

import { useState } from "react";
import {
  naturalAspect,
  parseVideoSource,
  videoAutoplaySrc,
  videoPage,
  videoPoster,
  videoSandbox,
  VIDEO_ASPECTS,
  type VideoAspect,
} from "@store-builder/api-client/video-embed";
import { useOneVideo } from "@/lib/oneVideo";

/** The hosts whose player waits for a press: it is heavy, and the cover says more than its empty frame. */
const WAITS = ["youtube", "vimeo", "facebook", "instagram"];

export interface VideoSectionProps {
  url: string;
  title?: string;
  caption?: string;
  aspect?: string;
  autoplay?: boolean;
  maxWidth?: string;
  rounded?: boolean;
  /** The picture before it plays; without one, the host's own where it has one. */
  cover?: string | null;
  /** "Watch it on Instagram": under a player whose host may refuse to play it here. */
  watchOnSites?: { facebook: string; instagram: string };
  /** The words for the play button and for a video with no title, in the store's language. */
  playLabel: string;
  videoLabel: string;
  noVideoLabel: string;
}

/**
 * A merchant's video. The address is read again here, whatever was saved: only a
 * known host's player or a direct video file is ever drawn. YouTube, Vimeo, Facebook
 * and Instagram wait for a press before their player loads, so a page with a video
 * stays light, and one that starts stops the others (lib/oneVideo). A video its owner
 * made private or deleted plays nowhere but on its host, if at all: the link under a
 * Facebook or Instagram player leads there.
 */
export function VideoSection({ url, title, caption, aspect, autoplay, maxWidth, rounded = true, cover, watchOnSites, playLabel, videoLabel, noVideoLabel }: VideoSectionProps) {
  const [playing, setPlaying] = useState(false);
  useOneVideo(playing, () => setPlaying(false));
  const video = parseVideoSource(url);
  if (!video.ok) return null;

  const heading = title?.trim() ?? "";
  const note = caption?.trim() ?? "";
  const name = heading || videoLabel;
  const chosen = VIDEO_ASPECTS.includes(aspect as VideoAspect) ? (aspect as VideoAspect) : naturalAspect(video);
  const tall = chosen === "9:16";
  const facade = video.kind === "iframe" && WAITS.includes(video.provider) && !playing;
  const poster = cover?.trim() || videoPoster(video);
  const page = videoPage(video);
  const pageLabel = video.provider === "facebook" ? watchOnSites?.facebook : watchOnSites?.instagram;

  return (
    <figure data-slot="video-section" data-width={maxWidth === "full" ? "full" : "container"} className={`m-0 w-full ${maxWidth === "full" ? "" : "mx-auto max-w-4xl"}`}>
      {heading && <h3 className="mb-3 text-lg font-semibold text-[var(--store-text,inherit)]">{heading}</h3>}
      <div
        data-slot="video-frame"
        style={{ aspectRatio: chosen.replace(":", " / "), maxHeight: tall ? "80vh" : undefined }}
        className={`relative mx-auto w-full overflow-hidden border border-[var(--store-border,transparent)] bg-[var(--store-surface,#000)] ${rounded ? "rounded-2xl" : ""} ${tall ? "max-w-sm" : "max-w-full"}`}
      >
        {video.kind === "file" ? (
          <video
            src={video.src}
            poster={cover?.trim() || undefined}
            title={name}
            controls={!autoplay}
            autoPlay={autoplay}
            muted={autoplay}
            loop={autoplay}
            playsInline
            preload="metadata"
            className="h-full w-full object-cover"
          >
            {noVideoLabel}
          </video>
        ) : facade ? (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`${playLabel}: ${name}`}
            className="group absolute inset-0 flex size-full cursor-pointer items-center justify-center border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[var(--store-primary,currentColor)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- the video host's own small poster */}
            {poster && <img src={poster} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" />}
            <span
              aria-hidden
              className="relative flex size-16 items-center justify-center rounded-full bg-[var(--store-primary,#111)] text-[var(--store-on-primary,#fff)] shadow-lg transition-transform group-hover:scale-105 motion-reduce:transition-none"
            >
              <svg viewBox="0 0 24 24" className="size-7 fill-current" aria-hidden>
                <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z" />
              </svg>
            </span>
          </button>
        ) : (
          <iframe
            src={video.provider === "facebook" ? videoAutoplaySrc(video) : video.src}
            title={name}
            loading="lazy"
            sandbox={videoSandbox(video.provider)}
            referrerPolicy="strict-origin-when-cross-origin"
            allow={video.provider === "facebook" ? "autoplay; fullscreen; picture-in-picture" : "fullscreen; picture-in-picture"}
            allowFullScreen
            className="absolute inset-0 size-full border-0"
          />
        )}
      </div>
      {page && pageLabel && (
        <p className="m-0 mt-1 text-center text-xs">
          <a href={page} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center px-2 text-[var(--store-muted,inherit)] underline">
            {pageLabel}
          </a>
        </p>
      )}
      {note && <figcaption className="mt-2 text-center text-sm text-[var(--store-muted,inherit)]">{note}</figcaption>}
    </figure>
  );
}
