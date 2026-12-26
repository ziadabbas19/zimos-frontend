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
  netSales: number;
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
  /**
   * The disputes card (STORE_FEATURES payment_disputes; null while it is off, missing on an
   * older API): open today, and the disputed amount of the dates ÷ what was paid online in them.
   */
  disputes?: ReportsBoardDisputes | null;
  /** The till's card (STORE_FEATURES pos; null while it is off, missing on an older API): sales rung up at the till in the dates. */
  pos?: ReportsBoardPos | null;
}

export interface ReportsBoardPos {
  sales: number;
  orders: number;
  units: number;
  /** Null with no sale. */
  averageSale: number | null;
  previous: { sales: number; orders: number; units: number } | null;
}

export interface ReportsBoardDisputes {
  open: number;
  openAmount: number;
  opened: number;
  disputedAmount: number;
  paidOnline: number;
  /** A percentage; null with nothing paid online. */
  disputeRate: number | null;
  previous: { opened: number; disputedAmount: number; disputeRate: number | null } | null;
}

export interface ReportsBoardExplore extends Described {
  unit: ReportsUnit;
  by: ReportsBoardDimension;
  rows: Array<ReportsBoardVisitRow | ReportsBoardOrderRow>;
}

/** One, two or all three columns of the board. */
export type ReportsBoardCardSize = "small" | "wide" | "full";
/** The currency a member reads the amounts in; `rate` is how much of the store's one unit of it is worth. */
export interface ReportsBoardMoney {
  currency: string;
  rate: number;
}

/**
 * The member's own board (backend: board/boardCards.js): ids in order. Beside
 * the catalogue's cards, "report:<number>:<split>" and "list:<name>" are
 * reports kept as cards, and "section:<id>" a heading over the cards after it.
 * Everything from `max` on is missing on an API older than migration 759.
 */
export interface ReportsBoardLayout {
  customized: boolean;
  cards: string[];
  defaults: string[];
  /** The catalogue's cards. */
  available: string[];
  max?: number;
  /** Only the cards whose width was changed. */
  sizes?: Record<string, ReportsBoardCardSize>;
  /** The headings' names, by id. */
  sections?: Record<string, string>;
  money?: ReportsBoardMoney | null;
  insights?: boolean;
}

export type ReportsBoardAnnotationCategory = "marketing" | "discounts" | "products" | "website" | "fulfillment" | "operations" | "other";

export interface ReportsBoardAnnotationInput {
  title: string;
  description?: string | null;
  category: ReportsBoardAnnotationCategory;
  /** "2026-12-04", in the store's time. */
  startsOn: string;
  endsOn?: string | null;
}
/** A note on the store's timeline: everyone who reads the analytics sees it, and may change it. */
export interface ReportsBoardAnnotation extends ReportsBoardAnnotationInput {
  id: string;
}

export type ReportsBoardEventKind = "product_added" | "product_removed" | "site_published" | "theme_changed" | "discount_added" | "offer_added";
export interface ReportsBoardAnnotations {
  categories: ReportsBoardAnnotationCategory[];
  annotations: ReportsBoardAnnotation[];
  /** What the store itself did, by day: how many of each, never who or which. */
  events: Array<{ day: string; kind: ReportsBoardEventKind; count: number }>;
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

/** Replaces the board. 422 for an unknown id or a repeat. Widths and headings left out stay as they are. */
export async function reportsBoardSetLayout(
  client: ApiClient,
  workspaceId: string,
  body: Pick<ReportsBoardLayout, "cards" | "sizes" | "sections">
): Promise<ReportsBoardLayout> {
  const { layout } = await client.request<{ layout: ReportsBoardLayout }>(`${base(workspaceId)}/board-layout`, { method: "PUT", body });
  return layout;
}

/** How the board is read, apart from its cards. A key left out stays; `money: null` goes back to the store's currency. */
export async function reportsBoardSetLook(client: ApiClient, workspaceId: string, body: Pick<ReportsBoardLayout, "money" | "insights">): Promise<ReportsBoardLayout> {
  const { layout } = await client.request<{ layout: ReportsBoardLayout }>(`${base(workspaceId)}/board-look`, { method: "PUT", body });
  return layout;
}

/** The notes that touch these dates, and what changed in the store on them. */
export async function reportsBoardGetAnnotations(client: ApiClient, workspaceId: string, params: { from: string; to: string }): Promise<ReportsBoardAnnotations> {
  return client.request<ReportsBoardAnnotations>(`${base(workspaceId)}/annotations${query(params)}`);
}

export async function reportsBoardAddAnnotation(client: ApiClient, workspaceId: string, body: ReportsBoardAnnotationInput): Promise<ReportsBoardAnnotation> {
  return (await client.request<{ annotation: ReportsBoardAnnotation }>(`${base(workspaceId)}/annotations`, { method: "POST", body })).annotation;
}

/** Replaces the whole note. */
export async function reportsBoardUpdateAnnotation(client: ApiClient, workspaceId: string, id: string, body: ReportsBoardAnnotationInput): Promise<ReportsBoardAnnotation> {
  return (await client.request<{ annotation: ReportsBoardAnnotation }>(`${base(workspaceId)}/annotations/${id}`, { method: "PUT", body })).annotation;
}

export async function reportsBoardDeleteAnnotation(client: ApiClient, workspaceId: string, id: string): Promise<void> {
  await client.request<void>(`${base(workspaceId)}/annotations/${id}`, { method: "DELETE" });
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
