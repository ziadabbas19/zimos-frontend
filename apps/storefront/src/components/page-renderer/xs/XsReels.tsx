"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { StoreLink } from "@/components/StoreRoute";
import { useOneVideo } from "@/lib/oneVideo";

/** Another site's player, loaded only when its card is pressed. */
export interface XsReelEmbed {
  src: string;
  sandbox: string;
  /** The video on its own site, for one that will not play here; null where there is nothing to link to. */
  page: string | null;
  site: string;
}

export interface XsReelCard {
  key: string;
  video: string | null;
  embed: XsReelEmbed | null;
  poster: string | null;
  label: string;
  href: string | null;
  /** The product under the video (drawn on the server), or nothing. */
  chip: ReactNode;
}

/**
 * `xs_reels`' row: upright cards that scroll sideways (arrows beside the
 * heading). Videos are muted and loop; only one plays at a time — the first
 * one fully on screen, and none while the row is out of view — so a phone is
 * not asked to decode four at once. Posters are asked for only as the row
 * comes near (they are the heaviest thing on it). The speaker button turns one
 * video's sound on (and every other one's off).
 *
 * A card whose video lives on Facebook or Instagram (`embed`) shows its picture
 * and a play button; that site's player loads on the press, over the picture,
 * and the muted ones wait while it is there. Its product sits under the video,
 * not over it: the player's own controls are there.
 */
export function XsReels({
  heading,
  text,
  cards,
  labels,
}: {
  heading: string;
  text: string;
  cards: XsReelCard[];
  labels: { prev: string; next: string; sound: string; open: string; play: string; watchOn: string };
}) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const [near, setNear] = useState(false);
  const [sounding, setSounding] = useState<number | null>(null);
  // The card whose player from another site is open.
  const [open, setOpen] = useState<number | null>(null);
  const opened = useRef(false);
  const pickRef = useRef<() => void>(() => {});
  useOneVideo(open !== null, () => setOpen(null));
  useEffect(() => {
    opened.current = open !== null;
    pickRef.current();
  }, [open]);

  // Posters (and video data) wait until the row is within a screen of the viewport.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // One video at a time: the first that is (almost) wholly visible plays; the rest pause.
  useEffect(() => {
    if (!near || typeof IntersectionObserver === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shown = new Set<number>();
    const pick = () => {
      const first = [...shown].sort((a, b) => a - b)[0];
      videos.current.forEach((video, i) => {
        if (!video) return;
        if (i === first && !reduced && !opened.current) void video.play().catch(() => {});
        else video.pause();
      });
    };
    pickRef.current = pick;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const i = Number((entry.target as HTMLElement).dataset.reel);
          if (entry.intersectionRatio >= 0.75) shown.add(i);
          else shown.delete(i);
        }
        pick();
      },
      { threshold: [0, 0.75, 1] }
    );
    videos.current.forEach((video) => video && observer.observe(video));
    return () => observer.disconnect();
  }, [near]);

  function step(direction: 1 | -1) {
    const el = track.current;
    const card = el?.querySelector<HTMLElement>(".xs-reels__card");
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap || "0") || 0;
    // The row is laid out left to right in both directions (as the theme's was); "next" goes right.
    el.scrollBy({ left: direction * (card.offsetWidth + gap), behavior: "smooth" });
  }

  function toggleSound(i: number) {
    const next = sounding === i ? null : i;
    if (next !== null) setOpen(null);
    videos.current.forEach((video, at) => {
      if (!video) return;
      video.muted = at !== next;
      if (at === next) void video.play().catch(() => {});
    });
    setSounding(next);
  }

  function openPlayer(i: number) {
    // Whatever had its sound on goes quiet.
    videos.current.forEach((video) => {
      if (video) video.muted = true;
    });
    setSounding(null);
    setOpen(i);
  }

  return (
    <div ref={root} className="xs-reels__shell">
      <div className="xs-reels__head">
        <div className="xs-reels__intro">
          {heading ? <h2 className="xs-heading">{heading}</h2> : null}
          {text ? <p>{text}</p> : null}
        </div>
        {cards.length > 1 ? (
          <div className="xs-reels__nav">
            <button type="button" className="xs-reels__nav-btn" onClick={() => step(-1)} aria-label={labels.prev}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14.5 5.5 8 12l6.5 6.5" />
              </svg>
            </button>
            <button type="button" className="xs-reels__nav-btn" onClick={() => step(1)} aria-label={labels.next}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
              </svg>
            </button>
          </div>
        ) : null}
      </div>
      <div ref={track} className="xs-reels__track">
        {cards.map((card, i) => (
          <article key={card.key} className="xs-reels__card" data-embed={card.embed ? "" : undefined}>
            {/* The picture is named in the markup from the start (as the slider's later slides do), fetched only when near. */}
            <div className="xs-reels__media" data-poster={card.poster ?? undefined}>
              {card.video ? (
                <video
                  ref={(el) => {
                    videos.current[i] = el;
                  }}
                  data-reel={i}
                  className="xs-reels__video"
                  src={near ? card.video : undefined}
                  poster={near && card.poster ? card.poster : undefined}
                  muted
                  loop
                  playsInline
                  preload="none"
                  aria-label={card.label}
                />
              ) : card.embed && open === i ? (
                <iframe
                  className="xs-reels__video xs-reels__player"
                  src={card.embed.src}
                  title={card.label || labels.play}
                  sandbox={card.embed.sandbox}
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                  allowFullScreen
                />
              ) : card.poster && near ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="xs-reels__video" src={card.poster} alt="" loading="lazy" decoding="async" />
              ) : null}
              {card.embed && open !== i ? (
                <button type="button" className="xs-reels__play" onClick={() => openPlayer(i)} aria-label={card.label ? `${labels.play}: ${card.label}` : labels.play}>
                  <span aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z" />
                    </svg>
                  </span>
                </button>
              ) : null}
              <div className="xs-reels__actions" hidden={open === i}>
                {card.video ? (
                  <button
                    type="button"
                    className="xs-reels__action"
                    aria-label={labels.sound}
                    aria-pressed={sounding === i}
                    onClick={() => toggleSound(i)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
                      {sounding === i ? <path d="M16 9.5c1.2 1.4 1.2 3.6 0 5m2.5-7.5c2.7 2.8 2.7 7.2 0 10" /> : <path d="m16 9 5 5m0-5-5 5" />}
                    </svg>
                  </button>
                ) : null}
                {card.href ? (
                  <StoreLink href={card.href} className="xs-reels__action" aria-label={labels.open}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />
                      <path d="M10 6.5v-1h8.5V14h-1" />
                    </svg>
                  </StoreLink>
                ) : null}
              </div>
              {card.embed ? null : card.chip}
            </div>
            {card.embed ? card.chip : null}
            {card.embed?.page && open === i ? (
              <a className="xs-reels__elsewhere" href={card.embed.page} target="_blank" rel="noopener noreferrer">
                {labels.watchOn.replace("{site}", card.embed.site)}
              </a>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
