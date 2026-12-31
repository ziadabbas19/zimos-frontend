import type { AnalyticsSummary } from "@store-builder/api-client";
import { useAsync } from "@/lib/useAsync";
import { fetchAnalyticsPair, takePrefetchedAnalyticsSummary } from "@/lib/analyticsPrefetch";
import { rangeNow } from "@/lib/timeWindow";
import { dateFormat } from "@/lib/dates";
import { numberFormat } from "./numbers";
import { addDays, dayString, getStoreZone, parseDay, presetDays, startOfStoreDay, storeToday, type Days, type ReportPreset } from "./reportRange";

/** The ranges the analytics and profit screens offer. */
export type AnalyticsRange = "today" | "yesterday" | "7d" | "30d" | "90d" | "365d";

type CalendarPreset = Extract<ReportPreset, "month" | "lastMonth" | "year">;

/** Two picked days in one word ("2026-12-01..2026-12-21"), so a page's state, its reloads and its kept answers compare it like any ready period. */
export type PickedPeriod = `${string}..${string}`;

/** What the period control hands a page: a ready period or picked dates. */
export type AnalyticsPeriod = AnalyticsRange | CalendarPreset | PickedPeriod;

/** The ready periods, as the control lists them. */
export const ANALYTICS_PRESETS = ["today", "yesterday", "7d", "30d", "90d", "month", "lastMonth", "year", "365d"] as const satisfies readonly AnalyticsPeriod[];

export const isPicked = (period: AnalyticsPeriod): period is PickedPeriod => period.includes("..");
export const pickedPeriod = ({ fromDay, toDay }: Days): PickedPeriod => `${fromDay}..${toDay}`;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The first and last day of a period, the same days the analytics reports count for its name (lib/reportRange). */
function calendarDays(period: AnalyticsPeriod, now: number): [Date, Date] {
  const today = storeToday(undefined, new Date(now));
  if (isPicked(period)) {
    const [first, last] = period.split("..").map(parseDay);
    return first && last ? [first, last] : presetDays("30d", today);
  }
  return presetDays(period === "365d" ? "12m" : period, today);
}

/**
 * `from`/`to` for a range, and the same-length window immediately before it.
 * `to` is exclusive server-side, so "now" is a valid end. Every period runs by
 * whole days from the store's midnight, the last of them up to now: "last 30 days" is
 * today and the 29 days before it, as in the reports it opens. "Now" is the
 * start of the next minute (lib/timeWindow): the same range asked twice within
 * a minute is the same request.
 */
export function rangeWindows(range: AnalyticsPeriod, at = Date.now()) {
  const now = rangeNow(at);
  // The days of `at`, as the reports take them: in a day's last minute the next minute is already tomorrow.
  const [first, last] = calendarDays(range, at);
  const start = startOfStoreDay(first);
  const end = startOfStoreDay(addDays(last, 1));
  const whole = end.getTime() <= now;
  const count = Math.round((end.getTime() - start.getTime()) / DAY_MS);
  const to = whole ? end : new Date(now);
  // Whole days go back by the calendar, where a day is not always 24 hours; a day under way goes back by its hours.
  const before = whole ? startOfStoreDay(addDays(first, -count)) : new Date(start.getTime() - (now - start.getTime()));
  return {
    current: { from: start.toISOString(), to: to.toISOString() },
    previous: { from: before.toISOString(), to: start.toISOString() },
  };
}

/** The calendar days a period touches: what a list filtered by whole days is asked for, and where the calendar opens. */
export function daysOfPeriod(period: AnalyticsPeriod, at = Date.now()): Days {
  const [first, last] = calendarDays(period, at);
  const today = storeToday(undefined, new Date(at));
  return { fromDay: dayString(first), toDay: dayString(last < today ? last : today) };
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
 * the one just before it; a window inside one day shows that day once. The
 * days are the store's, as the window was cut.
 */
export function formatWindow(from: string, to: string): string {
  const start = new Date(from);
  const end = new Date(new Date(to).getTime() - 1);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "—";
  const f = dateFormat({ day: "numeric", month: "short", timeZone: getStoreZone() });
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
