import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { dayString } from "@/lib/reportRange";
import { fakeBackend } from "@/test/fakeBackend";
import { fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import type { Workspace } from "@store-builder/api-client";
import { AdsPage } from "./AdsPage";

const REPORT = {
  currency: "EGP",
  campaigns: [],
  withoutSpend: [],
  totals: { spendAmount: 0, delivered: 0, orders: 0, realCpa: null, realRoas: null },
  suggestedUrlParameters: { meta: "", tiktok: "", snapchat: "", google: "" },
};

afterEach(() => vi.useRealTimers());

describe("ad spend, day by day", () => {
  it("asks for the period's own days, not the UTC days its instants fall on", async () => {
    const calls = fakeBackend({ "GET /profit/campaigns": REPORT, "GET /ad-spend": { entries: [], total: 0 } });
    renderWithProviders(<AdsPage />);
    await waitFor(() => expect(calls.some((call) => call.path.includes("/ad-spend"))).toBe(true));

    const query = new URLSearchParams(calls.find((call) => call.path.includes("/ad-spend"))!.path.split("?")[1]);
    const today = new Date();
    expect(query.get("to")).toBe(dayString(today));
    expect(query.get("from")).toBe(dayString(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29)));
  });

  it("offers the store's own day, just after its midnight", async () => {
    // 00:30 in Cairo on 2 January is still 1 January in UTC.
    vi.useFakeTimers({ now: new Date("2027-01-01T22:30:00Z"), toFake: ["Date"] });
    fakeBackend({ "GET /profit/campaigns": REPORT, "GET /ad-spend": { entries: [], total: 0 } });
    renderWithProviders(<AdsPage />, {
      workspace: { currentWorkspace: fake<Workspace>({ id: "ws_1", name: "Nile Store", timezone: "Africa/Cairo" }) },
    });
    await waitFor(() => expect(screen.getAllByRole("button", { name: /Copy/ }).length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByRole("button", { name: "Add spend" })[0]);

    const day = await screen.findByLabelText(/^Date/, { selector: "input" });
    expect(day).toHaveValue("2027-01-02");
    expect(day).toHaveAttribute("max", "2027-01-02");
  });
});
