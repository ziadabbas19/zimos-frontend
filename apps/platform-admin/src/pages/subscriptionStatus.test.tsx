import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/Toast";
import { LocaleProvider } from "@/i18n/LocaleContext";
import * as adminApi from "@/lib/adminApi";
import { SubscriptionsPage } from "./SubscriptionsPage";
import { WorkspacesPage } from "./WorkspacesPage";

/** A cancelled subscription is found by its filter: the API writes "cancelled". */

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ can: () => true, user: { id: "me", platformRole: "creator" } }) }));
vi.mock("@/lib/adminApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/adminApi")>()),
  listSubscriptions: vi.fn(),
  listWorkspaceRows: vi.fn(),
}));

const api = vi.mocked(adminApi);
const sub = (id: string, status: string) => ({ id, status, workspaceId: id, workspaceName: `Store ${id}`, planId: "p", planName: "Pro", mrr: 0, currency: "EGP", billingCycle: "monthly" });
const rows = [sub("one", "active"), sub("two", "cancelled")];

beforeEach(() => {
  api.listSubscriptions.mockResolvedValue(rows as never);
  api.listWorkspaceRows.mockResolvedValue(
    rows.map((s) => ({ workspace: { id: s.id, name: s.workspaceName, slug: s.id, orderCount: 0, createdAt: "2026-12-01T00:00:00Z", defaultCurrency: "EGP" }, subscription: s })) as never
  );
});
afterEach(() => vi.clearAllMocks());

describe("the Canceled filter", () => {
  for (const [name, page] of [
    ["Subscriptions", <SubscriptionsPage key="s" />],
    ["Workspaces", <WorkspacesPage key="w" />],
  ] as const) {
    it(`on ${name} shows the cancelled subscriptions`, async () => {
      render(
        <LocaleProvider>
          <ToastProvider>
            <MemoryRouter>{page}</MemoryRouter>
          </ToastProvider>
        </LocaleProvider>
      );
      await screen.findByText("Store one");
      fireEvent.click(screen.getByRole("button", { name: /^Canceled/ }));
      expect(screen.getByText("Store two")).toBeTruthy();
      expect(screen.queryByText("Store one")).toBeNull();
    });
  }
});
