import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import type { ReportsBoardList } from "@store-builder/api-client";
import { forgetReportPins } from "@/lib/reportPins";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ExplorePage } from "./ExplorePage";
import { ListReportPage } from "./ListReportPage";
import { LIST_REPORTS } from "./listReports";
import { LIST_WORDS } from "./listWords";

vi.mock("@/lib/features", async (original) => ({
  ...(await original<typeof import("@/lib/features")>()),
  ANALYTICS_BOARD_ENABLED: true,
  STOCK_LOCATIONS_ENABLED: true,
  POS_ENABLED: true,
}));

/** The backend's reports (analytics/board/listReports.js): one named on one side only fails here. */
const SERVER_REPORTS = [
  "abc_products", "bought_together", "cancel_reasons", "carrier_speed", "channel_paths", "checkout_over_time", "customers_by_place",
  "deliveries_over_time", "discount_codes", "empty_searches", "gift_card_balance", "gift_cards_over_time", "items_by_source",
  "items_over_time", "new_customers_over_time", "one_time_customers", "order_times_over_time", "path_to_purchase", "payments_by_order",
  "payments_by_provider", "payments_over_time", "pos_sales_by_location", "pos_sales_by_staff", "profit_by_order", "profit_by_product", "profit_by_variant", "referrals",
  "refunds_over_time", "returned_products", "returning_customers", "reversals_over_time", "risk_levels", "risk_over_time",
  "sales_by_bundle", "sales_by_city", "sales_by_customer", "sales_by_kind", "sales_by_order", "sales_by_variant", "sales_by_weekday",
  "searches", "searches_over_time", "ship_time_by_hour", "speed_by_device", "speed_by_page", "speed_by_page_type", "speed_over_time",
  "stock_by_location", "stock_changes", "stock_cover", "stock_over_time", "store_credit_balance", "store_credit_changes", "transfers_over_time", "units_by_day", "visits_by_browser",
  "visits_by_campaign", "visits_over_time", "waybills_over_time",
];

const report = (part: Partial<ReportsBoardList>): ReportsBoardList => ({
  name: "stock_cover",
  now: false,
  range: { from: "2026-12-01T00:00:00.000Z", to: "2026-12-03T00:00:00.000Z", timeZone: "Africa/Cairo" },
  unit: "day",
  currency: "EGP",
  columns: [
    { key: "product", type: "product" },
    { key: "daysLeft", type: "days" },
    { key: "available", type: "count" },
  ],
  rows: [{ productId: "p1", product: "Linen shirt", daysLeft: 4.5, available: 9 }],
  totals: null,
  limit: 500,
  ...part,
});

const open = (name: string, answer: ReportsBoardList, locale: "en" | "ar" = "en") => {
  const calls = fakeBackend({ "GET /analytics/reports/pins": { pins: [] }, [`GET /analytics/reports/list/${name}`]: { report: answer } });
  return {
    calls,
    ...renderWithProviders(
      <Routes>
        <Route path="/analytics/list/:report" element={<ListReportPage />} />
        <Route path="/analytics/explore" element={<ExplorePage />} />
      </Routes>,
      { route: `/analytics/list/${name}?range=7d`, locale }
    ),
  };
};

beforeEach(() => forgetReportPins());

describe("the list reports", () => {
  it("names exactly the reports the server answers", () => {
    expect(LIST_REPORTS.map((def) => def.id).sort()).toEqual(SERVER_REPORTS);
  });

  it("has the same words in both languages", () => {
    expect(Object.keys(LIST_WORDS.ar)).toEqual(Object.keys(LIST_WORDS.en));
  });

  it("draws the columns the server answers with, and opens the product", async () => {
    const { calls } = open("stock_cover", report({}));
    const table = await screen.findByRole("table");
    expect(within(table).getByText("4.5 days")).toBeInTheDocument();
    expect(within(table).getByRole("link", { name: /Linen shirt/ })).toHaveAttribute("href", "/catalog/p1");
    expect(callsTo(calls, "GET", "/list/stock_cover")[0].path).toContain("from=");
  });

  it("heads a report over time with the period's own figure, not its days added up", async () => {
    open(
      "visits_over_time",
      report({
        name: "visits_over_time",
        columns: [
          { key: "bucket", type: "bucket" },
          { key: "visitors", type: "count" },
        ],
        rows: [
          { bucket: "2026-12-01T00:00", visitors: 5 },
          { bucket: "2026-12-02T00:00", visitors: 5 },
        ],
        totals: { visitors: 7 },
      })
    );
    await screen.findAllByRole("table");
    expect(document.querySelector("[data-slot=peak-card]")).toHaveTextContent("7");
  });

  it("says a value that is missing is missing, in Arabic too", async () => {
    open(
      "profit_by_product",
      report({
        name: "profit_by_product",
        columns: [
          { key: "product", type: "product" },
          { key: "profit", type: "money" },
        ],
        rows: [{ productId: "p1", product: "Linen shirt", profit: null }],
      }),
      "ar"
    );
    const table = await screen.findByRole("table");
    expect(within(table).getByText("—")).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: /مجمل الربح/ })).toBeInTheDocument();
  });

  it("goes to the list for a report nobody named", async () => {
    open("nothing", report({}));
    expect(await screen.findByRole("heading", { level: 1, name: "All reports" })).toBeInTheDocument();
  });
});

describe("pinning", () => {
  const list = (pins: string[], put: unknown = { pins: [] }) =>
    fakeBackend({ "GET /analytics/reports/pins": { pins }, "PUT /analytics/reports/pins": put });
  const show = () => renderWithProviders(<ExplorePage />, { route: "/analytics/explore" });

  it("keeps a report at the top, and asks for the pins once", async () => {
    const calls = list(["abc_products", "gone"]);
    const { user } = show();
    const pinned = await screen.findByRole("navigation", { name: "Pinned" });
    expect(within(pinned).getAllByRole("link")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Pin Sales by order" }));
    expect(within(pinned).getByRole("link", { name: /Sales by order/ })).toBeInTheDocument();
    expect(callsTo(calls, "PUT", "/pins")[0].body).toEqual({ pins: ["abc_products", "gone", "sales_by_order"] });
    expect(callsTo(calls, "GET", "/pins")).toHaveLength(1);
  });

  it("puts it back when the server refuses", async () => {
    list([], new Error("down"));
    const { user } = show();
    await user.click(await screen.findByRole("button", { name: "Pin Sales by order" }));
    await waitFor(() => expect(screen.queryByRole("navigation", { name: "Pinned" })).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Pin Sales by order" })).toBeInTheDocument();
  });
});
describe("recently opened", () => {
  beforeEach(() => localStorage.removeItem("sb.recentReports"));
  const show = () => {
    fakeBackend({ "GET /analytics/reports/pins": { pins: [] } });
    return renderWithProviders(<ExplorePage />, { route: "/analytics/explore" });
  };

  it("keeps the reports opened from the list, newest first, and none twice", async () => {
    const first = show();
    await first.user.click(await screen.findByRole("link", { name: /Sales by order/ }));
    first.unmount();
    const second = show();
    await second.user.click(await screen.findByRole("link", { name: /Sales by discount code/ }));
    second.unmount();
    const third = show();
    const recent = await screen.findByRole("navigation", { name: "Recently opened" });
    expect(within(recent).getAllByRole("link").map((link) => link.textContent)).toEqual([
      expect.stringMatching(/Sales by discount code/),
      expect.stringMatching(/Sales by order/),
    ]);
    await third.user.click(within(recent).getByRole("link", { name: /Sales by order/ }));
    third.unmount();
    show();
    expect(within(await screen.findByRole("navigation", { name: "Recently opened" })).getAllByRole("link")[0]).toHaveTextContent(/Sales by order/);
  });

  it("shows nothing before a report is opened, or while searching", async () => {
    localStorage.setItem("sb.recentReports", "not json");
    show();
    await screen.findByRole("navigation", { name: /Sales/ });
    expect(screen.queryByRole("navigation", { name: "Recently opened" })).not.toBeInTheDocument();
  });
});
