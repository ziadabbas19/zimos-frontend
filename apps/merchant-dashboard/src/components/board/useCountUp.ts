import { useEffect, useRef, useState } from "react";

const DURATION = 900;

const still = () =>
  document.hidden || typeof window.matchMedia !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A figure that runs from the one before it to `value`. It stands at `value`
 * at once in a background tab or for someone who asked for less motion, and a
 * timer lands it there even if the browser stops drawing frames half way: a
 * number on this page is never left wrong.
 */
export function useCountUp(value: number): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value || still()) {
      setShown(value);
      return;
    }
    let frame = 0;
    const began = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / DURATION));
      setShown(t === 1 ? value : start + (value - start) * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const land = setTimeout(() => {
      cancelAnimationFrame(frame);
      setShown(value);
    }, DURATION + 120);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(land);
    };
  }, [value]);
  return shown;
}
