import type { InsightsOverview } from "@store-builder/api-client";
import { rangeWindows } from "@/lib/analytics";

/** The three numbers of a day that say whether it is an ordinary one, and the step between them. */
export interface DayNumbers {
  visits: number;
  checkouts: number;
  orders: number;
  sales: number;
}

/** How many of the same weekday are looked back on. */
export const WEEKS = 4;
/** Fewer orders than this by this hour, on an ordinary day, and one order more or less is luck. */
const ENOUGH_ORDERS = 5;
/** Under this share of the usual, a step is what went missing. */
const SHORT = 0.75;

export const dayNumbers = ({ metrics }: InsightsOverview): DayNumbers => ({
  visits: metrics.visits.value ?? 0,
  checkouts: metrics.checkouts.value ?? 0,
  orders: metrics.orders.value ?? 0,
  sales: metrics.sales.value ?? 0,
});

/**
 * Today up to now, and the same hours of the same weekday in the weeks before.
 * A Friday is measured against Fridays, and a morning against mornings. The
 * days are stepped by the calendar, so a clock change does not move the hour.
 */
export function usualWindows(at = Date.now()) {
  const today = rangeWindows("today", at).current;
  const back = (iso: string, weeks: number) => {
    const day = new Date(iso);
    day.setDate(day.getDate() - 7 * weeks);
    return day.toISOString();
  };
  const before = Array.from({ length: WEEKS }, (_, i) => ({ from: back(today.from, i + 1), to: back(today.to, i + 1) }));
  return { today, before };
}

/** The average of those days. A day with no visit and no order is one before the store opened, and is left out; one day alone is no habit. */
export function usualDay(days: DayNumbers[]): DayNumbers | null {
  const lived = days.filter((day) => day.visits > 0 || day.orders > 0);
  if (lived.length < 2) return null;
  const mean = (key: keyof DayNumbers) => lived.reduce((sum, day) => sum + day[key], 0) / lived.length;
  return { visits: mean("visits"), checkouts: mean("checkouts"), orders: mean("orders"), sales: mean("sales") };
}

/**
 * The usual day, read once an hour per store and tab: the four weeks before do
 * not change while the page is opened again and again, and minutes inside the
 * hour do not change the verdict.
 */
export async function rememberedUsual(workspaceId: string, read: () => Promise<DayNumbers | null>, at = Date.now()): Promise<DayNumbers | null> {
  const hour = new Date(at);
  const key = `zimos.usual.${workspaceId}.${hour.getFullYear()}-${hour.getMonth() + 1}-${hour.getDate()}.${hour.getHours()}`;
  try {
    const kept = sessionStorage.getItem(key);
    if (kept !== null) return JSON.parse(kept) as DayNumbers | null;
  } catch {
    // No storage (private mode, tests): read it.
  }
  const usual = await read();
  try {
    sessionStorage.setItem(key, JSON.stringify(usual));
  } catch {
    // Full or closed: the next opening reads it again.
  }
  return usual;
}

export type Verdict = "few" | "usual" | "above" | "fewerVisits" | "fewerCheckouts" | "fewerPurchases" | "below";

/**
 * What kind of day it is, by its orders, and on a weak one the first step that
 * fell short: fewer came, fewer of them started an order, or fewer finished it.
 * A difference inside the ordinary swing of a count (twice its square root) or
 * under a quarter is not news.
 */
/** Today's change against the usual, in percent, once the usual is a habit worth a figure: null under it. */
export function againstUsual(today: number, usual: DayNumbers | null, key: keyof DayNumbers): number | null {
  if (!usual || usual.orders < ENOUGH_ORDERS || usual[key] <= 0) return null;
  return ((today - usual[key]) / usual[key]) * 100;
}

export function verdictOf(today: DayNumbers, usual: DayNumbers | null): Verdict {
  if (!usual || usual.orders < ENOUGH_ORDERS) return "few";
  const gap = today.orders - usual.orders;
  if (Math.abs(gap) < Math.max(usual.orders * (1 - SHORT), 2 * Math.sqrt(usual.orders))) return "usual";
  if (gap > 0) return "above";
  const share = (part: number, whole: number) => (whole > 0 ? part / whole : 0);
  if (usual.visits > 0 && today.visits < usual.visits * SHORT) return "fewerVisits";
  if (share(today.checkouts, today.visits) < share(usual.checkouts, usual.visits) * SHORT) return "fewerCheckouts";
  if (share(today.orders, today.checkouts) < share(usual.orders, usual.checkouts) * SHORT) return "fewerPurchases";
  return "below";
}
