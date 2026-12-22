import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { InsightsOverview, SetupStepKey } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SoldOutSellers } from "./SoldOutSellers";
import { StoreHealth } from "./StoreHealth";
import { Today } from "./today/Today";

function serve({ done = [], funnels = [] }: { done?: SetupStepKey[]; funnels?: unknown[] } = {}, overview?: (query: URLSearchParams) => InsightsOverview) {
  const keys: SetupStepKey[] = ["product", "website", "payment", "shipping", "order"];
  api.request.mockImplementation((async (path: string) => {
    const [route, query] = String(path).split("?");
    if (route.endsWith("/setup-guide")) return { steps: keys.map((key) => ({ key, done: done.includes(key), optional: false })) };
    if (route.endsWith("/funnels")) return { funnels };
    if (route.endsWith("/analytics/overview") && overview) return { overview: overview(new URLSearchParams(query)) };
    throw new Error("404");
  }) as never);
}

const numbers = (visits: number, checkouts: number, orders: number, topProducts: unknown[] = []) =>
  fake<InsightsOverview>({
    currency: "EGP",
    metrics: Object.fromEntries(Object.entries({ visits, checkouts, orders, sales: orders * 10000 }).map(([key, value]) => [key, { value, previous: null }])),
    topProducts,
  } as never);

const isToday = (query: URLSearchParams) => Date.now() - Date.parse(query.get("from")!) < 26 * 60 * 60 * 1000;

describe("StoreHealth", () => {
  it("takes no room while shoppers can buy", async () => {
    serve({ done: ["product", "website", "payment", "order"] });
    const { container } = renderWithProviders(<StoreHealth />);
    await waitFor(() => expect(api.request).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(container.querySelector("p, ul")).toBeNull();
  });

  it("raises what stops a store that has sold before", async () => {
    serve({ done: ["product", "order"] });
    renderWithProviders(<StoreHealth />);
    expect(await screen.findByText(/not published/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Fix it" }).map((link) => link.getAttribute("href"))).toEqual(["/website", "/payments"]);
  });

  it("raises no alarm about the website of a store that sells from funnels", async () => {
    serve({ done: ["product", "order"], funnels: [{ id: "f1", name: "Offer" }] });
    renderWithProviders(<StoreHealth />);
    expect(await screen.findByText(/No payment method/)).toBeInTheDocument();
    expect(screen.queryByText(/not published/)).not.toBeInTheDocument();
  });
});

describe("Today", () => {
  it("puts the day beside the usual one and names what fell short", async () => {
    serve({}, (query) => (isToday(query) ? numbers(400, 32, 16) : numbers(1000, 80, 40)));
    renderWithProviders(<Today />);
    expect(await screen.findByText(/because fewer people came/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Orders/ })).toHaveTextContent("Usually 40");
    expect(screen.getByRole("link", { name: "See more" })).toHaveAttribute("href", "/analytics/attribution");
  });

  it("leads with the sales, and says how far they are from the usual", async () => {
    serve({}, (query) => (isToday(query) ? numbers(400, 32, 16) : numbers(1000, 80, 40)));
    renderWithProviders(<Today />);
    await screen.findByText(/because fewer people came/);
    const cards = screen.getAllByRole("link").filter((link) => link.querySelector("[data-slot=stat-card]"));
    expect(cards.map((card) => card.getAttribute("href"))).toEqual(["/analytics", "/orders", "/analytics/web"]);
    expect(cards[0]).toHaveTextContent("down60.0%");
  });

  it("claims nothing for a store with few orders", async () => {
    serve({}, (query) => (isToday(query) ? numbers(10, 1, 0) : numbers(40, 4, 2)));
    renderWithProviders(<Today />);
    expect(await screen.findByText(/^Usually 2$/)).toBeInTheDocument();
    expect(document.querySelector("[data-verdict]")).toBeNull();
    expect(screen.queryByRole("link", { name: "See more" })).not.toBeInTheDocument();
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });
});

describe("SoldOutSellers", () => {
  it("names the best sellers nobody can buy, and no other sold out product", async () => {
    serve({}, () => numbers(10, 1, 1, [{ productId: "p1", name: "Shirt" }, { productId: "p2", name: "Dress" }]));
    api.listProducts.mockResolvedValue(fake({ products: [{ id: "p2", name: "Dress" }, { id: "p9", name: "Old hat" }], nextCursor: null }));
    renderWithProviders(<SoldOutSellers />);
    expect(await screen.findByRole("link", { name: "Dress" })).toHaveAttribute("href", "/catalog/p2");
    expect(screen.queryByText("Old hat")).not.toBeInTheDocument();
    expect(api.listProducts.mock.calls[0][1]).toMatchObject({ status: "active", stock: "out" });
  });
});
