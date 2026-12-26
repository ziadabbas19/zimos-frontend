import { afterEach, describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import type { StockMovement } from "@store-builder/api-client";
import { api } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { StockHistorySection, signed } from "./StockHistorySection";

afterEach(() => api.request.mockReset());

const move = (over: Partial<StockMovement>): StockMovement => ({
  id: Math.random().toString(36),
  type: "restock",
  quantityDelta: 0,
  reservedDelta: 0,
  reason: null,
  referenceType: null,
  createdAt: "2026-12-20T10:00:00.000Z",
  variantId: "v1",
  optionValues: { Colour: "Red" },
  sku: null,
  orderId: null,
  orderNumber: null,
  actorName: null,
  ...over,
});

describe("the stock history of a product", () => {
  it("lists what came in, what an order held and a count, with the order to open, then the next page", async () => {
    api.request
      .mockResolvedValueOnce({
        movements: [
          move({ type: "adjustment", quantityDelta: -2, reason: "Counted on the shelf", actorName: "Mona" }),
          move({ type: "reserve", reservedDelta: 1, orderId: "o1", orderNumber: "B90342", referenceType: "order_pending" }),
          move({ type: "restock", quantityDelta: 10, reason: "From the workshop", actorName: "Mona" }),
        ],
        nextOffset: 3,
      })
      .mockResolvedValueOnce({ movements: [move({ type: "return_restock", quantityDelta: 1 })], nextOffset: null });

    const { user } = renderWithProviders(<StockHistorySection productId="p1" stockKey="v1:10" />);
    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent("Counted");
    expect(rows[0]).toHaveTextContent("−2");
    expect(rows[0]).toHaveTextContent("Counted on the shelf");
    expect(within(rows[1]).getByRole("link", { name: "B90342" })).toHaveAttribute("href", "/orders/o1");
    expect(rows[1]).toHaveTextContent("Automatic");
    expect(rows[2]).toHaveTextContent("+10");
    expect(api.request).toHaveBeenCalledWith(expect.stringContaining("/inventory/products/p1/history?offset=0&limit=50"));

    await user.click(screen.getByRole("button", { name: "Show more" }));
    expect(await screen.findByText("Came back")).toBeInTheDocument();
    expect(api.request).toHaveBeenLastCalledWith(expect.stringContaining("offset=3"));
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });

  it("says why the next page did not come, and lets it be asked for again", async () => {
    api.request.mockResolvedValueOnce({ movements: [move({ type: "restock", quantityDelta: 10 })], nextOffset: 1 }).mockRejectedValueOnce(new Error("The next page did not come"));
    const { user } = renderWithProviders(<StockHistorySection productId="p1" stockKey="v1:10" />);
    await user.click(await screen.findByRole("button", { name: "Show more" }));
    expect(await screen.findByText("The next page did not come")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show more" })).toBeEnabled();
  });

  it("says so when the stock never moved", async () => {
    api.request.mockResolvedValueOnce({ movements: [], nextOffset: null });
    renderWithProviders(<StockHistorySection productId="p1" stockKey="" />, { locale: "ar" });
    expect(await screen.findByText("لا يوجد أي تغيير في المخزون بعد.")).toBeInTheDocument();
  });

  it("signs a change, and leaves no change blank", () => {
    expect(signed(10)).toBe("+10");
    expect(signed(-2)).toBe("−2");
    expect(signed(0)).toBe("");
  });
});
