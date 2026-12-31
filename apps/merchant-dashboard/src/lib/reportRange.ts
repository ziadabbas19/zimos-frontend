import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { ReportsCompare, ReportsCompareParams } from "@store-builder/api-client";
import { dateFormat } from "@/lib/dates";
import { numberFormat } from "./numbers";

/**
 * The date range of the analytics reports: a preset or two picked dates, and
 * what to compare with. It lives in the URL (`?range=30d&compare=year`,
 * `?from=2026-09-01&to=2026-09-30`) so a report can be bookmarked and shared.
 */

export type ReportPreset =
  | "today"
  | "yesterday"
  | "7d"
  | "30d"
  | "90d"
  | "12m"
  | "week"
  | "month"
  | "quarter"
  | "year"
  | "lastWeek"
  | "lastMonth"
  | "lastQuarter"
  | "lastYear"
  | "whiteFriday"
  | "custom";

/** The presets as the picker lists them: the ones every page offers, then the rest. */
export const MAIN_REPORT_PRESETS = ["today", "yesterday", "7d", "30d", "90d", "month", "lastMonth", "year"] as const;
export const MORE_REPORT_PRESETS = ["week", "lastWeek", "quarter", "lastQuarter", "12m", "lastYear", "whiteFriday"] as const;
export const REPORT_PRESETS: ReportPreset[] = [...MAIN_REPORT_PRESETS, ...MORE_REPORT_PRESETS, "custom"];
export const REPORT_COMPARES: ReportsCompare[] = ["previous", "year", "year_weekday", "custom", "none"];

const DEFAULT_PRESET: ReportPreset = "30d";

/** The API reads a year at most: a longer window would lose its first days without a word. */
export const MAX_REPORT_DAYS = 366;

/** Two calendar days, "YYYY-MM-DD", both included. */
export interface Days {
  fromDay: string;
  toDay: string;
}

export interface ReportRange {
  preset: ReportPreset;
  compare: ReportsCompare;
  /** ISO instants sent to the API; `to` is exclusive. */
  from: string;
  to: string;
  /** The picked days as "YYYY-MM-DD", for the date inputs. */
  fromDay: string;
  toDay: string;
  /** The picked days of a custom comparison; null for the others. */
  compareFromDay: string | null;
  compareToDay: string | null;
}

/** The range as the reports' query: the dates, and what to compare with. */
export function reportQuery(range: ReportRange): ReportsCompareParams {
  const query: ReportsCompareParams = { from: range.from, to: range.to, compare: range.compare };
  const first = parseDay(range.compareFromDay);
  const last = parseDay(range.compareToDay);
  if (range.compare !== "custom" || !first || !last) return query;
  // Exclusive, as `to`: the day after the last one picked.
  return { ...query, compareFrom: startOfStoreDay(first).toISOString(), compareTo: startOfStoreDay(addDays(last, 1)).toISOString() };
}

/** What a report reloads on. */
export const rangeKey = (range: ReportRange) => JSON.stringify(reportQuery(range));

// By the calendar, not by 24 hours: a day is 23 or 25 of them when the clocks change.
export const addDays = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const pad = (n: number) => String(n).padStart(2, "0");
/** The open store's time zone, kept by context/WorkspaceContext; undefined until a store is open. */
let storeZone: string | undefined;
export const getStoreZone = () => storeZone;
export function setStoreZone(timeZone: string | undefined): void {
  if (timeZone === storeZone) return;
  try {
    dateFormat({ timeZone });
    storeZone = timeZone;
  } catch {
    storeZone = undefined; // a zone this browser doesn't know
  }
}

export const dayString = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseDay(text: string | null): Date | null {
  if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const [y, m, d] = text.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Today on the store's own calendar (Workspace.timezone), as that day's
 * midnight on this device, for what the server counts by the store's days; the
 * device's own day when the zone is not known.
 */
export function storeToday(timeZone: string | undefined = storeZone, now = new Date()): Date {
  try {
    const parts = dateFormat({ timeZone, year: "numeric", month: "2-digit", day: "2-digit" }, "en-CA").formatToParts(now);
    const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
    return parseDay(`${pick("year")}-${pick("month")}-${pick("day")}`) ?? startOfDay(now);
  } catch {
    return startOfDay(now); // a zone this browser doesn't know
  }
}

/**
 * The moment a calendar day begins in the store, wherever this device is: the
 * server counts a day by the store's clock, so a report asked for from this
 * device's midnight would lose or borrow hours at both ends.
 */
export function startOfStoreDay(day: Date): Date {
  if (!storeZone) return startOfDay(day);
  const wall = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate());
  const parts = dateFormat({ timeZone: storeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }, "en-CA");
  const clock = (at: number) => {
    const read = Object.fromEntries(parts.formatToParts(new Date(at)).map((part) => [part.type, Number(part.value)]));
    return Date.UTC(read.year, read.month - 1, read.day, read.hour, read.minute);
  };
  const first = wall - (clock(wall) - wall);
  const second = wall - (clock(first) - first);
  // The two differ when the clocks change near that midnight: the earlier one that is in the day already.
  return new Date(Math.min(...[first, second].filter((at) => clock(at) >= wall)));
}

/** The Friday after November's fourth Thursday; the season's sale runs from it to the Monday. */
function whiteFriday(year: number): Date {
  const first = new Date(year, 10, 1);
  return new Date(year, 10, 1 + ((4 - first.getDay() + 7) % 7) + 21 + 1);
}

/** First and last day (both inclusive) of a preset; `now` on the calendar they are counted by (storeToday). */
export function presetDays(preset: ReportPreset, now: Date): [Date, Date] {
  const today = startOfDay(now);
  const back = (days: number) => addDays(today, -days);
  const [y, m] = [today.getFullYear(), today.getMonth()];
  // The week starts on Saturday here.
  const week = back((today.getDay() + 1) % 7);
  const quarter = Math.floor(m / 3) * 3;
  switch (preset) {
    case "today":
      return [today, today];
    case "yesterday":
      return [back(1), back(1)];
    case "7d":
      return [back(6), today];
    case "90d":
      return [back(89), today];
    case "month":
      return [new Date(y, m, 1), today];
    case "lastMonth":
      return [new Date(y, m - 1, 1), new Date(y, m, 0)];
    case "week":
      return [week, today];
    case "lastWeek":
      return [addDays(week, -7), addDays(week, -1)];
    case "quarter":
      return [new Date(y, quarter, 1), today];
    case "lastQuarter":
      return [new Date(y, quarter - 3, 1), new Date(y, quarter, 0)];
    case "year":
      return [new Date(y, 0, 1), today];
    case "lastYear":
      return [new Date(y - 1, 0, 1), new Date(y - 1, 11, 31)];
    case "whiteFriday": {
      const first = whiteFriday(y) <= today ? whiteFriday(y) : whiteFriday(y - 1);
      const last = addDays(first, 3);
      return [first, last < today ? last : today];
    }
    case "12m":
      return [back(364), today];
    default:
      return [back(29), today];
  }
}

export function resolveReportRange(params: URLSearchParams, now = new Date()): ReportRange {
  const compareParam = params.get("compare") as ReportsCompare | null;
  const compareFrom = parseDay(params.get("compareFrom"));
  const compareTo = parseDay(params.get("compareTo"));
  const customCompare = compareParam === "custom" && compareFrom !== null && compareTo !== null && compareFrom <= compareTo;
  const known = compareParam && REPORT_COMPARES.includes(compareParam) ? compareParam : "previous";
  const compare = known === "custom" && !customCompare ? "previous" : known;
  const customFrom = parseDay(params.get("from"));
  const customTo = parseDay(params.get("to"));
  let preset = (params.get("range") as ReportPreset | null) ?? DEFAULT_PRESET;
  if (!REPORT_PRESETS.includes(preset)) preset = DEFAULT_PRESET;

  let first: Date;
  let last: Date;
  if (customFrom && customTo && customFrom <= customTo) {
    preset = "custom";
    [first, last] = [customFrom, customTo];
  } else {
    if (preset === "custom") preset = DEFAULT_PRESET;
    [first, last] = presetDays(preset, storeToday(undefined, now));
  }
  // The API's `to` is exclusive: the day after the last picked day, never past now.
  const end = new Date(Math.min(startOfStoreDay(addDays(last, 1)).getTime(), now.getTime()));
  return {
    preset,
    compare,
    from: startOfStoreDay(first).toISOString(),
    to: end.toISOString(),
    fromDay: dayString(first),
    toDay: dayString(last),
    compareFromDay: compare === "custom" ? dayString(compareFrom!) : null,
    compareToDay: compare === "custom" ? dayString(compareTo!) : null,
  };
}

export function useReportRange() {
  const [params, setParams] = useSearchParams();
  // One `now` until asked for another: the range must not shift (and refetch) on every render.
  const [now, setNow] = useState(() => new Date());
  const refresh = useCallback(() => setNow(new Date()), []);
  const key = params.toString();
  const range = useMemo(() => resolveReportRange(new URLSearchParams(key), now), [key, now]);

  const update = useCallback(
    (change: (next: URLSearchParams) => void) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          change(next);
          return next;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  const setPreset = useCallback(
    (preset: ReportPreset) =>
      update((next) => {
        next.delete("from");
        next.delete("to");
        if (preset === "custom") {
          // Start the picker from what is on screen.
          next.delete("range");
          next.set("from", range.fromDay);
          next.set("to", range.toDay);
        } else if (preset === DEFAULT_PRESET) next.delete("range");
        else next.set("range", preset);
      }),
    [update, range.fromDay, range.toDay]
  );

  const setDays = useCallback(
    (fromDay: string, toDay: string) =>
      update((next) => {
        next.delete("range");
        next.set("from", fromDay);
        next.set("to", toDay);
      }),
    [update]
  );

  const setCompare = useCallback(
    (compare: ReportsCompare, days?: { fromDay: string; toDay: string }) =>
      update((next) => {
        if (compare === "previous") next.delete("compare");
        else next.set("compare", compare);
        next.delete("compareFrom");
        next.delete("compareTo");
        if (compare === "custom" && days) {
          next.set("compareFrom", days.fromDay);
          next.set("compareTo", days.toDay);
        }
      }),
    [update]
  );

  return { range, setPreset, setDays, setCompare, refresh };
}

/** Loads one report and reloads it when its inputs change. */
export function useReport<T>(load: () => Promise<T>, deps: readonly unknown[]) {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: unknown }>({
    data: null,
    loading: true,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    // Keep the numbers on screen while the next range loads.
    setState((prev) => ({ ...prev, loading: true, error: null }));
    load()
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ data: null, loading: false, error });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, reload };
}

/** "14 Sep", "14 Sep 09:00", "Sep 2026" — a bucket label for the unit on the axis. */
export function formatBucket(bucket: string, unit: "hour" | "day" | "week" | "month"): string {
  const date = new Date(`${bucket}:00Z`);
  if (Number.isNaN(date.getTime())) return bucket;
  const options: Intl.DateTimeFormatOptions =
    unit === "hour"
      ? { hour: "numeric", day: "numeric", month: "short" }
      : unit === "month"
        ? { month: "short", year: "numeric" }
        : { day: "numeric", month: "short" };
  return dateFormat({ ...options, timeZone: "UTC" }).format(date);
}

/** Money on a chart axis: "12K", "1.2M" — whole major units, no currency. */
export function formatCompactMoney(minor: number): string {
  return numberFormat({ notation: "compact", maximumFractionDigits: 1 }).format(minor / 100);
}
