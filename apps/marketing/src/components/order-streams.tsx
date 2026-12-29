"use client";

import { useEffect, useRef, type RefObject } from "react";

/** How many threads come in, and how many lights run along them. */
const THREADS = 72;
const LIGHTS = 40;
/** How many lines leave the mark, and how far apart they run. */
const TRACKS = 9;
const APART = 9;
/** The seconds the lights take to come up to their light and their pace. */
const RISE = 1.2;

type Point = [x: number, y: number];
type Curve = [Point, Point, Point, Point];
interface Thread {
  curve: Curve;
  /** The way it goes on once it has passed the mark. */
  out: Curve;
  ink: string;
  strong: number;
}

/** The same scatter on every visit: a drawing, not a surprise. */
function scatter(seed: number) {
  let n = seed;
  return () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
}

function along([a, b, c, d]: Curve, t: number): Point {
  const u = 1 - t;
  const at = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  return [at(0), at(1)];
}

/**
 * The opening's picture of what the platform is for: threads from every place
 * a customer comes from, gathered at the ZIMOS mark (`mark`) and leaving it in
 * order, side by side at one distance. On a wide screen they run with the
 * language, from its first side to its last; on a phone from top to bottom,
 * into the store.
 *
 * The threads are drawn once and kept; only the lights on them are drawn
 * again. They run for as long as the opening is on the screen (the owner,
 * 2026-12-29) and stop once it is scrolled past; and for whoever asked for
 * less motion the threads are simply there.
 */
export function OrderStreams({ mark }: { mark: RefObject<HTMLElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || typeof ResizeObserver === "undefined") return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const kept = document.createElement("canvas");
    let threads: Thread[] = [];
    let size: Point = [0, 0];
    let scale = 1;
    let frame = 0;
    let last = 0;
    let risen = 0;
    let seen = false;

    const random = scatter(11);
    const lights = Array.from({ length: LIGHTS }, () => ({ on: Math.floor(random() * THREADS), at: random() * 1.4, pace: 0.16 + random() * 0.2 }));

    const lay = () => {
      const box = el.getBoundingClientRect();
      const to = mark.current?.getBoundingClientRect();
      if (!to || box.width === 0) return;
      size = [box.width, box.height];
      scale = Math.min(window.devicePixelRatio || 1, 2);
      for (const one of [el, kept]) {
        one.width = Math.round(size[0] * scale);
        one.height = Math.round(size[1] * scale);
      }
      const [w, h] = size;
      const x = to.left - box.left + to.width / 2;
      const y = to.top - box.top + to.height / 2;
      const inks = ["--night-bar", "--night-blue", "--night-bar", "--night-text", "--color-accent"].map((name) => getComputedStyle(el).getPropertyValue(name).trim());
      const wide = window.matchMedia("(min-width: 900px)").matches;
      const rtl = getComputedStyle(el).direction === "rtl";
      const spot = scatter(7);

      threads = Array.from({ length: THREADS }, (_, i) => {
        const place = (i + spot()) / THREADS;
        const near = (spot() - 0.5) * 14;
        const ink = inks[Math.floor(spot() * inks.length)];
        const strong = 0.18 + spot() * 0.42;
        const track = ((i % TRACKS) - (TRACKS - 1) / 2) * APART;
        if (!wide) {
          const from = w * (place * 1.5 - 0.25);
          return { curve: [[from, y - 235 - spot() * 30], [from, y - 130], [x + near, y - 130], [x + near * 0.3, y]], out: [[x + near * 0.3, y], [x, y + 60], [x + track * 0.6, y + 60], [x + track * 0.6, h]], ink, strong } as Thread;
        }
        // Drawn from the left, then turned round for a page read from the right.
        const turn = (at: number) => (rtl ? w - at : at);
        const from = h * (0.1 + place * 1.02);
        const throat = turn(x);
        return {
          curve: [
            [turn(-10), from],
            [turn(throat * (0.4 + spot() * 0.12)), from + (spot() - 0.5) * 90],
            [turn(throat * 0.55), y + near * 2.2],
            [x, y + near * 0.35],
          ],
          out: [
            [x, y + near * 0.35],
            [turn(throat + (w - throat) * 0.22), y + near * 0.35],
            [turn(throat + (w - throat) * 0.2), y + track],
            [turn(w + 10), y + track],
          ],
          ink,
          strong,
        } as Thread;
      });

      const pen = kept.getContext("2d")!;
      pen.scale(scale, scale);
      pen.clearRect(0, 0, w, h);
      for (const { curve: [a, b, c, d], ink, strong } of threads) {
        // Faint where a thread begins, clear where it arrives.
        const tone = pen.createLinearGradient(a[0], a[1], d[0], d[1]);
        tone.addColorStop(0, "transparent");
        tone.addColorStop(0.3, ink);
        tone.addColorStop(1, ink);
        pen.globalAlpha = strong;
        pen.strokeStyle = tone;
        pen.lineWidth = 1;
        pen.beginPath();
        pen.moveTo(...a);
        pen.bezierCurveTo(...b, ...c, ...d);
        pen.stroke();
      }
      // Out of them all, one line a track.
      pen.strokeStyle = inks[1];
      pen.globalAlpha = 0.5;
      for (const { out: [a, b, c, d] } of threads.slice(0, TRACKS)) {
        pen.beginPath();
        pen.moveTo(...a);
        pen.bezierCurveTo(...b, ...c, ...d);
        pen.stroke();
      }
    };

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      // The last light left its own strength on the pen: the threads keep theirs.
      ctx.globalAlpha = 1;
      ctx.drawImage(kept, 0, 0);
      if (still || threads.length === 0) return;
      ctx.scale(scale, scale);
      ctx.lineCap = "round";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.75;
      const shown = risen;
      const spot = (thread: Thread, t: number): Point => {
        return t <= 1 ? along(thread.curve, t) : along(thread.out, (t - 1) / 0.5);
      };
      for (const { on, at } of lights) {
        const thread = threads[on];
        ctx.globalAlpha = shown * Math.min(1, at * 3, (1.5 - at) * 4);
        ctx.beginPath();
        ctx.moveTo(...spot(thread, Math.max(0, at - 0.035)));
        ctx.lineTo(...spot(thread, at));
        ctx.stroke();
      }
    };

    const run = (now: number) => {
      frame = 0;
      const step = Math.min(0.05, (now - last) / 1000);
      last = now;
      risen = Math.min(1, risen + step / RISE);
      for (const light of lights) light.at = (light.at + light.pace * step * risen) % 1.5;
      draw();
      if (seen) frame = requestAnimationFrame(run);
    };

    const shape = new ResizeObserver(() => {
      lay();
      draw();
    });
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (still || !seen || frame) return;
      last = performance.now();
      frame = requestAnimationFrame(run);
    });
    shape.observe(el);
    sight.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      shape.disconnect();
      sight.disconnect();
    };
  }, [mark]);

  return <canvas ref={canvas} className="zm-streams" aria-hidden />;
}
