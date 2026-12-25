import type { AnalyticsSummary } from "@store-builder/api-client";
import { useAsync } from "@/lib/useAsync";
import { fetchAnalyticsPair, takePrefetchedAnalyticsSummary } from "@/lib/analyticsPrefetch";
import { rangeNow } from "@/lib/timeWindow";
import { dateFormat } from "@/lib/dates";
import { numberFormat } from "./numbers";
import { addDays, dayString, parseDay, presetDays, type Days } from "./reportRange";

/** The ranges the analytics and profit screens offer. */
export type AnalyticsRange = "today" | "yesterday" | "7d" | "30d" | "90d" | "365d";

type CalendarPreset = "month" | "lastMonth" | "year";

/** Two picked days in one word ("2026-12-01..2026-12-21"), so a page's state, its reloads and its kept answers compare it like any ready period. */
export type PickedPeriod = `${string}..${string}`;

/** What the period control hands a page: a ready period or picked dates. */
export type AnalyticsPeriod = AnalyticsRange | CalendarPreset | PickedPeriod;

/** The ready periods, as the control lists them. */
export const ANALYTICS_PRESETS = ["today", "yesterday", "7d", "30d", "90d", "month", "lastMonth", "year", "365d"] as const satisfies readonly AnalyticsPeriod[];

export const isPicked = (period: AnalyticsPeriod): period is PickedPeriod => period.includes("..");
export const pickedPeriod = ({ fromDay, toDay }: Days): PickedPeriod => `${fromDay}..${toDay}`;

const DAYS: Record<Exclude<AnalyticsRange, "today" | "yesterday">, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "365d": 365,
};

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** The first and last day of a period that is told by the calendar; null for the ones counted back from now. */
function calendarDays(period: AnalyticsPeriod, now: number): [Date, Date] | null {
  if (isPicked(period)) {
    const [first, last] = period.split("..").map(parseDay);
    return first && last ? [first, last] : null;
  }
  return period === "month" || period === "lastMonth" || period === "year" ? presetDays(period, new Date(now)) : null;
}

/**
 * `from`/`to` for a range, and the same-length window immediately before it.
 * `to` is exclusive server-side, so "now" is a valid end. "Today" runs from
 * local midnight to now and compares against the same hours of yesterday;
 * "yesterday" is a whole day against the day before it. "Now" is the start
 * of the next minute (lib/timeWindow): the same range asked twice within a
 * minute is the same request. A month, a year and picked dates run by whole
 * days, the last of them up to now.
 */
export function rangeWindows(range: AnalyticsPeriod, at = Date.now()) {
  const now = rangeNow(at);
  const days = calendarDays(range, now);
  if (days) {
    const [first, last] = days;
    const end = addDays(last, 1);
    const whole = end.getTime() <= now;
    const count = Math.round((end.getTime() - first.getTime()) / DAY_MS);
    const to = whole ? end : new Date(now);
    // Whole days go back by the calendar, where a day is not always 24 hours; a day under way goes back by its hours.
    const before = whole ? addDays(first, -count) : new Date(first.getTime() - (now - first.getTime()));
    return {
      current: { from: first.toISOString(), to: to.toISOString() },
      previous: { from: before.toISOString(), to: first.toISOString() },
    };
  }
  let from: number;
  let to: number;
  if (range === "today") {
    from = startOfDay(now);
    to = now;
  } else if (range === "yesterday") {
    to = startOfDay(now);
    from = to - DAY_MS;
  } else {
    to = now;
    from = now - (DAYS[range as keyof typeof DAYS] ?? DAYS["30d"]) * DAY_MS;
  }
  const span = to - from;
  return {
    current: { from: new Date(from).toISOString(), to: new Date(to).toISOString() },
    previous: { from: new Date(from - span).toISOString(), to: new Date(from).toISOString() },
  };
}

/** The calendar days a period touches: what a list filtered by whole days is asked for, and where the calendar opens. */
export function daysOfPeriod(period: AnalyticsPeriod, at = Date.now()): Days {
  const { from, to } = rangeWindows(period, at).current;
  return { fromDay: dayString(new Date(from)), toDay: dayString(new Date(Date.parse(to) - 1)) };
}

export interface AnalyticsPair {
  current: AnalyticsSummary;
  /**
   * The window before it, for the "vs previous period" deltas. Null when that
   * request failed — a missing comparison hides the deltas rather than
   * failing the whole screen.
   */
  previous: AnalyticsSummary | null;
}

/**
 * Both windows in one hook. They are fetched together so a KPI and its delta
 * always describe the same range, and the previous window is allowed to fail
 * on its own.
 */
export function useAnalyticsSummary(workspaceId: string, range: AnalyticsPeriod) {
  return useAsync<AnalyticsPair>(
    () => takePrefetchedAnalyticsSummary(workspaceId, range) ?? fetchAnalyticsPair(workspaceId, range),
    [workspaceId, range]
  );
}

/**
 * Change from `previous` to `current`, in basis points, for `<KpiCard>`.
 * Returns null when there is no usable baseline — a jump from zero is not a
 * percentage, and showing one would be an invented number.
 */
export function deltaBasisPoints(
  current: number | null | undefined,
  previous: number | null | undefined
): number | null {
  if (current === null || current === undefined) return null;
  if (previous === null || previous === undefined || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 10000);
}

/**
 * The API reports rates as percentages (12.5 = 12.5%); `formatPercentValue`
 * takes a ratio. Null stays null so "—" is rendered instead of "0.0%".
 */
export function percentToRatio(percent: number | null | undefined): number | null {
  if (percent === null || percent === undefined || !Number.isFinite(percent)) return null;
  return percent / 100;
}

/** Thousands separators in the active dashboard language. */
export function formatCount(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return numberFormat().format(value);
}

/**
 * "Aug 28 – Sep 26" for a window. `to` is exclusive, so the last shown day is
 * the one just before it; a window inside one day shows that day once.
 */
export function formatWindow(from: string, to: string): string {
  const start = new Date(from);
  const end = new Date(new Date(to).getTime() - 1);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "—";
  const f = dateFormat({ day: "numeric", month: "short" });
  const a = f.format(start);
  const b = f.format(end);
  return a === b ? a : `${a} – ${b}`;
}

/** "2026-09-14" -> "14 Sep". Day and month only: the axis is already dated. */
export function formatAxisDate(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return day;
  return dateFormat({
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}
