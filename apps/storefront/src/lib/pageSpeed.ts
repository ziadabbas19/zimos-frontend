/**
 * How a page load felt, by the three figures search engines judge a page on:
 *
 *  - lcp  when the largest thing on the first screen was painted (ms);
 *  - inp  how long the page took to answer a press, near the worst one (ms):
 *         one slow press in fifty is let go;
 *  - cls  how far the page moved under the reader by itself: the worst burst
 *         of shifts, five seconds at most.
 *
 * createSpeedMeter() is the arithmetic, with no browser in it; watchPageSpeed()
 * feeds it from PerformanceObserver. One reading a load, taken the first time
 * the page is hidden or left. A later page of the same visit is drawn without
 * loading, so it has none.
 */

export interface PageSpeed {
  lcp?: number;
  inp?: number;
  cls?: number;
}

const BURST_GAP = 1000;
const BURST_MAX = 5000;
const SLOWEST_KEPT = 10;

export function createSpeedMeter() {
  let lcp: number | undefined;
  let cls: number | undefined;
  let burst = { value: 0, start: 0, last: 0 };
  const presses = new Map<number, number>();
  let pressed = 0;
  return {
    paint(at: number) {
      lcp = at;
    },
    /** Shifts are measured at all, so a page that never moved is a zero and not unknown. */
    shiftsSeen() {
      cls ??= 0;
    },
    shift(value: number, at: number) {
      const joins = burst.value > 0 && at - burst.last < BURST_GAP && at - burst.start < BURST_MAX;
      burst = joins ? { value: burst.value + value, start: burst.start, last: at } : { value, start: at, last: at };
      cls = Math.max(cls ?? 0, burst.value);
    },
    /** One press is several events with one id; the longest of them is how long it took. */
    press(id: number, took: number) {
      const known = presses.get(id);
      if (known === undefined) pressed += 1;
      presses.set(id, Math.max(known ?? 0, took));
      if (presses.size > SLOWEST_KEPT) {
        const [quickest] = [...presses].reduce((a, b) => (b[1] < a[1] ? b : a));
        presses.delete(quickest);
      }
    },
    read(): PageSpeed {
      const slowest = [...presses.values()].sort((a, b) => b - a);
      const inp = slowest[Math.min(slowest.length - 1, Math.floor(pressed / 50))];
      return {
        ...(lcp !== undefined && { lcp: Math.round(lcp) }),
        ...(inp !== undefined && { inp: Math.round(inp) }),
        ...(cls !== undefined && { cls: Math.round(cls * 1000) / 1000 }),
      };
    },
  };
}

type Shift = PerformanceEntry & { value: number; hadRecentInput: boolean };
type Press = PerformanceEntry & { interactionId?: number };

/** Starts measuring this load. The function it returns gives the reading once, then null. */
export function watchPageSpeed(): () => PageSpeed | null {
  // A tab opened in the background paints when it is looked at: its time says nothing of the page.
  if (typeof PerformanceObserver === "undefined" || document.visibilityState === "hidden") return () => null;
  const meter = createSpeedMeter();
  const stops: Array<() => void> = [];
  const watch = (type: string, options: Record<string, unknown>, each: (entry: PerformanceEntry) => void) => {
    try {
      if (!PerformanceObserver.supportedEntryTypes?.includes(type)) return false;
      const observer = new PerformanceObserver((list) => list.getEntries().forEach(each));
      observer.observe({ type, buffered: true, ...options });
      stops.push(() => {
        observer.takeRecords().forEach(each);
        observer.disconnect();
      });
      return true;
    } catch {
      return false;
    }
  };
  watch("largest-contentful-paint", {}, (entry) => meter.paint(entry.startTime));
  if (
    watch("layout-shift", {}, (entry) => {
      const shift = entry as Shift;
      if (!shift.hadRecentInput) meter.shift(shift.value, shift.startTime);
    })
  )
    meter.shiftsSeen();
  watch("event", { durationThreshold: 40 }, (entry) => {
    const id = (entry as Press).interactionId;
    if (id) meter.press(id, entry.duration);
  });

  let read = false;
  return () => {
    if (read) return null;
    read = true;
    stops.forEach((stop) => stop());
    const speed = meter.read();
    return speed.lcp === undefined && speed.inp === undefined ? null : speed;
  };
}
