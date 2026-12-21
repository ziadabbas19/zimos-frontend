import { useCallback, useEffect, useMemo, useState } from "react";
import { reportsBoardGetAnnotations, type ReportsBoardAnnotations, type ReportsUnit } from "@store-builder/api-client";
import type { ComparePoint } from "@/components/charts";
import { apiClient } from "@/lib/apiClient";
import { formatCount } from "@/lib/analytics";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

/** What stands on a chart's days: the store's notes and what the store itself did. */
const STRINGS = {
  en: {
    product_added: "Product added",
    product_removed: "Product deleted",
    site_published: "Site published",
    theme_changed: "Theme changed",
    discount_added: "Discount code added",
    offer_added: "Offer added",
    times: "{name} ({n})",
  },
  ar: {
    product_added: "إضافة منتج",
    product_removed: "حذف منتج",
    site_published: "نشر الموقع",
    theme_changed: "تغيير القالب",
    discount_added: "إضافة كود خصم",
    offer_added: "إضافة عرض",
    times: "{name} ({n})",
  },
} satisfies Messages;

export interface TimelineEntry {
  /** "2026-12-04", in the store's time. */
  day: string;
  text: string;
}

/** The point each entry stands on: the last that began by its day, or the first for what began before them all. */
export function marksOf(buckets: readonly string[], unit: ReportsUnit, entries: readonly TimelineEntry[]): Map<number, string[]> {
  const marks = new Map<number, string[]>();
  if (buckets.length === 0) return marks;
  for (const { day, text } of entries) {
    // Of a day drawn by the hour, its first hour: a note says only which day.
    let at = unit === "hour" ? buckets.findIndex((bucket) => bucket.startsWith(day)) : -1;
    if (at < 0) at = Math.max(0, buckets.filter((bucket) => bucket.slice(0, 10) <= day).length - 1);
    marks.set(at, [...(marks.get(at) ?? []), text]);
  }
  return marks;
}

/** A chart's points with what happened on them; `buckets` are theirs, in the same order. */
export function withMarks(points: ComparePoint[], buckets: readonly string[], unit: ReportsUnit, entries: readonly TimelineEntry[] | undefined): ComparePoint[] {
  if (!entries || entries.length === 0) return points;
  const marks = marksOf(buckets, unit, entries);
  return points.map((point, index) => (marks.has(index) ? { ...point, marks: marks.get(index) } : point));
}

export interface TimelineShown {
  notes: boolean;
  events: boolean;
}
const SHOWN_KEY = "zimos.analytics.timeline";

function readShown(): TimelineShown {
  try {
    const value = JSON.parse(localStorage.getItem(SHOWN_KEY) ?? "{}") as Partial<TimelineShown>;
    return { notes: value.notes !== false, events: value.events !== false };
  } catch {
    return { notes: true, events: true };
  }
}

export interface Timeline {
  data: ReportsBoardAnnotations | null;
  entries: TimelineEntry[];
  shown: TimelineShown;
  setShown: (shown: TimelineShown) => void;
  reload: () => void;
}

/** Beside the numbers, never in their way: a chart whose notes cannot be read is still a chart. */
export function useTimeline(workspaceId: string, range: { from: string; to: string }, on = true): Timeline {
  const t = useT(STRINGS);
  const [data, setData] = useState<ReportsBoardAnnotations | null>(null);
  const [shown, keep] = useState(readShown);
  const [asked, setAsked] = useState(0);
  const { from, to } = range;

  useEffect(() => {
    if (!on) return;
    let left = false;
    reportsBoardGetAnnotations(apiClient, workspaceId, { from, to })
      .then((answer) => !left && setData(answer))
      .catch(() => undefined);
    return () => {
      left = true;
    };
  }, [workspaceId, from, to, on, asked]);

  const entries = useMemo<TimelineEntry[]>(() => {
    if (!data || !on) return [];
    return [
      ...(shown.notes ? data.annotations.map((note) => ({ day: note.startsOn, text: note.title })) : []),
      ...(shown.events
        ? data.events.map(({ day, kind, count }) => ({ day, text: count > 1 ? fmt(t.times, { name: t[kind] ?? kind, n: formatCount(count) }) : (t[kind] ?? kind) }))
        : []),
    ];
  }, [data, shown, t, on]);

  const setShown = useCallback((next: TimelineShown) => {
    keep(next);
    try {
      localStorage.setItem(SHOWN_KEY, JSON.stringify(next));
    } catch {
      // Private mode: for this visit only.
    }
  }, []);
  const reload = useCallback(() => setAsked((n) => n + 1), []);
  return { data: on ? data : null, entries, shown, setShown, reload };
}
