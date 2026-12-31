import { describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { ApiError } from "@store-builder/api-client";
import type {
  ConfirmationQueueCounts,
  InsightsMetricKey,
  InsightsOverview,
  Order,
  SetupGuide,
  Workspace,
} from "@store-builder/api-client";
import { api, fake, testWorkspace } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { DashboardHomePage } from "./DashboardHomePage";

const METRIC_KEYS: InsightsMetricKey[] = [
  "visits",
  "orders",
  "sales",
  "averageOrderValue",
  "addToCart",
  "checkouts",
  "crossSellAdds",
  "newOrders",
  "lostOrders",
  "conversionRate",
  "lostRate",
  "netProfit",
  "newCustomers",
  "returningCustomers",
  "leads",
  "confirmationRate",
  "deliveryRate",
];

// The home page's numbers (HomeNumbers), from /analytics/overview.
const overview = fake<InsightsOverview>({
  range: { from: "2026-09-14T00:00:00.000Z", to: "2026-09-21T00:00:00.000Z", timeZone: "UTC" },
  previousRange: { from: "2026-09-07T00:00:00.000Z", to: "2026-09-14T00:00:00.000Z" },
  funnelId: null,
  currency: "EGP",
  moneyMetrics: ["sales", "averageOrderValue", "netProfit"],
  metrics: {
    ...Object.fromEntries(METRIC_KEYS.map((key) => [key, { value: 0, previous: 0 }])),
    orders: { value: 10, previous: 8 },
    sales: { value: 250000, previous: 200000 },
    confirmationRate: { value: 75, previous: null },
  },
  series: [
    { date: "2026-09-19", visits: 60, orders: 4, sales: 90000, addToCart: 9, checkouts: 6, crossSell: 0, lost: 1, leads: 0, confirmed: 3, delivered: 2 },
    { date: "2026-09-20", visits: 80, orders: 6, sales: 160000, addToCart: 12, checkouts: 8, crossSell: 0, lost: 2, leads: 0, confirmed: 4, delivered: 3 },
  ],
  funnel: [],
  offers: [],
  topSources: [],
  topGovernorates: [],
  devices: [],
  topProducts: [{ productId: "prd_1", name: "Linen shirt", quantity: 7, sales: 140000 }],
  topFunnels: [],
});

const guide: SetupGuide = {
  steps: [
    { key: "product", done: true, optional: false },
    { key: "website", done: false, optional: false },
  ],
  completed: 1,
  total: 2,
  percent: 50,
  done: false,
};

/** Answers the calls the home page makes through api.request, by path; anything else stays pending. */
function serveRequests(numbers: () => Promise<unknown> = () => Promise.resolve({ overview })) {
  api.request.mockImplementation(((path: string) => {
    const route = String(path).split("?")[0];
    if (route === "/workspaces/ws_1/analytics/overview") return numbers();
    if (route === "/workspaces/ws_1/setup-guide") return Promise.resolve(guide);
    if (route === "/workspaces/ws_1/funnels") return Promise.resolve({ funnels: [] });
    return new Promise<never>(() => undefined);
  }) as never);
}

// Awaiting = waiting for a call (pending) + someone on it (inProgress).
const queue: ConfirmationQueueCounts = {
  pending: 3,
  pendingDue: 3,
  inProgress: 2,
  inProgressMine: 0,
  done: 9,
  assignedToMe: 0,
  unassigned: 5,
};

const order = fake<Order>({
  id: "o1",
  orderNumber: "ORD-1001",
  confirmationState: "pending",
  totalAmount: "25000",
  currency: "EGP",
  contactSnapshot: { fullName: "Mona Ali" },
  funnelId: null,
  createdAt: "2026-09-14T10:00:00.000Z",
  items: [],
});

describe("DashboardHomePage", () => {
  it("opens on four numbers with their change, and leaves the lists to Analytics", async () => {
    api.getConfirmationQueueCounts.mockResolvedValue(queue);
    api.listOrders.mockResolvedValue({ orders: [order], nextCursor: null });
    serveRequests();

    renderWithProviders(<DashboardHomePage />, { route: "/" });

    // Wait for the overview by its text, then look the link up by role once. A
    // role query works out the accessibility tree of the whole page (each
    // element's styles and its ancestors') on every poll and DOM change, on the
    // thread the page renders on: waited on, it held back the render it waited
    // for and, with the full suite running, ran past findBy's one second.
    await screen.findAllByText("Average order value");
    const numbers = screen.getByRole("region", { name: "Your store's numbers" });
    expect(within(numbers).getAllByRole("button", { name: /change this number$/ })).toHaveLength(4);
    // 250,000 against 200,000 the period before: +25%.
    expect(within(numbers).getByRole("button", { name: /^Total sales.*25\.0%/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Date range: Last 30 days" })).toBeInTheDocument();
    expect(api.request).toHaveBeenCalledWith(expect.stringMatching(/^\/workspaces\/ws_1\/analytics\/overview\?.*compare=previous/));
    // One answer holds both periods: the days before are not asked for apart.
    expect(api.request).not.toHaveBeenCalledWith(expect.stringMatching(/compare=none/));
    // Nor is the analytics summary: whether there are orders yet is in the same answer.
    expect(api.getAnalyticsSummary).not.toHaveBeenCalled();

    // The store's name is its title for a screen reader; the picker stands in its place.
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("sr-only");
    // Zimos's own word comes under the numbers.
    const banner = screen.getByRole("region", { name: "Behind every order is someone who trusted you" });
    expect(numbers.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Best products and the rest are Analytics' to show, and the work that waits is on the menu's badges.
    expect(screen.queryByText("Linen shirt")).not.toBeInTheDocument();
    expect(screen.queryByText(/Waiting for you/i)).not.toBeInTheDocument();

    // A store that sells is past its first steps: what still stops it is StoreHealth's to say.
    expect(screen.queryByText("Get your store ready")).not.toBeInTheDocument();

    // The menu opens the pages and the Orders page has the list: neither is on Home, nor read for it.
    expect(screen.queryByText("Shortcuts")).not.toBeInTheDocument();
    expect(screen.queryByText("Recent orders")).not.toBeInTheDocument();
    expect(api.listOrders).not.toHaveBeenCalled();

    // The visits' report is Analytics' to show.
    expect(api.getWebAnalyticsStats).not.toHaveBeenCalled();
  });

  it("shows a role without analytics how many orders wait, with no money and without reading the orders", async () => {
    api.getConfirmationQueueCounts.mockResolvedValue(queue);
    api.getOrderPipeline.mockResolvedValue(fake({ stages: { ready_to_ship: 4 }, total: 1250 }));

    renderWithProviders(<DashboardHomePage />, {
      route: "/",
      workspace: { currentWorkspace: fake<Workspace>({ ...testWorkspace, role: "order_operator" }) },
    });

    expect(await screen.findByText("Total orders")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Awaiting confirmation/ })).toHaveTextContent("5");
    expect(screen.getByRole("link", { name: /Total orders/ })).toHaveTextContent("1250");
    expect(screen.getByRole("link", { name: /Ready to ship/ })).toHaveTextContent("4");
    expect(screen.queryByText(/revenue/i)).not.toBeInTheDocument();
    expect(api.listOrders).not.toHaveBeenCalled();
    expect(api.getAnalyticsSummary).not.toHaveBeenCalled();
    expect(api.getFunnelAnalytics).not.toHaveBeenCalled();
    // Nor what the overview's parts would read.
    expect(api.request).not.toHaveBeenCalledWith(expect.stringMatching(/\/setup-guide$|\/funnels$|\/analytics\/overview\?/));
  });

  it("falls back to the orders' counts when the server refuses this member the analytics", async () => {
    api.getConfirmationQueueCounts.mockResolvedValue(queue);
    api.getOrderPipeline.mockResolvedValue(fake({ stages: { ready_to_ship: 4 }, total: 12 }));
    serveRequests(() => Promise.reject(new ApiError("Forbidden", 403, "FORBIDDEN", {})));

    renderWithProviders(<DashboardHomePage />, { route: "/" });

    expect(await screen.findByText("Total orders")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Your store's numbers" })).not.toBeInTheDocument();
  });

  it("asks for what the page's parts read while the numbers are still on their way", async () => {
    api.getConfirmationQueueCounts.mockResolvedValue(queue);
    api.listOrders.mockResolvedValue({ orders: [order], nextCursor: null });
    serveRequests(() => new Promise<never>(() => undefined));

    renderWithProviders(<DashboardHomePage />, { route: "/" });

    await vi.waitFor(() => {
      expect(api.request).toHaveBeenCalledWith("/workspaces/ws_1/setup-guide");
      expect(api.request).toHaveBeenCalledWith("/workspaces/ws_1/funnels");
      expect(api.request).toHaveBeenCalledWith(expect.stringMatching(/^\/workspaces\/ws_1\/analytics\/overview\?.*compare=previous/));
    });
    // The page itself still waits for the numbers.
    expect(screen.queryByText("Get your store ready")).not.toBeInTheDocument();
  });

  it("shows a store with no orders yet its sales first, and its next step under them", async () => {
    api.getConfirmationQueueCounts.mockResolvedValue(queue);
    api.listOrders.mockResolvedValue({ orders: [], nextCursor: null });
    const quiet = { ...overview, metrics: { ...overview.metrics, orders: { value: 0, previous: null }, sales: { value: 0, previous: null } } };
    serveRequests(() => Promise.resolve({ overview: quiet }));

    renderWithProviders(<DashboardHomePage />, { route: "/" });

    expect(await screen.findByText("Get your store ready")).toBeInTheDocument();
    // Only the first step still open is lit.
    expect(screen.getAllByText("Set up")).toHaveLength(1);
    expect(screen.getByText("Set up").closest("a")).toHaveAttribute("href", "/website");
    expect(screen.getAllByText("Get your store ready")).toHaveLength(1);
    // Sales open the page even here: the guide comes after the numbers.
    const chart = await screen.findByRole("region", { name: "Your store's numbers" });
    expect(chart.compareDocumentPosition(screen.getByText("Get your store ready")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
