import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/Toast";
import { LocaleProvider } from "@/i18n/LocaleContext";
import * as adminApi from "@/lib/adminApi";
import { apiClient } from "@/lib/apiClient";
import { WorkspaceDetailPage } from "./WorkspaceDetailPage";

/** A store's billing cards read the same records: a change in one loads the others again. */

const h = vi.hoisted(() => ({ changed: {} as Record<string, (() => void) | undefined> }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ can: () => true, user: { id: "me", platformRole: "creator" } }) }));
vi.mock("@/lib/adminApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/adminApi")>()),
  getWorkspaceRow: vi.fn(),
  listPlans: vi.fn(),
  listAuditLog: vi.fn(),
  getWorkspaceReferrals: vi.fn(),
}));
vi.mock("@/components/charges", () => ({
  SubscriptionCharges: ({ onChanged }: { onChanged?: () => void }) => {
    h.changed.charges = onChanged;
    return null;
  },
}));
vi.mock("@/components/storeWallet", () => ({
  StoreWalletPanel: ({ onChanged }: { onChanged?: () => void }) => {
    h.changed.wallet = onChanged;
    return null;
  },
}));
vi.mock("@/components/storeReferrals", () => ({ WorkspaceReferralsPanel: () => null }));

const api = vi.mocked(adminApi);
const row = (status: string) =>
  ({
    workspace: { id: "w1", name: "Mona Store", slug: "mona", status: "active", createdAt: "2026-12-01T00:00:00Z", orderCount: 0 },
    subscription: { id: "s1", status, planName: "Pro", billingCycle: "monthly", mrr: 0, currency: "EGP" },
  }) as never;
let manual: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  api.getWorkspaceRow.mockResolvedValue(row("past_due"));
  api.listPlans.mockResolvedValue([]);
  api.listAuditLog.mockResolvedValue({ rows: [], total: 0 } as never);
  manual = vi.spyOn(apiClient, "adminGetManualSubscription").mockRejectedValue(new Error("no"));
  vi.spyOn(apiClient, "adminListWorkspaceFeatures").mockResolvedValue({ features: [], overrides: [] } as never);
  render(
    <LocaleProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={["/workspaces/w1?tab=subscription"]}>
          <Routes>
            <Route path="/workspaces/:id" element={<WorkspaceDetailPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </LocaleProvider>
  );
  await waitFor(() => expect(api.listAuditLog).toHaveBeenCalledTimes(1));
});
afterEach(() => vi.restoreAllMocks());

describe("a store's subscription tab", () => {
  it("loads the store, its subscription and its log again after a payment is recorded", async () => {
    expect(screen.getAllByText("Past due").length).toBeGreaterThan(0);
    api.getWorkspaceRow.mockResolvedValue(row("active"));
    act(() => h.changed.charges!());
    await waitFor(() => expect(screen.queryByText("Past due")).toBeNull());
    expect(manual).toHaveBeenCalledTimes(2);
    expect(api.listAuditLog).toHaveBeenCalledTimes(2);
  });

  it("loads the log again after a credit", async () => {
    act(() => h.changed.wallet!());
    await waitFor(() => expect(api.listAuditLog).toHaveBeenCalledTimes(2));
  });

  it("keeps the page when a refresh behind it fails", async () => {
    api.getWorkspaceRow.mockRejectedValue(new Error("offline"));
    await act(async () => h.changed.charges!());
    await waitFor(() => expect(api.getWorkspaceRow).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("heading", { name: /Mona Store/ })).toBeTruthy();
  });
});
