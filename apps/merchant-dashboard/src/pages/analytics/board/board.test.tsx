import { describe, expect, it, beforeEach, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { ReportsBoard, ReportsBoardLayout, ReportsBoardTargets, ReportsSales, ReportsSeriesPoint } from "@store-builder/api-client";
import { forgetAnalyticsBoard } from "@/lib/analyticsBoard";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ReportsPage } from "../reports/ReportsPage";
import { METRICS_BY, seriesPoints, withRange } from "./boardMetrics";
import { BOARD_CATALOG, cardsOf } from "./cardCatalog";
import { ExplorePage } from "./ExplorePage";

vi.mock("@/lib/features", async (original) => ({
  ...(await original<typeof import("@/lib/features")>()),
  ANALYTICS_BOARD_ENABLED: true,
  PAYMENT_DISPUTES_ENABLED: true,
  POS_ENABLED: true,
}));

/**
 * The backend's list (analytics/board/boardCards.js), in its order. The two
 * live in two repositories, so it is written out: a card added on one side only
 * fails here, or is refused by the server's own validation.
 */
const SERVER_IDS = [
  "kpi_gross_sales", "kpi_returning_rate", "kpi_orders_fulfilled", "kpi_orders", "kpi_delivered_sales", "kpi_confirmation_rate",
  "kpi_delivery_rate", "kpi_return_rate", "kpi_total_sales", "kpi_net_sales", "kpi_average_order_value", "kpi_sessions",
  "kpi_conversion_rate", "kpi_units_sold", "kpi_new_customers", "kpi_abandoned_checkouts", "sales_over_time", "sales_breakdown",
  "sales_by_channel", "average_order_value_over_time", "sales_by_product", "sessions_over_time", "conversion_over_time",
  "conversion_breakdown", "sessions_by_device", "sessions_by_location", "sales_by_social", "customer_cohorts", "sessions_by_landing",
  "sessions_by_social", "sales_by_referrer", "sessions_by_referrer", "marketing_channels", "sales_by_governorate", "sell_through",
  "sales_by_payment", "new_and_returning", "orders_heatmap", "lost_orders",
  "payment_disputes", "pos_sales",
];

const point = (bucket: string, sales: number): ReportsSeriesPoint =>
  fake({ bucket, sales, grossSales: sales, deliveredSales: 0, orders: 1, ordersFulfilled: 0, sessions: 10, averageOrderValue: sales, conversionRate: 10, returningCustomerRate: null });

const KPIS: Record<string, [number | null, number | null]> = {
  grossSales: [100_000, 50_000],
  discounts: [10_000, 5_000],
  shipping: [5_000, 5_000],
  taxes: [0, 0],
  otherCharges: [0, 0],
  totalSales: [95_000, 50_000],
  cancelledSales: [20_000, 0],
  returnedSales: [5_000, 0],
  refunds: [0, 0],
  netSales: [70_000, 50_000],
  returnRate: [10, 20],
};

const RANGE = { from: "2026-12-01T00:00:00.000Z", to: "2026-12-03T00:00:00.000Z", timeZone: "Africa/Cairo" };
const BEFORE = { from: "2026-11-29T00:00:00.000Z", to: "2026-12-01T00:00:00.000Z" };

const sales = fake<ReportsSales>({
  range: RANGE,
  previousRange: BEFORE,
  compare: "previous",
  unit: "day",
  currency: "EGP",
  kpis: new Proxy({}, { get: (_t, key: string) => ({ value: KPIS[key]?.[0] ?? 0, previous: KPIS[key]?.[1] ?? 0 }) }),
  series: [point("2026-12-01T00:00", 40_000), point("2026-12-02T00:00", 55_000)],
  previousSeries: [point("2026-11-29T00:00", 20_000), point("2026-11-30T00:00", 30_000)],
  funnel: [],
  channels: [],
  devices: [],
  paymentMethods: [],
  heatmap: [],
});

const visit = (key: string, sessions: number) => ({ key, sessions, orders: 1, sales: 1000, averageOrderValue: 1000, conversionRate: 5, previous: null });

const board = fake<ReportsBoard>({
  range: RANGE,
  previousRange: BEFORE,
  compare: "previous",
  currency: "EGP",
  refreshedAt: "2026-12-02T12:00:00.000Z",
  visits: { device: [visit("mobile", 40)], location: [], landing: [visit("/", 12)], referrer: [], social: [visit("ig", 7)] },
  orders: { channel: [], product: [], governorate: [] },
  cohorts: { cohorts: [], all: { size: 0, retention: [] } },
  sellThrough: [],
});

const layoutOf = (cards: string[], customized = true): ReportsBoardLayout => ({ customized, cards, defaults: SERVER_IDS, available: SERVER_IDS });
const targetsOf = (list: ReportsBoardTargets["targets"]): ReportsBoardTargets => ({
  month: "2026-12",
  day: 21,
  days: 31,
  currency: "EGP",
  metrics: ["totalSales", "deliveredSales", "orders", "sessions"],
  targets: list,
});

const CARDS = ["kpi_gross_sales", "kpi_return_rate", "sales_breakdown", "sessions_by_social", "sessions_by_landing"];
function serve(routes: Record<string, unknown> = {}) {
  return fakeBackend({
    "GET /analytics/reports/sales": { report: sales },
    "GET /analytics/reports/board": { report: board },
    "GET /analytics/reports/board-layout": { layout: layoutOf(CARDS) },
    "GET /analytics/reports/targets": { targets: targetsOf([]) },
    ...routes,
  });
}
const cardNamed = (id: string) => document.querySelector<HTMLElement>(`[data-card="${id}"]`)!;

beforeEach(() => {
  forgetAnalyticsBoard();
  localStorage.removeItem("zimos.analytics.moreTools");
});

describe("the catalogue", () => {
  it("names exactly the cards the server takes, in its order", () => {
    expect(BOARD_CATALOG.map((def) => def.id)).toEqual(SERVER_IDS);
  });

  it("leaves out a card this build does not know", () => {
    expect(cardsOf(["kpi_orders", "from_the_future"]).map((def) => def.id)).toEqual(["kpi_orders"]);
  });

  it("links only to reports the explorer can draw", () => {
    for (const { to } of BOARD_CATALOG) {
      if (!to?.startsWith("/analytics/explore")) continue;
      const params = new URLSearchParams(to.split("?")[1]);
      expect(METRICS_BY[params.get("by") as "time"]).toContain(params.get("metric"));
    }
  });
});

describe("the numbers behind a chart", () => {
  it("names the hours of one day without its date, and keeps the date over several days", () => {
    const hours = { unit: "hour" as const, series: [point("2026-12-01T09:00", 1), point("2026-12-01T10:00", 1)], previousSeries: null };
    expect(seriesPoints(hours, "totalSales")[0].label).not.toMatch(/Dec/);
    const night = { ...hours, series: [point("2026-12-01T23:00", 1), point("2026-12-02T00:00", 1)] };
    expect(seriesPoints(night, "totalSales")[0].label).toMatch(/Dec/);
  });

  it("carries the dates on screen into a link, but not the link's own keys", () => {
    const params = new URLSearchParams("range=7d&compare=year&tab=products");
    expect(withRange("/analytics?tab=customers", params)).toBe("/analytics?tab=customers&range=7d&compare=year");
  });
});

describe("the board", () => {
  it("draws the member's own cards, each against the period before", async () => {
    const calls = serve();
    renderWithProviders(<ReportsPage />, { route: "/analytics?compare=year" });
    const gross = await screen.findByRole("link", { name: /Gross sales.+/ });
    expect(gross).toHaveTextContent("1,000");
    expect(gross).toHaveTextContent(/100/); // twice the period before
    expect(gross).toHaveAttribute("href", "/analytics/explore?metric=grossSales&by=time&compare=year");
    expect(callsTo(calls, "GET", "/analytics/reports/board")[0].path).toContain("compare=year");
    await waitFor(() => expect(document.querySelectorAll("[data-card]")).toHaveLength(3));
    expect(within(cardNamed("sessions_by_social")).getByText("Instagram")).toBeInTheDocument();
    expect(within(cardNamed("sessions_by_landing")).getByText("Home page")).toBeInTheDocument();
  });

  it("reads the numbers again from the refresh button, on a range that has already ended too", async () => {
    const calls = serve();
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics?range=custom&from=2026-11-01&to=2026-11-10" });
    await screen.findByRole("link", { name: /Gross sales.+/ });
    const before = callsTo(calls, "GET", "/analytics/reports/board").length;
    await user.click(screen.getByRole("button", { name: /Refresh the numbers/ }));
    await waitFor(() => expect(callsTo(calls, "GET", "/analytics/reports/board").length).toBeGreaterThan(before));
  });

  it("shows a charge no line explains only when there is one", async () => {
    serve();
    renderWithProviders(<ReportsPage />, { route: "/analytics" });
    await screen.findByRole("link", { name: /Gross sales.+/ });
    const lines = within(cardNamed("sales_breakdown")).getAllByRole("term").map((term) => term.textContent);
    expect(lines).toEqual(["Gross sales", "Discounts", "Shipping charged", "Taxes", "Total sales", "Cancelled orders", "Returned orders", "Refunds", "Net sales"]);
    const amounts = within(cardNamed("sales_breakdown")).getAllByRole("definition").map((amount) => amount.textContent);
    // What is taken off total sales carries its minus.
    expect(amounts[5]).toMatch(/^−.*200/);
    expect(amounts[8]).toMatch(/700/);
    expect(within(cardNamed("sales_breakdown")).getByRole("link", { name: "Discounts" })).toHaveAttribute("href", "/analytics/explore?metric=discounts&by=product");
  });

  it("saves a rearranged board for this member", async () => {
    const calls = serve({ "PUT /analytics/reports/board-layout": { layout: layoutOf(CARDS.slice(1)) } });
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics" });
    await screen.findByRole("link", { name: /Gross sales.+/ });
    await user.click(screen.getByRole("button", { name: "Customize" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(dialog.querySelector<HTMLElement>("[data-shortcut-hide=kpi_gross_sales]")!);
    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(callsTo(calls, "PUT", "/analytics/reports/board-layout")[0]?.body).toEqual({ cards: CARDS.slice(1), sizes: {}, sections: {} }));
    await waitFor(() => expect(screen.queryByRole("link", { name: /Gross sales.+/ })).not.toBeInTheDocument());
    // Many presses in a dialog: more than the default 5 seconds on a busy machine.
  }, 60_000);

  it("still opens when the targets cannot be read", async () => {
    serve({ "GET /analytics/reports/targets": new Error("down") });
    renderWithProviders(<ReportsPage />, { route: "/analytics" });
    expect(await screen.findByRole("link", { name: /Gross sales.+/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Targets" })).not.toBeInTheDocument();
  });

  it("shows a first look only the way to every report and Customize; the other tools open on one press and stay open", async () => {
    serve();
    const { user, unmount } = renderWithProviders(<ReportsPage />, { route: "/analytics" });
    expect(await screen.findByRole("button", { name: "All reports" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Customize" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Full screen" })).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Auto-refresh" })).not.toBeInTheDocument();
    const more = screen.getByRole("button", { name: "More tools" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    await user.click(more);
    expect(screen.getByRole("button", { name: "Fewer tools" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Full screen" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Auto-refresh" })).toBeInTheDocument();
    // The next visit finds them as this member left them.
    unmount();
    renderWithProviders(<ReportsPage />, { route: "/analytics" });
    expect(await screen.findByRole("button", { name: "Full screen" })).toBeInTheDocument();
  });

  it("fills the window even where the browser refuses full screen, dialogs over it, and Escape leaves", async () => {
    serve();
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics" });
    await user.click(await screen.findByRole("button", { name: "More tools" }));
    await user.click(await screen.findByRole("button", { name: "Full screen" }));
    const view = document.querySelector("[data-slot=analytics-board]")!;
    expect(view).toHaveClass("fixed");
    await user.click(await screen.findByRole("button", { name: "Customize" }));
    expect(view.contains(await screen.findByRole("dialog"))).toBe(false);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Leave full screen" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(await screen.findByRole("button", { name: "Full screen" })).toBeInTheDocument();
  });

  it("is in Arabic too", async () => {
    serve();
    renderWithProviders(<ReportsPage />, { route: "/analytics", locale: "ar" });
    expect(await screen.findByRole("link", { name: /المبيعات قبل الخصم.+/ })).toBeInTheDocument();
    expect(screen.getByText("الصفحة الرئيسية")).toBeInTheDocument();
  });
});

describe("the targets", () => {
  it("says which are reached, on track and behind at this day of the month", async () => {
    const calls = serve({
      "GET /analytics/reports/targets": {
        targets: targetsOf([
          { metric: "totalSales", target: 100_000, current: 100_000 },
          { metric: "orders", target: 100, current: 70 },
          { metric: "sessions", target: 100, current: 10 },
        ]),
      },
    });
    renderWithProviders(<ReportsPage />, { route: "/analytics" });
    expect(await screen.findByText("Target reached")).toBeInTheDocument();
    expect(screen.getByText("On track")).toBeInTheDocument();
    expect(screen.getByText("Behind")).toBeInTheDocument();
    // One read: the first board arriving asks for them no second time.
    expect(await screen.findByRole("link", { name: /Gross sales.+/ })).toBeInTheDocument();
    expect(callsTo(calls, "GET", "/analytics/reports/targets")).toHaveLength(1);
  });

  it("sends money in minor units and an empty box as no target, and refuses zero", async () => {
    const calls = serve({ "PUT /analytics/reports/targets": { targets: targetsOf([]) } });
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics" });
    await user.click(await screen.findByRole("button", { name: "More tools" }));
    await user.click(await screen.findByRole("button", { name: "Targets" }));
    const dialog = await screen.findByRole("dialog");
    const [money, , orders] = within(dialog).getAllByRole("textbox");
    await user.type(money, "1500");
    await user.type(orders, "0");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(callsTo(calls, "PUT", "/targets")).toHaveLength(0);
    await user.clear(orders);
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(callsTo(calls, "PUT", "/targets")[0]?.body).toEqual({ totalSales: 150_000, deliveredSales: null, orders: null, sessions: null })
    );
  });
});

describe("the explorer", () => {
  const open = (query: string) => renderWithProviders(<ExplorePage />, { route: `/analytics/explore${query}` });

  it("lists every report when none is picked, and finds one by its name", async () => {
    serve();
    const { user } = open("?range=7d");
    expect(screen.getByRole("link", { name: /Sessions by device/ })).toHaveAttribute("href", "/analytics/explore?metric=sessions&by=device&range=7d");
    await user.type(screen.getByRole("searchbox"), "governorate");
    expect(screen.queryByRole("link", { name: /Sessions by device/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Total sales by governorate/ })).toBeInTheDocument();
  });

  it("opens a split with its first number when the address asks for one it does not know", async () => {
    const calls = serve({
      "GET /analytics/reports/explore": {
        report: { range: RANGE, previousRange: null, compare: "none", currency: "EGP", unit: "day", by: "device", rows: [visit("mobile", 40)] },
      },
    });
    open("?metric=deliveryRate&by=device");
    expect(await screen.findByRole("heading", { level: 1, name: "Sessions by Device" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText("Mobile").length).toBeGreaterThan(0));
    expect(callsTo(calls, "GET", "/analytics/reports/explore")[0].path).toContain("by=device");
  });
});
