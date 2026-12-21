import { useCallback, useEffect, useRef, useState } from "react";
import type { Globe as Drawing, Marker } from "cobe";
import { useAppearance } from "@store-builder/ui/appearance";
import { IconMinus, IconPause, IconPlay, IconPlus } from "@/components/icons";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { Change } from "./Change";
import type { LonLat } from "./globeData";
import { clearOf, project, type Box } from "./globeView";

const STRINGS = {
  en: { closer: "Closer", farther: "Farther", pause: "Stop turning", play: "Turn the globe" },
  ar: { closer: "تقريب", farther: "إبعاد", pause: "إيقاف الدوران", play: "تدوير الكرة" },
} satisfies Messages;

export interface GlobePoint {
  key: string;
  at: LonLat;
  name: string;
  /** Read beside the name, and sets the size of the dot against the largest on the globe. */
  value: number;
  /** Against the same hour yesterday, in percent; null with nothing to compare. */
  change?: number | null;
  /** Someone is there now: the dot pulses. */
  live: boolean;
  /** Ordered from there today. */
  ordered: boolean;
}

export interface GlobeProps {
  /** The largest first: they keep their labels where there is no room for all. */
  points: GlobePoint[];
  /** What the drawing says, read out in its place. */
  label: string;
  /** Turn to this place and move in; a new object turns again. */
  focus: { at: LonLat; zoom: number } | null;
}

const MIN = 1;
const MAX = 8;
const LABELS = 12;
/** Degrees a second. */
const SPIN = 6;
/** The drawing's own ball: this share of half its height. */
const BALL = 0.8;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const still = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** The places that carry a label: the one asked for, then the largest. */
const named = (points: GlobePoint[], asked: LonLat | undefined) => {
  const picked = points.find((point) => point.at === asked);
  return [...(picked ? [picked] : []), ...points.filter((point) => point !== picked).slice(0, LABELS)];
};

type Rgb = [number, number, number];
/** The ball in each look: white with the brand's land by day, midnight blue by night. */
const LOOKS: Record<"light" | "dark", { dark: number; baseColor: Rgb; mapColor: Rgb; glowColor: Rgb; visit: Rgb; order: Rgb }> = {
  light: { dark: 0, baseColor: [1, 1, 1], mapColor: [0.18, 0.36, 0.95], glowColor: [0.93, 0.95, 1], visit: [0.05, 0.62, 0.9], order: [0.96, 0.6, 0.08] },
  dark: { dark: 1, baseColor: [0.16, 0.22, 0.42], mapColor: [0.55, 0.68, 1], glowColor: [0.1, 0.14, 0.3], visit: [0.36, 0.88, 1], order: [1, 0.76, 0.29] },
};

/**
 * The world turning slowly, with a light on every place that visited or
 * ordered today and the figures of the largest beside them. Dragged, turned by
 * the arrow keys, brought closer and stopped by its buttons; it waits while it
 * is pointed at, and never turns by itself for whoever asked for less motion.
 * The same places are a list beside it wherever it is used: the drawing alone
 * says nothing to a screen reader. The library that draws the ball is fetched
 * here, by the one page that shows it.
 */
export function Globe({ points, label, focus }: GlobeProps) {
  const t = useT(STRINGS);
  const look = useAppearance();
  const stage = useRef<HTMLDivElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const labels = useRef(new Map<string, HTMLDivElement>());
  const drawing = useRef<Drawing | null>(null);
  const [start] = useState(() => ({ lon: points[0]?.at[0] ?? 31, lat: 20, zoom: MIN }));
  const view = useRef(start);
  const goal = useRef(start);
  const frame = useRef(0);
  const last = useRef(0);
  const shown = useRef(points);
  const asked = useRef(focus?.at);
  const held = useRef(false);
  const seen = useRef(true);
  // Turning or stopped is chosen for what was in sight: a place asked for since stays there until it is let go.
  const [choice, setChoice] = useState(() => ({ on: !still(), focus }));
  const spinning = choice.focus === focus && choice.on;
  const turning = useRef(false);
  const [zoom, setZoom] = useState(MIN);

  const draw = useCallback(function paint(time: number) {
    frame.current = 0;
    const box = stage.current;
    if (!box) return;
    const { clientWidth: width, clientHeight: height } = box;
    const passed = Math.min(0.1, (time - last.current) / 1000);
    last.current = time;
    const spin = turning.current && !held.current;
    if (spin) goal.current = { ...goal.current, lon: goal.current.lon + SPIN * passed };

    // Eased toward where it was asked to look, the short way round.
    const now = view.current;
    const to = goal.current;
    const pace = still() ? 1 : 0.14;
    const turn = ((((to.lon - now.lon) % 360) + 540) % 360) - 180;
    const moving = Math.abs(turn) > 0.05 || Math.abs(to.lat - now.lat) > 0.05 || Math.abs(to.zoom - now.zoom) > 0.005;
    view.current = moving ? { lon: now.lon + turn * pace, lat: now.lat + (to.lat - now.lat) * pace, zoom: now.zoom + (to.zoom - now.zoom) * pace } : { ...to };
    const at = view.current;

    // The drawing sizes the ball by its height: a stage narrower than tall takes a smaller one.
    const scale = at.zoom * Math.min(1, (width / height) * 1.15);

    const colours = LOOKS[document.documentElement.classList.contains("dark") ? "dark" : "light"];
    const most = Math.max(1, ...shown.current.map((point) => point.value));
    const markers: Marker[] = shown.current.map((point) => ({
      location: [point.at[1], point.at[0]],
      // Closer in, the ball grows and its dots with it: they are held back so that neighbours stay apart.
      size: (0.02 + 0.05 * Math.sqrt(point.value / most)) / at.zoom ** 0.75,
      color: point.ordered ? colours.order : colours.visit,
    }));
    drawing.current?.update({
      width,
      height,
      phi: 1.5 * Math.PI - (at.lon * Math.PI) / 180,
      theta: (at.lat * Math.PI) / 180,
      scale,
      // Closer in, more dots, and paler: the same land would otherwise come apart, or hide its places.
      mapSamples: at.zoom > 1.5 ? 32_000 : 16_000,
      mapBrightness: Math.max(0.3, 9 / at.zoom ** 2),
      dark: colours.dark,
      baseColor: colours.baseColor,
      mapColor: colours.mapColor,
      glowColor: colours.glowColor,
      markers,
    });

    // The labels follow their places; of two that would cover each other the one asked for keeps its own, then the larger.
    const radius = (height / 2) * BALL * scale;
    const taken: Box[] = [];
    for (const point of named(shown.current, asked.current)) {
      const el = labels.current.get(point.key);
      if (!el) continue;
      const p = project(point.at, at);
      const x = width / 2 + p.x * radius;
      const y = height / 2 - p.y * radius;
      const half = el.offsetWidth / 2;
      const place: Box = { left: x - half, right: x + half, top: y - el.offsetHeight - 8, bottom: y - 8 };
      const fits = p.depth > 0.15 && place.left >= 0 && place.right <= width && place.top >= 0 && place.bottom <= height && clearOf(place, taken);
      if (fits) taken.push(place);
      el.style.transform = `translate(${Math.round(place.left)}px, ${Math.round(place.top)}px)`;
      el.style.opacity = fits ? "1" : "0";
    }
    if (seen.current && (moving || spin)) frame.current = requestAnimationFrame(paint);
  }, []);

  const redraw = useCallback(() => {
    if (!frame.current && seen.current) frame.current = requestAnimationFrame(draw);
  }, [draw]);

  useEffect(() => {
    shown.current = points;
    asked.current = focus?.at;
    redraw();
  }, [points, focus, look, redraw]);

  useEffect(() => {
    turning.current = spinning;
    redraw();
  }, [spinning, redraw]);

  const turnTo = useCallback(
    (to: Partial<typeof view.current>) => {
      goal.current = { ...goal.current, ...to };
      goal.current.lat = clamp(goal.current.lat, -75, 75);
      goal.current.zoom = clamp(goal.current.zoom, MIN, MAX);
      setZoom(goal.current.zoom);
      redraw();
    },
    [redraw]
  );
  useEffect(() => {
    if (focus) turnTo({ lon: focus.at[0], lat: focus.at[1], zoom: focus.zoom });
  }, [focus, turnTo]);

  useEffect(() => {
    const host = canvasHost.current;
    const box = stage.current;
    if (!host || !box) return;
    let left = false;
    void import("cobe")
      .then(({ default: createGlobe }) => {
        if (left) return;
        // The library wraps and keeps the canvas it is given: one of its own, not React's.
        const canvas = document.createElement("canvas");
        canvas.className = "block size-full";
        host.replaceChildren(canvas);
        const { visit, order: _order, ...colours } = LOOKS.light;
        drawing.current = createGlobe(canvas, {
          devicePixelRatio: Math.min(2, window.devicePixelRatio || 1),
          width: box.clientWidth,
          height: box.clientHeight,
          phi: 0,
          theta: 0,
          diffuse: 1.4,
          mapSamples: 16_000,
          mapBrightness: 9,
          // Between lit and flat: the ball keeps its roundness and the land its colour.
          shading: 0.15,
          markerColor: visit,
          markerElevation: 0,
          ...colours,
        });
        host.style.opacity = "1";
        redraw();
      })
      // Offline, or an old tab after a deploy: the places are still in the list.
      .catch(() => undefined);

    const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(redraw);
    sized?.observe(box);
    // Off the screen it costs nothing.
    const inView =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            seen.current = entry.isIntersecting;
            redraw();
          });
    inView?.observe(box);
    return () => {
      left = true;
      sized?.disconnect();
      inView?.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      drawing.current?.destroy();
      drawing.current = null;
      host.replaceChildren();
    };
  }, [redraw]);

  const from = useRef<{ x: number; y: number; lon: number; lat: number } | null>(null);
  const hold = (on: boolean) => {
    held.current = on;
    redraw();
  };
  const button =
    "flex size-9 cursor-pointer items-center justify-center rounded-full border border-line bg-paper-raised text-ink-soft transition-colors hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-40 motion-reduce:transition-none pointer-coarse:size-11 [&>svg]:size-4";
  return (
    <div className="relative h-full min-h-72 w-full select-none">
      <div
        ref={stage}
        role="img"
        aria-label={label}
        tabIndex={0}
        // Up and down still scrolls the page under a finger.
        className="absolute inset-0 cursor-grab touch-pan-y overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-primary active:cursor-grabbing"
        onPointerEnter={(e) => e.pointerType === "mouse" && hold(true)}
        onPointerLeave={() => !from.current && hold(false)}
        onPointerDown={(e) => {
          hold(true);
          from.current = { x: e.clientX, y: e.clientY, lon: goal.current.lon, lat: goal.current.lat };
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          const start = from.current;
          if (!start) return;
          const degrees = 0.35 / goal.current.zoom;
          turnTo({ lon: start.lon - (e.clientX - start.x) * degrees, lat: start.lat + (e.clientY - start.y) * degrees });
        }}
        onPointerUp={(e) => {
          from.current = null;
          if (e.pointerType !== "mouse") hold(false);
        }}
        onPointerCancel={() => {
          from.current = null;
          hold(false);
        }}
        onKeyDown={(e) => {
          const by = 15 / goal.current.zoom;
          const { lon, lat } = goal.current;
          const to = { ArrowLeft: { lon: lon - by }, ArrowRight: { lon: lon + by }, ArrowUp: { lat: lat + by }, ArrowDown: { lat: lat - by } }[e.key];
          if (!to) return;
          e.preventDefault();
          turnTo(to);
        }}
      >
        <div ref={canvasHost} className="size-full opacity-0 transition-opacity duration-1000 motion-reduce:transition-none" />
        {/* Placed from the ball's own geometry, so the corner is a physical one in either direction. */}
        <div aria-hidden className="pointer-events-none absolute inset-0" dir="ltr">
          {named(points, focus?.at).map((point) => (
            <div
              key={point.key}
              data-slot="globe-label"
              ref={(el) => {
                if (el) labels.current.set(point.key, el);
                else labels.current.delete(point.key);
              }}
              className="absolute top-0 left-0 flex items-center gap-1.5 rounded-md bg-[#0b1024]/90 px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 shadow-[var(--shadow-raised)] transition-opacity duration-300 motion-reduce:transition-none"
            >
              {point.live && (
                <span className="relative flex size-1.5">
                  <span className="absolute inset-0 animate-ping rounded-full bg-[#34d399] motion-reduce:animate-none" />
                  <span className="relative size-1.5 rounded-full bg-[#34d399]" />
                </span>
              )}
              <bdi className="text-white/80">{point.name}</bdi>
              <span className="font-semibold tabular-nums">{formatCount(point.value)}</span>
              {point.change !== null && point.change !== undefined && <Change percent={point.change} lit className="bg-transparent px-0 py-0 text-[11px]" />}
            </div>
          ))}
        </div>
      </div>
      <div className="absolute end-0 bottom-0 flex gap-2">
        <button type="button" className={button} aria-label={spinning ? t.pause : t.play} title={spinning ? t.pause : t.play} onClick={() => setChoice({ on: !spinning, focus })}>
          {spinning ? <IconPause aria-hidden /> : <IconPlay aria-hidden />}
        </button>
        <button type="button" className={button} aria-label={t.farther} disabled={zoom <= MIN} onClick={() => turnTo({ zoom: goal.current.zoom / 1.8 })}>
          <IconMinus aria-hidden />
        </button>
        <button type="button" className={button} aria-label={t.closer} disabled={zoom >= MAX} onClick={() => turnTo({ zoom: goal.current.zoom * 1.8 })}>
          <IconPlus aria-hidden />
        </button>
      </div>
    </div>
  );
}
