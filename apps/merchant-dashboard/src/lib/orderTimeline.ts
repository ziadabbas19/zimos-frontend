import type { Order } from "@store-builder/api-client";

/**
 * When an order was placed and confirmed, for the rows of the orders list and
 * the confirmation queue — pure, so the rules and the wording are tested in
 * orderTimeline.test.ts.
 *
 * `confirmedAt` comes from the server (orders.confirmed_at) and is set only
 * while the order is confirmed. A prepaid order has no confirmation step, and
 * an order confirmed before the column existed with no trace in its history
 * has none either: neither gets a confirmation line — nothing is guessed.
 */
export interface ConfirmationTiming {
  placedAt: string;
  confirmedAt: string | null;
  /** Whole minutes from placement to confirmation; null when not confirmed. */
  minutesToConfirm: number | null;
}

export function confirmationTiming(
  order: Pick<Order, "createdAt" | "confirmationState"> & { confirmedAt?: string | null }
): ConfirmationTiming {
  const confirmedAt = order.confirmationState === "confirmed" && order.confirmedAt ? order.confirmedAt : null;
  if (!confirmedAt) return { placedAt: order.createdAt, confirmedAt: null, minutesToConfirm: null };
  const ms = new Date(confirmedAt).getTime() - new Date(order.createdAt).getTime();
  return {
    placedAt: order.createdAt,
    confirmedAt,
    minutesToConfirm: Number.isFinite(ms) ? Math.max(0, Math.round(ms / 60_000)) : null,
  };
}

// "3 hours ago" and "2 hr, 5 min" are written in lib/dates, with every other date of the dashboard.
export { formatDuration, formatRelative } from "./dates";
