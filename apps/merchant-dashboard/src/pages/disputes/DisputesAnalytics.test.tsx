import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import type { ReportsBoard, ReportsSales } from "@store-builder/api-client";
import { fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { BoardCardOf } from "@/pages/analytics/board/boardCards";
import { BOARD_CATALOG, cardsOf } from "@/pages/analytics/board/cardCatalog";
import { LIST_REPORTS } from "@/pages/analytics/board/listReports";
import { NAV_ITEMS } from "@/lib/navigation";

vi.mock("@/lib/features", async (original) => ({
  ...(await original<typeof import("@/lib/features")>()),
  ANALYTICS_BOARD_ENABLED: true,
  PAYMENT_DISPUTES_ENABLED: true,
}));

const board = (disputes: ReportsBoard["disputes"]) => fake<ReportsBoard>({ currency: "EGP", compare: "previous", disputes });
const sales = fake<ReportsSales>({ currency: "EGP" });
const [def] = cardsOf(["payment_disputes"]);

describe("disputes in Analytics, switched on", () => {
  it("has the card under Money, the two reports and the Orders tab", () => {
    expect(BOARD_CATALOG.find((d) => d.id === "payment_disputes")).toMatchObject({ category: "finance", to: "/disputes" });
    expect(LIST_REPORTS.filter((r) => r.id.startsWith("disputes_")).map((r) => [r.id, r.category, r.needs])).toEqual([
      ["disputes_over_time", "finance", "financial_reports.view"],
      ["disputes_by_reason", "finance", "financial_reports.view"],
    ]);
    expect(NAV_ITEMS.find((item) => item.key === "disputes")).toMatchObject({ to: "/disputes", under: "/orders", requires: ["orders.view"] });
  });

  it("draws the dispute rate over what is open today", () => {
    renderWithProviders(
      <BoardCardOf
        def={def}
        sales={sales}
        board={board({ open: 2, openAmount: 45000, opened: 3, disputedAmount: 90000, paidOnline: 400000, disputeRate: 22.5, previous: { opened: 1, disputedAmount: 40000, disputeRate: 10 } })}
        currentLabel="Now"
        previousLabel="Before"
        link={(to) => to}
      />
    );
    expect(screen.getByRole("link", { name: "Payment disputes" })).toHaveAttribute("href", "/disputes");
    expect(screen.getByText("22.5%")).toBeInTheDocument();
    expect(screen.getByText("Open disputes").nextSibling).toHaveTextContent("2");
    expect(screen.getByText("Disputed in these dates").nextSibling).toHaveTextContent(/900/);
  });

  it("says there is nothing when the API sends no figures", () => {
    renderWithProviders(<BoardCardOf def={def} sales={sales} board={board(null)} currentLabel="Now" previousLabel="Before" link={(to) => to} />);
    expect(screen.getByText("No data for these dates.")).toBeInTheDocument();
  });
});
