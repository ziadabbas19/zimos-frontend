import type { ReportsBoardDimension, ReportsSeriesPoint, ReportsUnit } from "@store-builder/api-client";
import type { ComparePoint } from "@/components/charts";
import { formatCount } from "@/lib/analytics";
import { formatMoney } from "@/lib/format";
import { formatBucket, formatCompactMoney } from "@/lib/reportRange";
import { changePercent, formatRate } from "../reports/parts";
import { dateFormat } from "@/lib/dates";

/** The numbers of the board and the explorer, and which ways of splitting know them. No drawing in this file. */
export type BoardMetric =
  | "totalSales"
  | "netSales"
  | "grossSales"
  | "discounts"
  | "deliveredSales"
  | "orders"
  | "ordersFulfilled"
  | "averageOrderValue"
  | "sessions"
  | "conversionRate"
  | "units"
  | "deliveryRate"
  | "returnRate"
  | "returningCustomerRate";

const MONEY = new Set(["totalSales", "grossSales", "netSales", "discounts", "deliveredSales", "averageOrderValue"]);
const isRate = (metric: string) => metric.endsWith("Rate");
/** Up is bad news. */
export const isInverted = (metric: string) => metric === "returnRate" || metric === "cancelledSales" || metric === "returnedSales" || metric === "refunds" || metric === "abandonedCheckouts";

export function formatMetric(metric: string, value: number | null | undefined, currency: string): string {
  if (isRate(metric)) return formatRate(value);
  if (value === null || value === undefined) return "—";
  return MONEY.has(metric) ? formatMoney(value, currency) : formatCount(value);
}

export function formatMetricAxis(metric: string, value: number): string {
  if (isRate(metric)) return formatRate(value);
  return MONEY.has(metric) ? formatCompactMoney(value) : formatCount(value);
}

export type ExploreBy = "time" | ReportsBoardDimension;
const VISIT: BoardMetric[] = ["sessions", "totalSales", "orders", "averageOrderValue", "conversionRate"];
const ORDER: BoardMetric[] = ["totalSales", "netSales", "orders", "averageOrderValue", "grossSales", "discounts", "units", "deliveredSales", "deliveryRate", "returnRate"];

/** The numbers each split knows (backend: board/dimensions.js); the first is the one it opens with. */
export const METRICS_BY: Record<ExploreBy, BoardMetric[]> = {
  time: ["totalSales", "netSales", "orders", "averageOrderValue", "sessions", "conversionRate", "grossSales", "deliveredSales", "ordersFulfilled", "returningCustomerRate"],
  channel: ORDER,
  product: ORDER,
  governorate: ORDER,
  payment: ORDER,
  carrier: ORDER,
  // An order's stage already says whether it was delivered or came back.
  stage: ORDER.filter((metric) => metric !== "deliveryRate" && metric !== "returnRate"),
  device: VISIT,
  location: VISIT,
  landing: VISIT,
  referrer: VISIT,
  source: VISIT,
  social: VISIT,
};
export const EXPLORE_BY = Object.keys(METRICS_BY) as ExploreBy[];

export function numberOf(row: object | null | undefined, metric: BoardMetric): number | null {
  // The API's rows call total sales `sales`.
  const value = (row as Record<string, unknown> | null | undefined)?.[metric === "totalSales" ? "sales" : metric];
  return typeof value === "number" ? value : null;
}

const hourName = (bucket: string) => dateFormat({ hour: "numeric", timeZone: "UTC" }).format(new Date(`${bucket}:00Z`));

/** The series as a chart's points, each beside the same place of the comparison period. */
export function seriesPoints(
  report: { series: ReportsSeriesPoint[]; previousSeries: ReportsSeriesPoint[] | null; unit: ReportsUnit },
  metric: BoardMetric
): ComparePoint[] {
  // Hours of one day need no date on each; the legend says which day.
  const oneDay = report.unit === "hour" && new Set(report.series.map((row) => row.bucket.slice(0, 10))).size === 1;
  const name = (bucket: string) => (oneDay ? hourName(bucket) : formatBucket(bucket, report.unit));
  return report.series.map((row, index) => {
    const before = report.previousSeries?.[index];
    return {
      label: name(row.bucket),
      value: numberOf(row, metric) ?? 0,
      previous: before ? (numberOf(before, metric) ?? 0) : null,
      previousLabel: before ? name(before.bucket) : undefined,
    };
  });
}

export const changeOf = (row: { previous: object | null }, metric: BoardMetric) => changePercent(numberOf(row, metric), numberOf(row.previous, metric));

// The currency too (lib/reportCurrencies): a report opened from another reads in the same one.
const RANGE_KEYS = ["range", "from", "to", "compare", "compareFrom", "compareTo", "currency"];

/** A link to another report that keeps the dates on screen. */
export function withRange(to: string, params: URLSearchParams): string {
  const [path, own] = to.split("?");
  const next = new URLSearchParams(own);
  for (const key of RANGE_KEYS) {
    const value = params.get(key);
    if (value && !next.has(key)) next.set(key, value);
  }
  const text = next.toString();
  return text ? `${path}?${text}` : path;
}

export const EXPLORE_PATH = "/analytics/explore";
export const exploreLink = (metric: BoardMetric, by: ExploreBy) => `${EXPLORE_PATH}?metric=${metric}&by=${by}`;
