/**
 * Live view (backend: src/modules/analytics/realtimeStream.js): the realtime
 * snapshot with today's numbers and the checkout / purchase feed, and the
 * Server-Sent Events stream that pushes a new snapshot whenever something
 * changed.
 *
 * `liveGetSnapshot` and `liveStreamUrl` need analytics.view. The stream itself
 * is opened with a one-minute ticket (EventSource cannot send an
 * Authorization header); a ticket works once, so build a fresh URL for every
 * (re)connection. All exported names are prefixed with `live` / `Live`.
 */
import type { ApiClient } from "../client";
import type { WebAnalyticsRealtime } from "../types";

export interface LiveCheckout {
  id: string;
  subtotalAmount: number;
  currency: string;
  items: number;
  source: "store" | "funnel";
  governorate: string | null;
  lastActivityAt: string;
}

export interface LivePurchase {
  orderId: string;
  orderNumber: string;
  totalAmount: number;
  currency: string;
  paymentMethod: string;
  governorate: string | null;
  inFunnel: boolean;
  createdAt: string;
}

/** Where today's visits and orders are: a country and, inside Egypt, the governorate's shipping code. */
export interface LivePlace {
  country: string;
  governorate: string | null;
  visitors: number;
  /** Seen in the last five minutes. */
  now: number;
  orders: number;
  /** Visits by this hour yesterday; absent on a server from before it. */
  before?: number;
}

export interface LiveBlock {
  currency: string;
  /** Since midnight in the store's time zone. */
  today: { visitors: number; orders: number; sales: number };
  /** Checkouts being filled in during the last ten minutes. */
  checkingOut: LiveCheckout[];
  /** The latest orders of the last 24 hours. */
  purchases: LivePurchase[];
  /** The rest is absent on a server from before it. */
  places?: LivePlace[];
  /** Visits of the last ten minutes, each at the furthest step it reached. */
  steps?: { carts: number; checkouts: number; purchases: number };
  /** Customers who ordered today. */
  customers?: { new: number; returning: number };
  /** Today's best sellers; `sales` in minor units. */
  products?: Array<{ id: string; name: string; units: number; sales: number }>;
}

export interface LiveSnapshot {
  /** Same shape as getWebAnalyticsRealtime; `series` is the last ten minutes. */
  realtime: WebAnalyticsRealtime;
  live: LiveBlock;
  funnelId: string | null;
}

export interface LiveStreamEvent extends LiveSnapshot {
  type: "snapshot";
  at: string;
}

const base = (workspaceId: string) => `/workspaces/${workspaceId}/analytics/live`;

export async function liveGetSnapshot(client: ApiClient, workspaceId: string, funnelId?: string): Promise<LiveSnapshot> {
  return client.request<LiveSnapshot>(`${base(workspaceId)}${funnelId ? `?funnelId=${funnelId}` : ""}`);
}

/** Who is on the store now (seen in the last five minutes); a visit whose place is unknown is in the count alone. */
export interface LiveCount {
  activeVisitors: number;
  /** The fullest first. */
  places: Array<{ country: string; governorate: string | null; visitors: number }>;
}

/** One light read, for a figure kept on screen. */
export async function liveGetCount(client: ApiClient, workspaceId: string): Promise<LiveCount> {
  return client.request<LiveCount>(`${base(workspaceId)}/count`);
}

/** A ready-to-open EventSource URL (asks for a fresh ticket). `apiBaseUrl` is the client's base, e.g. "/api/v1". */
export async function liveStreamUrl(client: ApiClient, workspaceId: string, apiBaseUrl: string, funnelId?: string): Promise<string> {
  const { ticket } = await client.request<{ ticket: string }>(`${base(workspaceId)}/stream-ticket`, { method: "POST" });
  const query = `ticket=${encodeURIComponent(ticket)}${funnelId ? `&funnelId=${funnelId}` : ""}`;
  return `${apiBaseUrl.replace(/\/$/, "")}/analytics-stream/${workspaceId}?${query}`;
}
