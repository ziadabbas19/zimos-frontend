import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/Toast";
import { LocaleProvider } from "@/i18n/LocaleContext";
import * as adminApi from "@/lib/adminApi";
import { AgentDetailPage } from "./AgentDetailPage";

/** An agent's codes, edited from the agent's page: a code with a schedule keeps its schedule. */

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ can: () => true, user: { id: "me", platformRole: "creator" } }) }));
vi.mock("@/lib/adminApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/adminApi")>()),
  getAgent: vi.fn(),
  listAgents: vi.fn(),
  listPlans: vi.fn(),
  listCommissions: vi.fn(),
  updateReferralCode: vi.fn(),
}));

const api = vi.mocked(adminApi);
const CYCLE = { discount: [{ count: 1, type: "percentage", value: 5000 }], commission: [{ count: null, rateBp: 2000 }] };
const CODE = {
  id: "c1",
  code: "CAIRO",
  label: null,
  kind: "schedule",
  agentId: "a1",
  active: true,
  discountType: "none",
  discountValue: null,
  discountCurrency: null,
  commissionRateBp: null,
  effectiveCommissionRateBp: 3000,
  terms: { monthly: CYCLE, yearly: CYCLE },
  merchantsReferred: 0,
  commission: [],
  createdAt: "2026-12-01T00:00:00Z",
};
const AGENT = { id: "a1", fullName: "Agent One", email: "a@example.com", isAgent: true, codes: [CODE] };

function show(v2Enabled: boolean) {
  api.getAgent.mockResolvedValue({ agent: AGENT, merchants: [], defaultCommissionRateBp: 3000, v2Enabled } as never);
  render(
    <LocaleProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={["/agents/a1"]}>
          <Routes>
            <Route path="/agents/:id" element={<AgentDetailPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </LocaleProvider>
  );
}

beforeEach(() => {
  api.listAgents.mockResolvedValue({ agents: [AGENT], defaultCommissionRateBp: 3000 } as never);
  api.listPlans.mockResolvedValue([]);
  api.listCommissions.mockResolvedValue({ commissions: [], totals: [], total: 0, limit: 50, offset: 0 } as never);
  api.updateReferralCode.mockResolvedValue(CODE as never);
});
afterEach(() => vi.clearAllMocks());

describe("an agent's scheduled code", () => {
  it("reads as its schedule and saves in the form that holds one", async () => {
    show(true);
    expect(await screen.findByText("50% off on the first payment")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Edit.*CAIRO/ }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/^Label/), { target: { value: "Cairo team" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.updateReferralCode).toHaveBeenCalled());
    const [, input] = api.updateReferralCode.mock.calls[0];
    // The API refuses the first kind's fields on a code with a schedule.
    expect(input).not.toHaveProperty("discountType");
    expect(input).toMatchObject({ label: "Cairo team", terms: { monthly: CYCLE, yearly: CYCLE } });
  });

  it("offers no edit while the second kind of code is switched off", async () => {
    show(false);
    await screen.findByText("CAIRO");
    expect(screen.queryByRole("button", { name: /Edit.*CAIRO/ })).toBeNull();
  });
});
