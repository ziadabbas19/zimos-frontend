import { describe, expect, it } from "vitest";
import { BOARD_CATALOG } from "@/pages/analytics/board/cardCatalog";
import { LIST_REPORTS } from "@/pages/analytics/board/listReports";
import { NAV_ITEMS } from "@/lib/navigation";

// No switch is mocked here: this is the dashboard as it ships, payment disputes off.
describe("Payment disputes while switched off", () => {
  it("leave no tab, no board card and no report", () => {
    expect(NAV_ITEMS.some((item) => item.to === "/disputes")).toBe(false);
    expect(BOARD_CATALOG.some((def) => def.id === "payment_disputes")).toBe(false);
    expect(LIST_REPORTS.some((def) => def.id.startsWith("disputes_"))).toBe(false);
  });
});
