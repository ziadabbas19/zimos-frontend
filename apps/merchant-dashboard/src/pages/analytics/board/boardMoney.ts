import type { ReportsBoardList, ReportsBoardMoney, ReportsBoardTargets } from "@store-builder/api-client";

/**
 * The amounts of a report read in another currency. An order holds no exchange
 * rate, so nothing here is what was charged: every amount of the page is
 * divided by one rate (the store's currency per unit): the store's own for the
 * currency the address names (lib/reportCurrencies), or the one this member
 * wrote while the store keeps no rates. Counts and percentages never are.
 */
const MONEY_KEYS = new Set([
  "sales", "totalSales", "grossSales", "netSales", "deliveredSales", "discounts", "cancelledSales", "returnedSales", "refunds", "shipping", "taxes", "otherCharges",
  "averageOrderValue", "newCustomerSales", "returningCustomerSales", "abandonedValue",
  "openAmount", "disputedAmount", "averageSale",
]);

/** Those with two decimals, like the store's own: the reports count in hundredths. */
export const READING_CURRENCIES = ["USD", "EUR", "GBP", "SAR", "AED", "QAR", "EGP", "TRY", "MAD"] as const;

const convert = (value: number, rate: number) => Math.round(value / rate);

function walk(value: unknown, rate: number, isMoney: boolean): unknown {
  if (typeof value === "number") return isMoney ? convert(value, rate) : value;
  if (Array.isArray(value)) return value.map((item) => walk(item, rate, false));
  if (value === null || typeof value !== "object") return value;
  // Under an amount's name sit its value and the comparison's: { value, previous }.
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item, rate, isMoney || MONEY_KEYS.has(key))]));
}

/** `report` in the member's currency, or itself when they read in the store's. */
export function inCurrency<T extends { currency: string }>(report: T, money: ReportsBoardMoney | null | undefined): T {
  if (!money || money.currency === report.currency) return report;
  return { ...(walk(report, money.rate, false) as T), currency: money.currency };
}

/** The month's targets as they are shown; the dialog that sets them keeps the store's own. */
export function targetsInCurrency(targets: ReportsBoardTargets, money: ReportsBoardMoney | null | undefined): ReportsBoardTargets {
  if (!money || money.currency === targets.currency) return targets;
  return {
    ...targets,
    currency: money.currency,
    targets: targets.targets.map((row) => (MONEY_KEYS.has(row.metric) ? { ...row, target: convert(row.target, money.rate), current: convert(row.current, money.rate) } : row)),
  };
}

/** The same for a list report, whose columns say which of them are amounts. */
export function listInCurrency(report: ReportsBoardList, money: ReportsBoardMoney | null | undefined): ReportsBoardList {
  if (!money || money.currency === report.currency) return report;
  const keys = new Set(report.columns.filter((column) => column.type === "money").map((column) => column.key));
  const row = (value: ReportsBoardList["rows"][number]) =>
    Object.fromEntries(Object.entries(value).map(([key, cell]) => [key, keys.has(key) && typeof cell === "number" ? convert(cell, money.rate) : cell]));
  return { ...report, currency: money.currency, rows: report.rows.map(row), totals: report.totals && row(report.totals) };
}
