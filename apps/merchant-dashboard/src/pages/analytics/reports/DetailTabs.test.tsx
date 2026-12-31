import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { resolveReportRange } from "@/lib/reportRange";
import { fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { DeliveryTab, ProductsTab } from "./DetailTabs";

describe("the delivery report", () => {
  it("names the row of the orders that gave no governorate", async () => {
    const numbers = { orders: 3, codOrders: 3, confirmed: 2, shipped: 2, delivered: 1, returned: 0, sales: 1000, deliveredSales: 500, confirmationRate: 66, deliveryRate: 50, returnRate: 0 };
    fakeBackend({
      "GET /delivery": {
        report: { currency: "EGP", totals: numbers, stages: [], governorates: [{ ...numbers, name: "Giza" }, { ...numbers, name: null }], carriers: [], averageConfirmationHours: null, averageDeliveryDays: null },
      },
    });
    renderWithProviders(<DeliveryTab workspaceId="ws_1" range={resolveReportRange(new URLSearchParams())} onError={vi.fn()} />);
    expect(await screen.findByText("Giza")).toBeInTheDocument();
    expect(screen.getByText("No governorate")).toBeInTheDocument();
  });
});

describe("the products report", () => {
  it("lists a visited address with a % of its own, instead of taking the page down", async () => {
    const landing = { sessions: 1, orders: 0, conversionRate: 0, sales: 0 };
    fakeBackend({
      "GET /products": {
        report: {
          products: [],
          landingPages: [
            { path: "/50%-off", ...landing },
            { path: "/قمصان", ...landing },
          ],
        },
      },
    });
    renderWithProviders(<ProductsTab workspaceId="ws_1" range={resolveReportRange(new URLSearchParams())} onError={vi.fn()} />);

    expect((await screen.findAllByText("/50%-off")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("/قمصان").length).toBeGreaterThan(0);
  });
});
