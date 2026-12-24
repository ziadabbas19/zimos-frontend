import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { ExchangeRates, ReportsBoard, ReportsBoardLayout, ReportsBoardList, ReportsSales, ReportsSeriesPoint } from "@store-builder/api-client";
import { forgetAnalyticsBoard } from "@/lib/analyticsBoard";
import { forgetExchangeRates } from "@/lib/reportCurrencies";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ReportsPage } from "../reports/ReportsPage";
import { withRange } from "./boardMetrics";
import { inCurrency, listInCurrency } from "./boardMoney";
import { BOARD_CATALOG } from "./cardCatalog";
import { ListReportPage } from "./ListReportPage";

vi.mock("@/lib/features", async (original) => ({
  ...(await original<typeof import("@/lib/features")>()),
  ANALYTICS_BOARD_ENABLED: true,
  REPORT_CURRENCIES_ENABLED: true,
}));

const RANGE = { from: "2026-12-01T00:00:00.000Z", to: "2026-12-03T00:00:00.000Z", timeZone: "Africa/Cairo" };
const point = (bucket: string, sales: number): ReportsSeriesPoint =>
  fake({ bucket, sales, grossSales: sales, deliveredSales: 0, orders: 1, ordersFulfilled: 0, sessions: 10, averageOrderValue: sales, conversionRate: 10, returningCustomerRate: null });
const KPIS = [
  "totalSales", "orders", "averageOrderValue", "sessions", "conversionRate", "grossSales", "discounts", "refunds", "netSales", "shipping", "taxes",
  "otherCharges", "ordersFulfilled", "deliveredSales", "returningCustomerRate",
];
const sales = fake<ReportsSales>({
  range: RANGE,
  previousRange: null,
  compare: "none",
  unit: "day",
  currency: "EGP",
  kpis: Object.fromEntries(KPIS.map((key) => [key, { value: 95_000, previous: null }])),
  series: [point("2026-12-01T00:00", 40_000), point("2026-12-02T00:00", 55_000)],
  previousSeries: null,
  funnel: [],
  channels: [],
  devices: [],
  paymentMethods: [],
  heatmap: [],
});
const board = fake<ReportsBoard>({
  range: RANGE,
  previousRange: null,
  compare: "none",
  currency: "EGP",
  refreshedAt: "2026-12-02T12:00:00.000Z",
  visits: { device: [], location: [], landing: [], referrer: [], social: [] },
  orders: { channel: [], product: [], governorate: [] },
  cohorts: { cohorts: [], all: { size: 0, retention: [] } },
  sellThrough: [],
});
const layout: ReportsBoardLayout = {
  customized: true,
  cards: ["kpi_gross_sales", "kpi_orders", "kpi_returning_rate"],
  defaults: ["kpi_gross_sales"],
  available: BOARD_CATALOG.map((def) => def.id),
  max: 100,
  sizes: {},
  sections: {},
  // A member's own rate from before: the store's rates take its place.
  money: { currency: "EUR", rate: 60 },
  insights: false,
};
// This year's 3 December, so the line names no year.
const SET_AT = `${new Date().getFullYear()}-12-03T10:00:00.000Z`;
const RATES: ExchangeRates = { base: "EGP", rates: [{ currency: "USD", rate: 50, setAt: SET_AT, setBy: { id: "u1", name: "Mona" } }] };

function serve(routes: Record<string, unknown> = {}) {
  return fakeBackend({
    "GET /analytics/reports/sales": { report: sales },
    "GET /analytics/reports/board": { report: board },
    "GET /analytics/reports/board-layout": { layout },
    "GET /analytics/reports/targets": { targets: { month: "2026-12", day: 21, days: 31, currency: "EGP", metrics: [], targets: [] } },
    "GET /analytics/reports/annotations": { categories: [], annotations: [], events: [] },
    "GET /exchange-rates": RATES,
    ...routes,
  });
}
const location = () => screen.getByTestId("location").textContent ?? "";
const grossSales = () => screen.getByRole("link", { name: /Gross sales.+/ });

beforeEach(() => {
  localStorage.clear();
  forgetAnalyticsBoard();
  // A member who opened the board's other tools, where these live (BoardTab).
  localStorage.setItem("zimos.analytics.moreTools", "1");
  forgetExchangeRates();
});

describe("reading the reports at the store's rate", () => {
  it("divides and rounds the amounts only: counts and percentages stay", () => {
    const report = {
      currency: "EGP",
      kpis: { totalSales: { value: 12_345, previous: 125 }, orders: { value: 7, previous: 6 }, conversionRate: { value: 2.5, previous: 3 }, returningCustomerRate: { value: 40, previous: null } },
    };
    expect(inCurrency(report, { currency: "USD", rate: 50 })).toEqual({
      currency: "USD",
      // 246.9 and 2.5 hundredths of a dollar, to the nearest hundredth.
      kpis: { totalSales: { value: 247, previous: 3 }, orders: { value: 7, previous: 6 }, conversionRate: { value: 2.5, previous: 3 }, returningCustomerRate: { value: 40, previous: null } },
    });
    const list = fake<ReportsBoardList>({
      currency: "EGP",
      columns: [{ key: "sales", type: "money" }, { key: "margin", type: "rate" }, { key: "units", type: "count" }],
      rows: [{ sales: 3.6725e4, margin: 35, units: 5 }],
      totals: { sales: 99, margin: 12, units: 9 },
    });
    const read = listInCurrency(list, { currency: "SAR", rate: 13.3 });
    expect(read.rows).toEqual([{ sales: 2761, margin: 35, units: 5 }]);
    expect(read.totals).toEqual({ sales: 7, margin: 12, units: 9 });
  });

  it("shows the address's currency with the rate it used, and the store's own when asked", async () => {
    const calls = serve();
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics?currency=USD" });
    await waitFor(() => expect(grossSales()).toHaveTextContent("$19"));
    expect(screen.getByText(/At 1 USD = 50\.00 EGP, your rate from Dec 3$/)).toBeInTheDocument();
    // Orders are a count, the returning rate a percentage: neither moves.
    expect(screen.getByRole("link", { name: /^Orders/ })).toHaveTextContent("95,000");
    expect(screen.getByRole("link", { name: /Returning customer rate/ })).toHaveTextContent("%");
    // The member's own rate of before is not offered beside the store's.
    expect(screen.queryByRole("button", { name: "Currency" })).not.toBeInTheDocument();

    const pick = screen.getByRole("combobox", { name: "Currency" });
    expect(within(pick).getAllByRole("option").map((option) => option.textContent)).toEqual(["EGP (the store's)", "USD"]);
    await user.selectOptions(pick, "");
    await waitFor(() => expect(grossSales()).toHaveTextContent("950"));
    expect(grossSales()).not.toHaveTextContent("$");
    expect(location()).not.toContain("currency=");
    expect(document.querySelector("[data-slot=rate-line]")).toBeNull();

    await user.selectOptions(pick, "USD");
    await waitFor(() => expect(location()).toContain("currency=USD"));
    // Another currency is another reading of the same numbers, and the rates are asked once.
    expect(callsTo(calls, "GET", "/analytics/reports/board")).toHaveLength(1);
    expect(callsTo(calls, "GET", "/exchange-rates")).toHaveLength(1);
    expect(callsTo(calls, "PUT", "/board-look")).toHaveLength(0);
  });

  it("reads in the store's currency when the address names a rate that was taken away", async () => {
    serve();
    renderWithProviders(<ReportsPage />, { route: "/analytics?currency=GBP" });
    const pick = await screen.findByRole("combobox", { name: "Currency" });
    await waitFor(() => expect(grossSales()).toHaveTextContent("950"));
    expect(grossSales()).not.toHaveTextContent("£");
    expect(pick).toHaveValue("");
    expect(document.querySelector("[data-slot=rate-line]")).toBeNull();
  });

  it("offers a manager the way to the rates while the store has none", async () => {
    serve({ "GET /exchange-rates": { base: "EGP", rates: [] } });
    renderWithProviders(<ReportsPage />, { route: "/analytics?currency=USD" });
    expect((await screen.findByText("Currencies")).closest("a")).toHaveAttribute("href", "/settings?tab=account-settings");
    await waitFor(() => expect(grossSales()).toHaveTextContent("950"));
  });

  it("keeps the currency on a list report and on the links between reports", async () => {
    const list = fake<ReportsBoardList>({
      name: "abc_products",
      now: false,
      range: RANGE,
      unit: "day",
      currency: "EGP",
      columns: [{ key: "name", type: "product" }, { key: "sales", type: "money" }, { key: "share", type: "rate" }],
      rows: [{ key: "p1", name: "Mug", sales: 500_000, share: 80 }],
      totals: null,
      limit: 500,
    });
    serve({ "GET /analytics/reports/list/abc_products": { report: list } });
    renderWithProviders(<ListReportPage />, { route: "/analytics/list/abc_products?currency=USD", path: "/analytics/list/:report" });
    expect(await screen.findByText(/At 1 USD = 50\.00 EGP/)).toBeInTheDocument();
    const table = await screen.findByRole("table");
    await waitFor(() => expect(within(table).getByText("$100")).toBeInTheDocument());
    expect(within(table).getByText(/80/)).toBeInTheDocument();
    expect(withRange("/analytics/explore", new URLSearchParams("range=7d&currency=USD"))).toBe("/analytics/explore?range=7d&currency=USD");
  });
});
