import { useLayoutEffect, useState } from "react";

/** The arithmetic behind the board's line charts. No drawing in this file. */

/**
 * The top of the axis and its lines, on numbers a person would pick
 * (1, 2, 2.5 or 5 × a power of ten), so the axis never reads "437.5".
 */
export function niceTicks(max: number, count = 4): number[] {
  if (!(max > 0)) return [0];
  const rough = max / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * power >= rough - power * 1e-9) ?? 10) * power;
  const lines = Math.ceil(max / step - 1e-9);
  return Array.from({ length: lines + 1 }, (_, i) => Number((i * step).toPrecision(12)));
}

/** The same lines for figures that may go under zero (a loss): zero is always one of them. `min` is 0 or less, `max` 0 or more. */
export function signedTicks(min: number, max: number): number[] {
  const up = niceTicks(Math.max(max, -min));
  if (!(min < 0)) return up;
  const step = up[1];
  const from = Math.floor(min / step + 1e-9);
  const to = Math.ceil(max / step - 1e-9);
  return Array.from({ length: to - from + 1 }, (_, i) => Number(((from + i) * step).toPrecision(12)));
}

/**
 * A smooth line through every point that never goes above or below its two
 * ends between them (monotone cubic): a day with no orders stays on the
 * floor, where an ordinary curve would dip under zero.
 */
export function smoothPath(points: ReadonlyArray<readonly [number, number]>): string {
  const n = points.length;
  if (n === 0) return "";
  const at = (v: number) => v.toFixed(1);
  let path = `M${at(points[0][0])},${at(points[0][1])}`;
  if (n === 1) return path;
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0] || 1));
  const tangent = points.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === n - 1) return slope[n - 2];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  for (let i = 1; i < n; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const third = (x1 - x0) / 3;
    path += ` C${at(x0 + third)},${at(y0 + tangent[i - 1] * third)} ${at(x1 - third)},${at(y1 - tangent[i] * third)} ${at(x1)},${at(y1)}`;
  }
  return path;
}

/** Which labels fit under the axis: the last (the day the merchant looks for) and every nth before it, always the same distance apart. */
export function labelIndexes(count: number, width: number, labelWidth = 72): number[] {
  const step = Math.max(1, Math.ceil(((count - 1) * labelWidth) / Math.max(1, width - labelWidth / 2)));
  return Array.from({ length: Math.ceil(count / step) }, (_, i) => count - 1 - i * step).reverse();
}

/** The width of an element in px, kept current: the drawing is laid out in real pixels, so its text is never scaled down on a phone. */
export function useWidth<T extends Element>(fallback = 600) {
  // The element itself, not a ref to it: a plot that opens empty draws its box later.
  const [element, ref] = useState<T | null>(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    if (!element) return;
    const read = () => {
      if (element.clientWidth > 0) setWidth(element.clientWidth);
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [ref, width] as const;
}
