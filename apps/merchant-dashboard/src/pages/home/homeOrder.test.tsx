import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { InsightsOverview, SetupStepKey } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SoldOutSellers } from "./SoldOutSellers";
import { StoreHealth } from "./StoreHealth";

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
