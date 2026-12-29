import { existsSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import type { InsightsDay, InsightsMetricKey, InsightsOverview, Workspace } from "@store-builder/api-client";
import { fake, testWorkspace } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { HomeNumbers } from "./HomeNumbers";
import { DEFAULT_NUMBERS, HOME_METRICS, metricOf, parseNumbers, withNumber } from "./homeMetrics";
import type { StorePeriod } from "./StoreOverview";
import { ZimosBanner } from "./ZimosBanner";

const day = (date: string, sales: number, orders: number): InsightsDay => ({
  date,
  visits: 50,
  orders,
  sales,
  addToCart: 9,
  checkouts: 6,
  crossSell: 0,
  lost: 1,
  leads: 0,
  confirmed: 3,
  delivered: 2,
  liveOrders: orders,
  decided: 4,
  // Nothing arrived or came back on the second day.
  ended: orders === 4 ? 3 : 0,
  purchases: 2,
  newCustomers: 3,
  returningCustomers: 1,
  netProfit: orders === 4 ? -5000 : 12000,
});

const VALUES: Partial<Record<InsightsMetricKey, { value: number | null; previous: number | null }>> = {
  sales: { value: 250000, previous: 200000 },
  cancelledSales: { value: 60000, previous: 0 },
  returnedSales: { value: 30000, previous: 0 },
  netSales: { value: 160000, previous: 200000 },
  orders: { value: 10, previous: 20 },
  averageOrderValue: { value: 25000, previous: 10000 },
  conversionRate: { value: 2.5, previous: 2 },
  lostOrders: { value: 6, previous: 3 },
  deliveryRate: { value: null, previous: null },
};

const period = fake<StorePeriod>({
  overview: {
    loading: false,
    error: null,
    refresh: vi.fn(),
    data: fake<InsightsOverview>({
      range: { from: "2026-09-19T00:00:00.000Z", to: "2026-09-21T00:00:00.000Z", timeZone: "UTC" },
      currency: "EGP",
      metrics: fake<InsightsOverview["metrics"]>({
        refunds: { value: 0, previous: 0 },
        ...Object.fromEntries(HOME_METRICS.map(({ id }) => [id, { value: 0, previous: 0 }])),
        ...VALUES,
      }),
      series: [day("2026-09-19", 90000, 4), day("2026-09-20", 160000, 6)],
      previousSeries: [day("2026-09-17", 70000, 4), day("2026-09-18", 130000, 6)],
    }),
  },
});

/** The four cards, by the button that draws their days. */
const cards = () => screen.getAllByRole("button").filter((button) => button.classList.contains("number-value"));
const names = () => cards().map((card) => card.textContent);

beforeEach(() => localStorage.clear());

describe("the four numbers", () => {
  it("falls back to the default ones for anything stored that is not four numbers it knows", () => {
    for (const stored of [null, "nonsense", "[]", '["sales","sales","orders","visits"]', '["sales","orders","visits","gone"]']) {
      expect(parseNumbers(stored)).toEqual(DEFAULT_NUMBERS);
    }
    expect(parseNumbers('["visits","orders","leads","sales"]')).toEqual(["visits", "orders", "leads", "sales"]);
  });

  it("changes places with a number that is shown already, so none shows twice", () => {
    expect(withNumber(["sales", "orders", "visits", "leads"], 0, "visits")).toEqual(["visits", "orders", "sales", "leads"]);
    expect(withNumber(["sales", "orders", "visits", "leads"], 0, "netProfit")).toEqual(["netProfit", "orders", "visits", "leads"]);
  });

  it("draws the days of every number there is to choose", async () => {
    const { user } = renderWithProviders(<HomeNumbers period={period} />);
    expect(screen.getByRole("img", { name: "Total sales" })).toBeInTheDocument();
    // Beside the days before, which came with the same answer.
    expect(within(screen.getByRole("table", { name: "Total sales" })).getByText("The period before")).toBeInTheDocument();
    await user.click(cards()[3]);
    expect(cards()[3]).toHaveAttribute("aria-pressed", "true");
    expect(within(screen.getByRole("table", { name: "Conversion rate" })).getAllByText("4.0%")).toHaveLength(4);

    for (const { title } of HOME_METRICS) {
      await user.click(screen.getAllByRole("button", { name: /: change this number$/ })[3]);
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: new RegExp(`^${title.en}`) }));
      expect(screen.getByRole("img", { name: title.en }), title.en).toBeInTheDocument();
    }
    // One dialog for every number there is: past the default 5 s on a busy machine.
  }, 60_000);

  it("says what lies between total sales and net sales, under the days of either", async () => {
    const { user } = renderWithProviders(<HomeNumbers period={period} />);
    const lines = () => screen.queryAllByRole("term").map((term) => `${term.textContent} ${term.nextElementSibling?.textContent}`);
    expect(lines()).toHaveLength(5);
    expect(lines()[0]).toMatch(/^Total sales .*2,500/);
    expect(lines()[1]).toMatch(/^Cancelled orders −.*600/);
    expect(lines()[2]).toMatch(/^Returned orders −.*300/);
    // Nothing was paid back: no minus on a zero.
    expect(lines()[3]).toMatch(/^Refunds [^−]*0/);
    expect(lines()[4]).toMatch(/^Net sales .*1,600/);
    await user.click(cards()[1]);
    expect(lines()).toHaveLength(0);
  });

  it("says with total sales, and with no other figure, how much of it was cancelled", () => {
    renderWithProviders(<HomeNumbers period={period} />);
    expect(cards()[0]).toHaveTextContent(/600.* of it cancelled/);
    expect(screen.getAllByText(/of it cancelled/)).toHaveLength(1);
  });

  it("leaves out a day with nothing to work a rate out from, and draws a loss under zero", () => {
    const [first, second] = [day("2026-09-19", 90000, 4), day("2026-09-20", 160000, 6)];
    expect(metricOf("deliveryRate").day(first)).toBeCloseTo(66.67);
    expect(metricOf("deliveryRate").day(second)).toBeNull();
    expect(metricOf("averageOrderValue").day(first)).toBe(22500);
    expect(metricOf("netProfit").day(first)).toBe(-5000);
    // An API older than these figures: no line, rather than a line at zero.
    expect(metricOf("conversionRate").day(fake<InsightsDay>({ visits: 50 }))).toBeNull();
  });

  it("changes a number from its own card, and finds it there next time", async () => {
    const { user, unmount } = renderWithProviders(<HomeNumbers period={period} />);
    await user.click(screen.getByRole("button", { name: "Orders: change this number" }));
    const picker = screen.getByRole("dialog", { name: "Choose a number" });
    expect(within(picker).getByRole("button", { name: "Orders" })).toHaveAttribute("aria-pressed", "true");
    // Either language finds it.
    await user.type(within(picker).getByRole("searchbox"), "ضائعة");
    expect(within(picker).getAllByRole("button")).toHaveLength(2);
    await user.click(within(picker).getByRole("button", { name: "Lost orders" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(names()[1]).toMatch(/^Lost orders/);
    // Its days are drawn at once.
    expect(screen.getByRole("img", { name: "Lost orders" })).toBeInTheDocument();
    // Twice as many lost orders is bad news.
    expect(cards()[1].querySelector("[data-tone]")).toHaveAttribute("data-tone", "bad");
    unmount();
    renderWithProviders(<HomeNumbers period={period} />);
    expect(names()[1]).toMatch(/^Lost orders/);
  });

  it("shows a dash for a figure there is nothing to work out from", async () => {
    const { user } = renderWithProviders(<HomeNumbers period={period} />);
    await user.click(screen.getByRole("button", { name: "Total sales: change this number" }));
    await user.click(screen.getByRole("button", { name: "Delivery rate" }));
    expect(names()[0]).toMatch(/^Delivery rate—/);
  });
});

describe("ZimosBanner", () => {
  const places = () => screen.getAllByRole("link").map((link) => link.getAttribute("href"));

  it("sends a new store to its first steps, and one that sells back to its buyers", () => {
    const { unmount } = renderWithProviders(<ZimosBanner starting />);
    expect(screen.getByRole("region", { name: "Every big store began with one order" })).toBeInTheDocument();
    expect(places()).toEqual(["/website", "/catalog"]);
    unmount();
    renderWithProviders(<ZimosBanner starting={false} />);
    expect(screen.getByRole("region", { name: "Behind every order is someone who trusted you" })).toBeInTheDocument();
    expect(places()).toEqual(["/website", "/offers"]);
  });

  it("has every picture it hangs, in both languages", () => {
    for (const locale of ["en", "ar"] as const) {
      const { container, unmount } = renderWithProviders(<ZimosBanner starting />, { locale });
      const pictures = [...container.querySelectorAll("img")].map((img) => img.getAttribute("src")!);
      expect(pictures).toHaveLength(9);
      for (const src of pictures) expect(existsSync(join(__dirname, "../../../public", src)), src).toBe(true);
      unmount();
    }
  });

  it("goes away for good once it is put away", async () => {
    const { user, unmount } = renderWithProviders(<ZimosBanner starting />);
    await user.click(screen.getByRole("button", { name: "Hide this banner" }));
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    unmount();
    renderWithProviders(<ZimosBanner starting />);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("leaves out a place this role may not open, and the band with nowhere to go", () => {
    const as = (permissions: string[]) => ({ workspace: { currentWorkspace: fake<Workspace>({ ...testWorkspace, permissions }) } });
    const { unmount } = renderWithProviders(<ZimosBanner starting={false} />, as(["products.view"]));
    expect(places()).toEqual(["/offers"]);
    unmount();
    renderWithProviders(<ZimosBanner starting={false} />, as(["orders.confirm"]));
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});
