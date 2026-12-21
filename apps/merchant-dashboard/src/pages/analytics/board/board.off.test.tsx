import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ReportsPage } from "../reports/ReportsPage";

const read = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), "utf8");

// No switch is mocked here: this is the dashboard as it ships, the board off.
describe("the Analytics page while the board is switched off", () => {
  it("keeps its figures, and asks the API for nothing of the board", async () => {
    const calls = fakeBackend({});
    renderWithProviders(<ReportsPage />, { route: "/analytics" });
    expect(await screen.findByRole("button", { name: "Overview" })).toBeInTheDocument();
    expect(callsTo(calls, "GET", "/analytics/reports/sales")).toHaveLength(1);
    expect(callsTo(calls, "GET", "/analytics/reports/board")).toHaveLength(0);
    expect(callsTo(calls, "GET", "/analytics/reports/targets")).toHaveLength(0);
    expect(document.querySelector("[data-slot=analytics-board]")).toBeNull();
  });

  it("keeps the explorer's address and search entry behind the switch", () => {
    expect(read("../../../App.tsx")).toContain(
      '<Route path="/analytics/explore" element={ANALYTICS_BOARD_ENABLED ? <LazyRoute><ExplorePage /></LazyRoute> : <Navigate to="/analytics" replace />} />'
    );
    expect(read("../../../lib/search/siteIndex.ts")).toMatch(/to: "\/analytics\/explore".*when: ANALYTICS_BOARD_ENABLED/);
  });
});
