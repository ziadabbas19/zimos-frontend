import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { ApiError, type HomeShortcuts, type InsightsOverview, type Order } from "@store-builder/api-client";
import { forgetHomePanels, seedHomePanels } from "@/lib/homePanels";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { HomePanels } from "./HomePanels";
import { DEFAULT_PANEL_IDS, PANEL_CATALOG, withPanel } from "./panelCatalog";
import type { StorePeriod } from "./StoreOverview";

const all = PANEL_CATALOG.map((panel) => panel.id as string);
const answer = (shortcuts: string[], customized = true): HomeShortcuts =>
  fake({ customized, shortcuts, defaults: DEFAULT_PANEL_IDS, available: all, max: 8 });

const data = fake<InsightsOverview>({
  currency: "EGP",
  metrics: { visits: { value: 10, previous: null } },
  topProducts: [{ productId: "p1", name: "Linen shirt", quantity: 7, sales: 140000 }],
  topSources: [{ source: "instagram", medium: null, visits: 9, orders: 2, sales: 5000 }],
  topGovernorates: [],
  topFunnels: [],
  devices: [{ device: "mobile", visits: 8 }],
  offers: [],
  funnel: [],
});
const period = fake<StorePeriod>({ range: "30d", funnelId: "", days: { from: "2026-12-01", to: "2026-12-21", funnelId: "" }, overview: { data, loading: false, error: null, refresh: async () => undefined } });
const order = fake<Order>({ id: "o1", orderNumber: "ORD-1", confirmationState: "pending", totalAmount: "25000", currency: "EGP", contactSnapshot: { fullName: "Mona Ali" }, createdAt: "2026-12-14T10:00:00.000Z" });

const show = () => renderWithProviders(<HomePanels period={period} recent={[order]} />);
const titles = () => screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
const saves = () => api.request.mock.calls.filter(([path]) => String(path).endsWith("/home-panels"));

beforeEach(() => forgetHomePanels());
afterEach(() => localStorage.clear());

describe("the Home page's tables", () => {
  it("turns one table into another, and saves it", async () => {
    seedHomePanels("ws_1", answer(["recent_orders", "top_products"]));
    api.request.mockResolvedValue({ homePanels: answer(["recent_orders", "devices"]) });
    show();
    expect(screen.getByRole("link", { name: "ORD-1" })).toHaveAttribute("href", "/orders/o1");
    fireEvent.change(screen.getByRole("combobox", { name: "What table 2 shows" }), { target: { value: "devices" } });
    expect(titles()).toEqual(["Recent orders", "Devices"]);
    expect(within(screen.getByRole("table", { name: "Devices" })).getByText("Mobile")).toBeInTheDocument();
    await waitFor(() => expect(saves()).toHaveLength(1));
    expect(saves()[0][1]).toEqual({ method: "PUT", body: { shortcuts: ["recent_orders", "devices"] } });
  });

  it("adds a table, takes one off, and goes back to the default ones", async () => {
    seedHomePanels("ws_1", answer(["top_products"]));
    api.request.mockImplementation((async (_path: string, init: { method: string; body?: { shortcuts: string[] } }) => ({
      homePanels: init.body ? answer(init.body.shortcuts) : answer(DEFAULT_PANEL_IDS, false),
    })) as never);
    show();
    const add = screen.getByRole("combobox", { name: "Add a table" });
    expect(within(add).queryByRole("option", { name: "Top products" })).toBeNull();
    fireEvent.change(add, { target: { value: "sources" } });
    expect(titles()).toEqual(["Top products", "Top traffic sources"]);
    fireEvent.click(screen.getByRole("button", { name: "Remove Top products" }));
    expect(titles()).toEqual(["Top traffic sources"]);
    fireEvent.click(screen.getByRole("button", { name: "Default tables" }));
    await waitFor(() => expect(titles()).toHaveLength(4));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Default tables" })).toBeNull());
  });

  it("puts the tables back as they were when the choice is not saved", async () => {
    seedHomePanels("ws_1", answer(["top_products"]));
    api.request.mockRejectedValue(new ApiError("no", 403, "HOME_PANEL_NOT_ALLOWED"));
    show();
    fireEvent.click(screen.getByRole("button", { name: "Remove Top products" }));
    expect(await screen.findByText("This table is no longer available to you.")).toBeInTheDocument();
    expect(titles()).toEqual(["Top products"]);
  });

  it("asks the server only for the tables on the page", async () => {
    seedHomePanels("ws_1", answer(["top_products", "sources"]));
    const { unmount } = show();
    expect(api.getOrderPipeline).not.toHaveBeenCalled();
    expect(api.request).not.toHaveBeenCalled();
    unmount();
    seedHomePanels("ws_1", answer(["open_orders"]));
    api.getOrderPipeline.mockResolvedValue(fake({ stages: { shipped: 3 }, total: 3 }));
    show();
    expect(await screen.findByRole("cell", { name: "3" })).toBeInTheDocument();
    expect(api.getOrderPipeline).toHaveBeenCalledTimes(1);
  });

  it("shows the default ones with no way to change them until the server has answered", () => {
    show();
    expect(titles()).toHaveLength(4);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("changes places with a table that is on the page already", () => {
    expect(withPanel(["a", "b", "c"], 0, "c")).toEqual(["c", "b", "a"]);
    expect(withPanel(["a", "b"], 1, "d")).toEqual(["a", "d"]);
  });
});
