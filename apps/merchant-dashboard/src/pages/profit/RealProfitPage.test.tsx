import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { profitGetPnl, type ProfitPnl, type ProfitStatement } from "@store-builder/api-client";
import { fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { RealProfitPage } from "./RealProfitPage";

vi.mock("@store-builder/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@store-builder/api-client")>()),
  profitGetPnl: vi.fn(),
}));

const statement = fake<ProfitStatement>({
  revenue: 100000,
  costOfGoods: 40000,
  shipping: 5000,
  returnShipping: 0,
  fees: 0,
  zimosFees: 0,
  adSpend: 10000,
  netProfit: 45000,
  margin: 45,
});
const totals = {
  orders: { delivered: 2, returned: 0, open: 1, placed: 3 },
  actual: statement,
  projected: statement,
  deliveryRate: 100,
  maxCpa: 27500,
};
const pnl = (key: string, label: string | null) =>
  fake<ProfitPnl>({ currency: "EGP", costCoverage: 100, projectionDeliveryRate: null, totals, rows: [{ key, label, ...totals }] });

describe("RealProfitPage", () => {
  it("claims no margin, on the card or in the table, when no unit cost was entered", async () => {
    vi.mocked(profitGetPnl).mockResolvedValue({ ...pnl("2026-12-20", null), costCoverage: 0 });
    renderWithProviders(<RealProfitPage />, { route: "/profit" });
    expect(await screen.findByText("Profit margin")).toBeInTheDocument();
    expect(screen.queryByText(/45(\.0)?%/)).not.toBeInTheDocument();
  });

  it("draws the chart from the report by day it already read, and asks only for the grouping chosen after", async () => {
    vi.mocked(profitGetPnl).mockImplementation(async (_client, _workspaceId, params) =>
      params?.groupBy === "day" ? pnl("2026-12-20", null) : pnl("p1", "Linen shirt")
    );
    renderWithProviders(<RealProfitPage />, { route: "/profit" });

    expect(await screen.findByText("Net profit per day")).toBeInTheDocument();
    await waitFor(() => expect(document.querySelector("svg[role=img], [role=img]")).not.toBeNull());
    expect(profitGetPnl).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "By product" }));
    expect(await screen.findByText("Linen shirt")).toBeInTheDocument();
    expect(vi.mocked(profitGetPnl).mock.calls.map(([, , params]) => params?.groupBy)).toEqual(["day", "product"]);
  });
});
