/**
 * The Analytics page's board (backend: src/modules/analytics/board): the cards
 * the sales report does not answer, the explorer, the member's own arrangement
 * and the store's monthly targets.
 *
 * Mounted at /workspaces/:workspaceId/analytics/reports (analytics.view). All
 * exported names in this file are prefixed with `reportsBoard` / `ReportsBoard`.
 * Money is integer minor units; rates are percentages, null without a denominator.
 */
import type { ApiClient } from "../client";
import type { ReportsCompare, ReportsCompareParams, ReportsRange, ReportsUnit } from "./reports";

/** Known of a visit; `orders` and `sales` are those of the visits' own purchases. */
export type ReportsBoardVisitDimension = "device" | "location" | "landing" | "referrer" | "source" | "social";
/** Known of an order, whoever placed it. */
export type ReportsBoardOrderDimension = "channel" | "governorate" | "payment" | "carrier" | "stage" | "product";
export type ReportsBoardDimension = ReportsBoardVisitDimension | ReportsBoardOrderDimension;

export interface ReportsBoardVisitNumbers {
  sessions: number;
  orders: number;
  sales: number;
  averageOrderValue: number;
  conversionRate: number | null;
}

export interface ReportsBoardOrderNumbers {
  orders: number;
  sales: number;
  grossSales: number;
  discounts: number;
  units: number;
  deliveredSales: number;
  averageOrderValue: number;
  deliveryRate: number | null;
  returnRate: number | null;
}

/** One row of a dimension; `previous` holds the same numbers of the comparison period, null without one. */
export type ReportsBoardRow<Numbers> = Numbers & { key: string; name?: string; previous: Numbers | null };
export type ReportsBoardVisitRow = ReportsBoardRow<ReportsBoardVisitNumbers>;
export type ReportsBoardOrderRow = ReportsBoardRow<ReportsBoardOrderNumbers>;

interface Described {
  range: ReportsRange;
  previousRange: { from: string; to: string } | null;
  compare: ReportsCompare;
  currency: string;
}

export interface ReportsBoardCohorts {
  /** By month of the first order, the oldest first. retention[i]: the share that ordered again i + 1 months later. */
  cohorts: Array<{ cohort: string; size: number; retention: Array<number | null> }>;
  all: { size: number; retention: Array<number | null> };
}

export interface ReportsBoard extends Described {
  refreshedAt: string;
  visits: Record<"device" | "location" | "landing" | "referrer" | "social", ReportsBoardVisitRow[]>;
  orders: Record<"channel" | "product" | "governorate", ReportsBoardOrderRow[]>;
  cohorts: ReportsBoardCohorts;
  /** Units sold ÷ (sold + still in stock), only for products whose stock is counted. */
  sellThrough: Array<{ productId: string; name: string; units: number; available: number; rate: number | null }>;
}

export interface ReportsBoardExplore extends Described {
  unit: ReportsUnit;
  by: ReportsBoardDimension;
  rows: Array<ReportsBoardVisitRow | ReportsBoardOrderRow>;
}

/** The member's own board: card ids in order (backend: board/boardCards.js). */
export interface ReportsBoardLayout {
  customized: boolean;
  cards: string[];
  defaults: string[];
  available: string[];
}

export type ReportsBoardTargetMetric = "totalSales" | "deliveredSales" | "orders" | "sessions";

export interface ReportsBoardTargets {
  /** "2026-12", the day of it and how many it has, in the store's time. */
  month: string;
  day: number;
  days: number;
  currency: string;
  metrics: ReportsBoardTargetMetric[];
  /** Only the metrics with a target; `current` is the month so far. */
  targets: Array<{ metric: ReportsBoardTargetMetric; target: number; current: number }>;
}

const base = (workspaceId: string) => `/workspaces/${workspaceId}/analytics/reports`;

function query(params: object): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export async function reportsBoardGet(client: ApiClient, workspaceId: string, params: ReportsCompareParams = {}): Promise<ReportsBoard> {
  const { report } = await client.request<{ report: ReportsBoard }>(`${base(workspaceId)}/board${query(params)}`);
  return report;
}

export async function reportsBoardExplore(
  client: ApiClient,
  workspaceId: string,
  params: ReportsCompareParams & { by: ReportsBoardDimension; limit?: number }
): Promise<ReportsBoardExplore> {
  const { report } = await client.request<{ report: ReportsBoardExplore }>(`${base(workspaceId)}/explore${query(params)}`);
  return report;
}

export async function reportsBoardGetLayout(client: ApiClient, workspaceId: string): Promise<ReportsBoardLayout> {
  const { layout } = await client.request<{ layout: ReportsBoardLayout }>(`${base(workspaceId)}/board-layout`);
  return layout;
}

/** Replaces the board. 422 for an unknown id or a repeat. */
export async function reportsBoardSetLayout(client: ApiClient, workspaceId: string, cards: string[]): Promise<ReportsBoardLayout> {
  const { layout } = await client.request<{ layout: ReportsBoardLayout }>(`${base(workspaceId)}/board-layout`, { method: "PUT", body: { cards } });
  return layout;
}

/** Back to the default board. */
export async function reportsBoardResetLayout(client: ApiClient, workspaceId: string): Promise<ReportsBoardLayout> {
  const { layout } = await client.request<{ layout: ReportsBoardLayout }>(`${base(workspaceId)}/board-layout`, { method: "DELETE" });
  return layout;
}

export async function reportsBoardGetTargets(client: ApiClient, workspaceId: string): Promise<ReportsBoardTargets> {
  const { targets } = await client.request<{ targets: ReportsBoardTargets }>(`${base(workspaceId)}/targets`);
  return targets;
}

/** Needs workspace.manage. A metric left out keeps its target; null takes it away. */
export async function reportsBoardSetTargets(
  client: ApiClient,
  workspaceId: string,
  change: Partial<Record<ReportsBoardTargetMetric, number | null>>
): Promise<ReportsBoardTargets> {
  const { targets } = await client.request<{ targets: ReportsBoardTargets }>(`${base(workspaceId)}/targets`, { method: "PUT", body: change });
  return targets;
}

/** How to read a column of a list report: money in minor units, `rate` a percentage, `hours` and `days` with a fraction. */
export type ReportsBoardColumnType =
  | "bucket" | "count" | "customer" | "date" | "days" | "decimal" | "hour" | "hours" | "money" | "ms" | "path"
  | "order" | "place" | "product" | "provider" | "rate" | "score" | "text" | "word";
/** A cell by its column's key; `orderId`, `customerId` and `productId` are what a name opens. */
export type ReportsBoardListRow = Record<string, string | number | null>;

export interface ReportsBoardList {
  name: string;
  /** A balance of today, whatever dates are asked for. */
  now: boolean;
  range: ReportsRange;
  unit: ReportsUnit;
  currency: string;
  columns: Array<{ key: string; type: ReportsBoardColumnType }>;
  rows: ReportsBoardListRow[];
  /** The whole period of a report over time; null for the others. */
  totals: ReportsBoardListRow | null;
  limit: number;
}

/** One of the reports that are a list of their own. 403 without the permission it asks for beside analytics.view. */
export async function reportsBoardList(client: ApiClient, workspaceId: string, name: string, params: { from: string; to: string }): Promise<ReportsBoardList> {
  const { report } = await client.request<{ report: ReportsBoardList }>(`${base(workspaceId)}/list/${name}${query(params)}`);
  return report;
}

/** The reports the caller pinned, in order. The ids are the dashboard's own. */
export async function reportsBoardGetPins(client: ApiClient, workspaceId: string): Promise<string[]> {
  return (await client.request<{ pins: string[] }>(`${base(workspaceId)}/pins`)).pins;
}

export async function reportsBoardSetPins(client: ApiClient, workspaceId: string, pins: string[]): Promise<string[]> {
  return (await client.request<{ pins: string[] }>(`${base(workspaceId)}/pins`, { method: "PUT", body: { pins } })).pins;
}
