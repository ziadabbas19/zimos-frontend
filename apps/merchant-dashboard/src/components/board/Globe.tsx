import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { landDots, type LonLat } from "./globeData";

const STRINGS = {
  en: { closer: "Closer", farther: "Farther" },
  ar: { closer: "تقريب", farther: "إبعاد" },
} satisfies Messages;

export interface GlobePoint {
  key: string;
  at: LonLat;
  /** Sets the size of the dot, against the largest on the globe. */
  value: number;
  /** Someone is there now: the dot pulses. */
  live: boolean;
  /** Ordered from there today. */
  ordered: boolean;
}

export interface GlobeProps {
  points: GlobePoint[];
  /** What the drawing says, read out in its place. */
  label: string;
  /** Turn to this place and move in; a new object turns again. */
  focus: { at: LonLat; zoom: number } | null;
}

const START = { lon: 31, lat: 24, zoom: 1 };
const RAD = Math.PI / 180;
const MIN = 1;
const MAX = 8;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const still = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * The world as a ball of dots, with a light on every place that visited or
 * ordered today. Dragged sideways, turned by the arrow keys, brought closer by
 * its buttons. The same places are a list beside it wherever it is used: the
 * drawing alone says nothing to a screen reader.
 */
export function Globe({ points, label, focus }: GlobeProps) {
  const t = useT(STRINGS);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef(START);
  const goal = useRef(START);
  const frame = useRef(0);
  const shown = useRef(points);
  const [zoom, setZoom] = useState(1);

  const draw = useCallback(function paint(time: number) {
    frame.current = 0;
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const { clientWidth: width, clientHeight: height } = el;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (el.width !== Math.round(width * dpr) || el.height !== Math.round(height * dpr)) {
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
    }

    // Eased toward where it was asked to look, the short way round.
    const now = view.current;
    const to = goal.current;
    const pace = still() ? 1 : 0.14;
    const turn = ((((to.lon - now.lon) % 360) + 540) % 360) - 180;
    const next = { lon: now.lon + turn * pace, lat: now.lat + (to.lat - now.lat) * pace, zoom: now.zoom + (to.zoom - now.zoom) * pace };
    const moving = Math.abs(turn) > 0.05 || Math.abs(to.lat - now.lat) > 0.05 || Math.abs(to.zoom - now.zoom) > 0.005;
    view.current = moving ? next : { ...to };
    const { lon, lat, zoom: scale } = view.current;

    const radius = (Math.min(width, height) / 2 - 10) * scale;
    const x0 = width / 2;
    const y0 = height / 2;
    const sin = Math.sin(lat * RAD);
    const cos = Math.cos(lat * RAD);
    const project = ([px, py]: LonLat) => {
      const l = (px - lon) * RAD;
      const c = Math.cos(py * RAD);
      const s = Math.sin(py * RAD);
      const depth = sin * s + cos * c * Math.cos(l);
      return { x: x0 + radius * c * Math.sin(l), y: y0 - radius * (cos * s - sin * c * Math.cos(l)), depth };
    };

    const style = getComputedStyle(el);
    const visit = style.getPropertyValue("--globe-visit").trim() || "#22d3ee";
    const order = style.getPropertyValue("--globe-order").trim() || "#fbbf24";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const sea = ctx.createRadialGradient(x0 - radius * 0.35, y0 - radius * 0.4, radius * 0.1, x0, y0, radius);
    sea.addColorStop(0, "rgb(255 255 255 / 0.16)");
    sea.addColorStop(1, "rgb(255 255 255 / 0.03)");
    ctx.fillStyle = sea;
    ctx.strokeStyle = "rgb(255 255 255 / 0.28)";
    ctx.beginPath();
    ctx.arc(x0, y0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Closer in, more dots: the same land would otherwise come apart.
    const size = clamp(radius / 110, 1.4, 2.6);
    for (const dot of landDots(scale > 5 ? 0.6 : scale > 2 ? 1 : 2)) {
      const p = project(dot);
      if (p.depth <= 0 || p.x < 0 || p.x > width || p.y < 0 || p.y > height) continue;
      ctx.fillStyle = `rgb(255 255 255 / ${(0.22 + p.depth * 0.6).toFixed(2)})`;
      ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
    }

    const most = Math.max(1, ...shown.current.map((point) => point.value));
    let pulsing = false;
    for (const point of shown.current) {
      const p = project(point.at);
      if (p.depth <= 0.02) continue;
      const r = 2.5 + 5 * Math.sqrt(point.value / most);
      ctx.fillStyle = point.ordered ? order : visit;
      if (point.live) {
        pulsing = true;
        const beat = still() ? 0.4 : (time % 1800) / 1800;
        ctx.globalAlpha = 0.45 * (1 - beat);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * (1 + beat * 1.8), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (moving || (pulsing && !still())) frame.current = requestAnimationFrame(paint);
  }, []);

  const redraw = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(draw);
  }, [draw]);

  useEffect(() => {
    shown.current = points;
    redraw();
  }, [points, redraw]);

  const look = useCallback(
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
    if (focus) look({ lon: focus.at[0], lat: focus.at[1], zoom: focus.zoom });
  }, [focus, look]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(redraw);
    sized?.observe(el);
    return () => {
      sized?.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [redraw]);

  const from = useRef<{ x: number; y: number; lon: number; lat: number } | null>(null);
  const button =
    "flex size-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40 motion-reduce:transition-none [&>svg]:size-4";
  return (
    <div className="relative h-full min-h-72 w-full">
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        tabIndex={0}
        // Up and down still scrolls the page under a finger.
        className="absolute inset-0 size-full cursor-grab touch-pan-y rounded-xl focus-visible:outline-2 focus-visible:outline-white active:cursor-grabbing"
        onPointerDown={(e) => {
          from.current = { x: e.clientX, y: e.clientY, lon: goal.current.lon, lat: goal.current.lat };
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          const start = from.current;
          if (!start) return;
          const degrees = 0.35 / goal.current.zoom;
          look({ lon: start.lon - (e.clientX - start.x) * degrees, lat: start.lat + (e.clientY - start.y) * degrees });
        }}
        onPointerUp={() => (from.current = null)}
        onPointerCancel={() => (from.current = null)}
        onKeyDown={(e) => {
          const by = 15 / goal.current.zoom;
          const { lon, lat } = goal.current;
          const to = { ArrowLeft: { lon: lon - by }, ArrowRight: { lon: lon + by }, ArrowUp: { lat: lat + by }, ArrowDown: { lat: lat - by } }[e.key];
          if (!to) return;
          e.preventDefault();
          look(to);
        }}
      />
      <div className="absolute end-0 bottom-0 flex gap-2">
        <button type="button" className={button} aria-label={t.farther} disabled={zoom <= MIN} onClick={() => look({ zoom: goal.current.zoom / 1.8 })}>
          <Minus aria-hidden />
        </button>
        <button type="button" className={button} aria-label={t.closer} disabled={zoom >= MAX} onClick={() => look({ zoom: goal.current.zoom * 1.8 })}>
          <Plus aria-hidden />
        </button>
      </div>
    </div>
  );
}
