import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { ReportsBoard, ReportsBoardAnnotations, ReportsBoardLayout, ReportsBoardList, ReportsSales, ReportsSeriesPoint } from "@store-builder/api-client";
import { forgetAnalyticsBoard } from "@/lib/analyticsBoard";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ReportsPage } from "../reports/ReportsPage";
import { boardParts, reportCardId } from "./boardLayout";
import { inCurrency, listInCurrency } from "./boardMoney";
import { BOARD_CATALOG } from "./cardCatalog";
import { ExplorePage } from "./ExplorePage";
import { marksOf, withMarks } from "./timeline";

vi.mock("@/lib/features", async (original) => ({
  ...(await original<typeof import("@/lib/features")>()),
  ANALYTICS_BOARD_ENABLED: true,
}));

const point = (bucket: string, sales: number): ReportsSeriesPoint =>
  fake({ bucket, sales, grossSales: sales, deliveredSales: 0, orders: 1, ordersFulfilled: 0, sessions: 10, averageOrderValue: sales, conversionRate: 10, returningCustomerRate: null });
const RANGE = { from: "2026-12-01T00:00:00.000Z", to: "2026-12-03T00:00:00.000Z", timeZone: "Africa/Cairo" };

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
const carriers = { ...board, by: "carrier", unit: "day", rows: [{ key: "bosta", orders: 9, sales: 100, deliveryRate: 80, previous: null }] };

const layout = (part: Partial<ReportsBoardLayout> = {}): ReportsBoardLayout => ({
  customized: true,
  cards: ["kpi_gross_sales", "sales_over_time"],
  defaults: ["kpi_gross_sales"],
  available: BOARD_CATALOG.map((def) => def.id),
  max: 100,
  sizes: {},
  sections: {},
  money: null,
  insights: true,
  ...part,
});
const notes = (part: Partial<ReportsBoardAnnotations> = {}): ReportsBoardAnnotations => ({ categories: ["marketing", "other"], annotations: [], events: [], ...part });
const NOTE = { id: "n1", title: "Began the campaign", description: null, category: "marketing" as const, startsOn: "2026-12-02", endsOn: null };

function serve(part: Partial<ReportsBoardLayout> = {}, routes: Record<string, unknown> = {}) {
  return fakeBackend({
    "GET /analytics/reports/sales": { report: sales },
    "GET /analytics/reports/board": { report: board },
    "GET /analytics/reports/board-layout": { layout: layout(part) },
    "GET /analytics/reports/targets": { targets: { month: "2026-12", day: 21, days: 31, currency: "EGP", metrics: [], targets: [] } },
    "GET /analytics/reports/annotations": notes(),
    "GET /analytics/reports/explore": { report: carriers },
    ...routes,
  });
}
const cardNamed = (id: string) => document.querySelector<HTMLElement>(`[data-card="${id}"]`)!;

beforeEach(() => {
  localStorage.clear();
  forgetAnalyticsBoard();
  // A member who opened the board's other tools, where these live (BoardTab).
  localStorage.setItem("zimos.analytics.moreTools", "1");
});

describe("a stored board", () => {
  it("gathers the cards after a heading under it, and leaves out a report nobody can draw", () => {
    const parts = boardParts(
      ["kpi_orders", "section:a", "report:deliveryRate:carrier", "report:sessions:carrier", "report:nothing:time", "list:profit_by_order", "sales_over_time", "section:b"],
      { "section:a": "Shipping" },
      ["analytics.view"]
    );
    expect(parts.map((part) => [part.name, part.numbers.map((d) => d.id), part.cards.map((d) => d.id)])).toEqual([
      ["", ["kpi_orders"], []],
      // The profit report asks for a permission this member does not hold.
      ["Shipping", [], ["report:deliveryRate:carrier", "sales_over_time"]],
      ["", [], []],
    ]);
  });

  it("keeps a report under the card the catalogue has for it", () => {
    expect(reportCardId("sessions", "device")).toBe("sessions_by_device");
    expect(reportCardId("deliveryRate", "carrier")).toBe("report:deliveryRate:carrier");
  });
});

describe("the board's sections, widths and saved reports", () => {
  const CARDS = ["kpi_gross_sales", "section:a", "report:deliveryRate:carrier", "report:returnRate:carrier", "sales_over_time"];

  it("draws them, asks a split once for two cards, and folds a section on this device", async () => {
    const calls = serve({ cards: CARDS, sections: { "section:a": "Shipping" }, sizes: { sales_over_time: "full" } });
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics" });
    const heading = await screen.findByRole("button", { name: "Shipping" });
    expect(cardNamed("sales_over_time")).toHaveClass("lg:col-span-3");
    expect(await within(cardNamed("report:deliveryRate:carrier")).findByText(/Bosta/i)).toBeInTheDocument();
    expect(within(cardNamed("report:deliveryRate:carrier")).getByRole("link", { name: "Delivery rate by Shipping company" })).toHaveAttribute(
      "href",
      "/analytics/explore?metric=deliveryRate&by=carrier"
    );
    expect(callsTo(calls, "GET", "/analytics/reports/explore")).toHaveLength(1);
    await user.click(heading);
    expect(cardNamed("sales_over_time")).toBeNull();
    expect(localStorage.getItem("zimos.analytics.closedSections")).toContain("section:a");
  });

  it("adds a section, names it and widens a card in the editor", async () => {
    const calls = serve({}, { "PUT /analytics/reports/board-layout": { layout: layout() } });
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics" });
    await user.click(await screen.findByRole("button", { name: "Customize" }));
    const dialog = await screen.findByRole("dialog");
    await user.selectOptions(within(dialog).getByRole("combobox", { name: "Width of Total sales over time" }), "full");
    await user.click(within(dialog).getByRole("button", { name: "Add a section" }));
    const name = within(dialog).getByRole("textbox", { name: "Section name" });
    await user.clear(name);
    await user.type(name, "Ads");
    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(callsTo(calls, "PUT", "/board-layout")).toHaveLength(1));
    const body = callsTo(calls, "PUT", "/board-layout")[0].body as { cards: string[]; sizes: object; sections: Record<string, string> };
    const id = body.cards[2];
    expect(id).toMatch(/^section:[a-z0-9]{1,12}$/);
    expect(body).toEqual({ cards: ["kpi_gross_sales", "sales_over_time", id], sizes: { sales_over_time: "full" }, sections: { [id]: "Ads" } });
    // Many presses in a dialog: more than the default 5 seconds on a busy machine.
  }, 60_000);

  it("saves a width alone, the list untouched", async () => {
    const calls = serve({}, { "PUT /analytics/reports/board-layout": { layout: layout() } });
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics" });
    await user.click(await screen.findByRole("button", { name: "Customize" }));
    const dialog = await screen.findByRole("dialog");
    await user.selectOptions(within(dialog).getByRole("combobox", { name: "Width of Total sales over time" }), "small");
    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(callsTo(calls, "PUT", "/board-layout")[0]?.body).toMatchObject({ sizes: { sales_over_time: "small" } }));
    // Many presses in a dialog: more than the default 5 seconds on a busy machine.
  }, 60_000);

  it("puts the report on screen on the board", async () => {
    const calls = serve({}, {
      "GET /analytics/reports/pins": { pins: [] },
      "PUT /analytics/reports/board-layout": { layout: layout({ cards: ["kpi_gross_sales", "sales_over_time", "report:deliveryRate:carrier"] }) },
    });
    const { user } = renderWithProviders(<ExplorePage />, { route: "/analytics/explore?metric=deliveryRate&by=carrier" });
    await user.click(await screen.findByRole("button", { name: "Add to board" }));
    expect(callsTo(calls, "PUT", "/board-layout")[0].body).toEqual({ cards: ["kpi_gross_sales", "sales_over_time", "report:deliveryRate:carrier"] });
    expect(await screen.findByRole("button", { name: "On your board" })).toHaveAttribute("aria-pressed", "true");
  });

  it("draws a list report as a card", async () => {
    const list: ReportsBoardList = {
      name: "abc_products", now: false, range: RANGE, unit: "day", currency: "EGP", limit: 500, totals: null,
      columns: [{ key: "product", type: "product" }, { key: "sales", type: "money" }],
      rows: [{ productId: "p1", product: "Linen shirt", sales: 5000 }],
    };
    serve({ cards: ["list:abc_products"] }, { "GET /analytics/reports/list/abc_products": { report: list } });
    renderWithProviders(<ReportsPage />, { route: "/analytics" });
    expect(await screen.findByRole("link", { name: "Linen shirt" })).toHaveAttribute("href", "/catalog/p1");
    expect(screen.getByRole("link", { name: "ABC product analysis" })).toHaveAttribute("href", "/analytics/list/abc_products");
  });
});

describe("the insights under the board", () => {
  const INSIGHTS = { range: RANGE, currency: "EGP", insights: [{ key: "abandoned_uncontacted", tone: "warn", params: { count: 3, value: 50_000 } }] };

  it("stand after the numbers, and leave when hidden", async () => {
    const calls = serve({ money: { currency: "USD", rate: 50 } }, {
      "GET /analytics/reports/insights": { insights: INSIGHTS },
      "PUT /analytics/reports/board-look": { layout: layout({ insights: false }) },
    });
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics" });
    const insights = await screen.findByRole("region", { name: "What the numbers say" });
    const number = await screen.findByRole("link", { name: /Gross sales.+/ });
    expect(insights.compareDocumentPosition(number) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    // 500 pounds at 50 the dollar, in the words too.
    await waitFor(() => expect(insights).toHaveTextContent("$10"));
    await user.click(within(insights).getByRole("button", { name: "Hide" }));
    expect(callsTo(calls, "PUT", "/board-look")[0].body).toEqual({ insights: false });
    await waitFor(() => expect(screen.queryByRole("region", { name: "What the numbers say" })).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Insights" })).toBeInTheDocument();
  });
});

describe("the currency the amounts are read in", () => {
  it("divides the amounts and nothing else", () => {
    const report = { currency: "EGP", kpis: { totalSales: { value: 5000, previous: 2500 }, orders: { value: 7, previous: 6 } }, rows: [{ key: "a", sales: 100, sessions: 9, previous: { sales: 50, sessions: 4 } }] };
    expect(inCurrency(report, { currency: "USD", rate: 50 })).toEqual({
      currency: "USD",
      kpis: { totalSales: { value: 100, previous: 50 }, orders: { value: 7, previous: 6 } },
      rows: [{ key: "a", sales: 2, sessions: 9, previous: { sales: 1, sessions: 4 } }],
    });
    // The disputes' and the till's cards.
    const cards = { currency: "EGP", disputes: { open: 2, openAmount: 500, disputedAmount: 900 }, pos: { units: 3, averageSale: 100 } };
    expect(inCurrency(cards, { currency: "USD", rate: 50 })).toMatchObject({ disputes: { open: 2, openAmount: 10, disputedAmount: 18 }, pos: { units: 3, averageSale: 2 } });
    expect(inCurrency(report, null)).toBe(report);
    expect(inCurrency(report, { currency: "EGP", rate: 50 })).toBe(report);
    const list = fake<ReportsBoardList>({ currency: "EGP", columns: [{ key: "profit", type: "money" }, { key: "units", type: "count" }], rows: [{ profit: 500, units: 5 }, { profit: null, units: 1 }], totals: null });
    expect(listInCurrency(list, { currency: "USD", rate: 50 }).rows).toEqual([{ profit: 10, units: 5 }, { profit: null, units: 1 }]);
  });

  it("is picked with its rate, which must be above zero", async () => {
    const calls = serve({}, { "PUT /analytics/reports/board-look": { layout: layout({ money: { currency: "USD", rate: 50 } }) } });
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics" });
    expect(await screen.findByRole("link", { name: /Gross sales.+/ })).toHaveTextContent("950");
    await user.click(await screen.findByRole("button", { name: "Currency" }));
    const dialog = await screen.findByRole("dialog");
    await user.selectOptions(within(dialog).getByRole("combobox"), "USD");
    await user.type(within(dialog).getByRole("textbox"), "0");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(callsTo(calls, "PUT", "/board-look")).toHaveLength(0);
    await user.clear(within(dialog).getByRole("textbox"));
    await user.type(within(dialog).getByRole("textbox"), "50");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(callsTo(calls, "PUT", "/board-look")[0]?.body).toEqual({ money: { currency: "USD", rate: 50 } }));
    await waitFor(() => expect(screen.getByRole("link", { name: /Gross sales.+/ })).toHaveTextContent("$19"));
    // The numbers were already here: another currency asks for none of them again.
    expect(callsTo(calls, "GET", "/analytics/reports/board")).toHaveLength(1);
  });
});

describe("the notes under the charts", () => {
  const days = ["2026-11-30T00:00", "2026-12-07T00:00", "2026-12-14T00:00"];

  it("stand on the week that holds their day, on the first point for what began before, on the day's first hour", () => {
    const at = (unit: "week" | "hour", buckets: string[], day: string) => [...marksOf(buckets, unit, [{ day, text: "x" }]).keys()];
    expect(at("week", days, "2026-12-13")).toEqual([1]);
    expect(at("week", days, "2026-12-20")).toEqual([2]);
    expect(at("week", days, "2026-10-01")).toEqual([0]);
    expect(at("hour", ["2026-12-01T23:00", "2026-12-02T00:00", "2026-12-02T01:00"], "2026-12-02")).toEqual([1]);
    expect(marksOf([], "day", [{ day: "2026-12-01", text: "x" }]).size).toBe(0);
    const points = [{ label: "a", value: 1, previous: null }];
    expect(withMarks(points, ["2026-12-01T00:00"], "day", [])).toBe(points);
  });

  it("are on the charts over time, beside what changed in the store, and either can be hidden", async () => {
    serve({}, { "GET /analytics/reports/annotations": notes({ annotations: [NOTE], events: [{ day: "2026-12-01", kind: "product_added", count: 3 }] }) });
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics" });
    expect(await screen.findByRole("rowheader", { name: /: Began the campaign$/ })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: /: Product added \(3\)$/ })).toBeInTheDocument();
    expect(document.querySelectorAll("[data-slot=mark]")).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Notes" }));
    await user.click(await screen.findByRole("checkbox", { name: /what changed in the store/ }));
    expect(document.querySelectorAll("[data-slot=mark]")).toHaveLength(1);
  });

  it("are written, changed and deleted", async () => {
    const calls = serve({}, {
      "GET /analytics/reports/annotations": notes({ annotations: [NOTE] }),
      "POST /analytics/reports/annotations": { annotation: NOTE },
      "PUT /analytics/reports/annotations/n1": { annotation: NOTE },
      "DELETE /analytics/reports/annotations/n1": undefined,
    });
    const { user } = renderWithProviders(<ReportsPage />, { route: "/analytics" });
    await user.click(await screen.findByRole("button", { name: "Notes" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Add note" }));
    expect(within(dialog).getByText("Write what happened.")).toBeInTheDocument();
    await user.type(within(dialog).getByRole("textbox", { name: "What happened" }), "White Friday");
    await user.click(within(dialog).getByRole("button", { name: "Add note" }));
    await waitFor(() => expect(callsTo(calls, "POST", "/annotations")[0]?.body).toMatchObject({ title: "White Friday", category: "marketing", description: null, endsOn: null }));

    await user.click(within(dialog).getByRole("button", { name: "Edit Began the campaign" }));
    await user.type(within(dialog).getByRole("textbox", { name: "What happened" }), "!");
    await user.click(within(dialog).getByRole("button", { name: "Save note" }));
    await waitFor(() => expect(callsTo(calls, "PUT", "/annotations/n1")[0]?.body).toMatchObject({ title: "Began the campaign!", startsOn: "2026-12-02" }));

    await user.click(within(dialog).getByRole("button", { name: "Delete Began the campaign" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => expect(callsTo(calls, "DELETE", "/annotations/n1")).toHaveLength(1));
  });
});
