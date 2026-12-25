import { useCallback, useEffect, useRef } from "react";
import type { Globe as Drawing } from "cobe";
import { useAppearance } from "@store-builder/ui/appearance";
import type { LonLat } from "@/components/board/globeData";
import { BALL, clearOf, LOOKS, project, type Box } from "@/components/board/globeView";
import { formatCount } from "@/lib/analytics";

export interface LivePoint {
  key: string;
  at: LonLat;
  name: string;
  visitors: number;
}

/** Places that carry their name; the rest are lights alone. */
const NAMED = 3;
/** The ball leans this far back, so the place it faces comes up over the edge of the numbers. */
const LEAN = 59;
/** How far the ground runs on under the numbers, less the gap above them (liveHead.css). */
const UNDER = 64;
/** Where it faces with nobody on the store. */
const REST: LonLat = [31, 27];
/** It arrives from this far west: near enough that land, not ocean, is in sight from the first frame. */
const ARRIVE = 25;
const LIVE = [0.09, 0.64, 0.29] as [number, number, number];

const facing = ([lon, lat]: LonLat) => ({ lon, lat: Math.max(-75, lat - LEAN) });

/**
 * The live globe (components/board/Globe) as the ground of a page's head: no
 * buttons and nothing to press, only its top in sight. It turns to the place
 * most visitors are in and rests there; it moves again only when that place
 * changes, so nothing keeps turning behind the numbers. The count beside it says
 * how many, and the realtime page lists the places: to a screen reader this is
 * only a picture.
 */
export function LiveGlobe({ points }: { points: LivePoint[] }) {
  const look = useAppearance();
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef(new Map<string, HTMLSpanElement>());
  const drawing = useRef<Drawing | null>(null);
  const shown = useRef(points);
  const view = useRef({ ...facing(REST), lon: REST[0] - ARRIVE });
  const frame = useRef(0);

  const draw = useCallback(function paint() {
    frame.current = 0;
    const globe = drawing.current;
    const size = host.current?.clientWidth ?? 0;
    if (!globe || !size) return;
    const to = facing(shown.current[0]?.at ?? REST);
    const now = view.current;
    const turn = ((((to.lon - now.lon) % 360) + 540) % 360) - 180;
    const moving = Math.abs(turn) > 0.05 || Math.abs(to.lat - now.lat) > 0.05;
    const pace = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 1 : 0.05;
    view.current = moving ? { lon: now.lon + turn * pace, lat: now.lat + (to.lat - now.lat) * pace } : to;
    const at = view.current;

    const { visit: _visit, order: _order, ...colours } = LOOKS[document.documentElement.classList.contains("dark") ? "dark" : "light"];
    globe.update({
      ...colours,
      width: size,
      height: size,
      phi: 1.5 * Math.PI - (at.lon * Math.PI) / 180,
      theta: (at.lat * Math.PI) / 180,
      markers: shown.current.map((point) => ({ location: [point.at[1], point.at[0]], size: 0.04, color: LIVE })),
    });

    // Room for a name: from the ball's own edge down to where the numbers begin.
    const ball = host.current?.parentElement;
    const roof = (size / 2) * (1 - BALL);
    const floor = (ball?.parentElement?.clientHeight ?? 0) - UNDER - (ball?.offsetTop ?? 0);
    const taken: Box[] = [];
    for (const point of shown.current.slice(0, NAMED)) {
      const el = labels.current.get(point.key);
      if (!el) continue;
      const p = project(point.at, at);
      const x = (size / 2) * (1 + p.x * BALL);
      const y = (size / 2) * (1 - p.y * BALL);
      const [half, tall] = [el.offsetWidth / 2, el.offsetHeight];
      // Over its light or, where a fuller place already has that room, under it.
      const spots: Box[] = [y - 10 - tall, y + 10].map((top) => ({ left: x - half, right: x + half, top, bottom: top + tall }));
      const free = spots.find((spot) => spot.top >= roof && spot.bottom <= floor && clearOf(spot, taken));
      const fits = Boolean(free) && p.depth > 0.15;
      const box = free ?? spots[0];
      if (fits) taken.push(box);
      el.style.transform = `translate(${Math.round(box.left)}px, ${Math.round(box.top)}px)`;
      el.style.opacity = fits ? "1" : "0";
    }
    if (moving) frame.current = requestAnimationFrame(paint);
  }, []);

  const redraw = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(draw);
  }, [draw]);

  useEffect(() => {
    shown.current = points;
    redraw();
  }, [points, look, redraw]);

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    let left = false;
    void import("cobe")
      .then(({ default: createGlobe }) => {
        if (left) return;
        const canvas = document.createElement("canvas");
        canvas.className = "block size-full";
        box.replaceChildren(canvas);
        const { visit, order: _order, ...colours } = LOOKS.light;
        drawing.current = createGlobe(canvas, {
          devicePixelRatio: Math.min(2, window.devicePixelRatio || 1),
          width: box.clientWidth,
          height: box.clientWidth,
          phi: 0,
          theta: 0,
          diffuse: 1.4,
          mapSamples: 24_000,
          mapBrightness: 7,
          shading: 0.15,
          markerColor: visit,
          markerElevation: 0,
          ...colours,
        });
        box.dataset.drawn = "";
        redraw();
      })
      // Offline, or a machine that cannot draw it: the count stands without it.
      .catch(() => undefined);
    const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(redraw);
    sized?.observe(box);
    return () => {
      left = true;
      sized?.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      drawing.current?.destroy();
      drawing.current = null;
      box.replaceChildren();
    };
  }, [redraw]);

  return (
    <div aria-hidden className="live-sky" data-slot="live-globe">
      <div className="live-ball">
        <div ref={host} className="live-ink size-full" />
        {/* Placed from the ball's own geometry, so the corner is a physical one in either direction. */}
        <div dir="ltr" className="absolute inset-0">
          {points.slice(0, NAMED).map((point) => (
            <span
              key={point.key}
              ref={(el) => {
                if (el) labels.current.set(point.key, el);
                else labels.current.delete(point.key);
              }}
              className="absolute top-0 left-0 flex items-center gap-1.5 rounded-full border border-line bg-paper-raised px-2.5 py-1 text-xs whitespace-nowrap text-ink-soft opacity-0 shadow-[var(--shadow-raised)] transition-opacity duration-300 motion-reduce:transition-none"
            >
              <bdi>{point.name}</bdi>
              <span className="font-semibold text-ink tabular-nums">{formatCount(point.visitors)}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
