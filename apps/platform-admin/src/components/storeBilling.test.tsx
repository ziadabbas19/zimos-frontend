import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/Toast";
import { LocaleProvider } from "@/i18n/LocaleContext";
import * as adminApi from "@/lib/adminApi";
import { apiClient } from "@/lib/apiClient";
import { ManualSubscriptionPanel } from "./storeBilling";

/** The subscription set by hand: a price in the plan's own currency, and a retry that acts once. */

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ can: () => true, user: { id: "me" } }) }));
vi.mock("@/lib/adminApi", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/adminApi")>()), listPlans: vi.fn() }));

const DATA = {
  subscription: {
    plan: { id: "p1", name: "Pro" },
    status: "active",
    phase: "ok",
    source: "manual_admin",
    billingCycle: "monthly",
    pricingKind: "paid",
    currentPeriodStart: "2026-12-01T00:00:00Z",
    currentPeriodEnd: "2099-01-01T00:00:00Z",
  },
  history: [],
};
const plan = (currency: string, monthlyPrice: number) => ({ id: "p1", name: "Pro", active: true, currency, monthlyPrice, yearlyPrice: monthlyPrice * 10 }) as never;
let act: ReturnType<typeof vi.spyOn>;

function show() {
  render(
    <LocaleProvider>
      <ToastProvider>
        <MemoryRouter>
          <ManualSubscriptionPanel workspaceId="w1" canManage />
        </MemoryRouter>
      </ToastProvider>
    </LocaleProvider>
  );
}

beforeEach(() => {
  sessionStorage.clear();
  vi.spyOn(apiClient, "adminGetManualSubscription").mockResolvedValue(DATA as never);
  act = vi.spyOn(apiClient, "adminManualSubscriptionAction").mockResolvedValue({} as never);
});
afterEach(() => vi.restoreAllMocks());

describe("activating at a price typed by hand", () => {
  // Kuwaiti dinar has three decimals, yen none, the pound two.
  for (const [currency, listPrice, typed, minor] of [
    ["KWD", 9000, "4.5", 4500],
    ["JPY", 9000, "4500", 4500],
    ["EGP", 90000, "450", 45000],
  ] as const) {
    it(`sends ${typed} ${currency} in that currency's own smallest unit`, async () => {
      vi.mocked(adminApi).listPlans.mockResolvedValue([plan(currency, listPrice)]);
      show();
      fireEvent.click(await screen.findByRole("button", { name: /Activate/ }));
      const dialog = await screen.findByRole("dialog");
      await within(dialog).findByRole("option", { name: "Pro" });
      fireEvent.change(within(dialog).getByLabelText(/^Pricing/), { target: { value: "discounted" } });
      fireEvent.change(within(dialog).getByLabelText(/^Discount by/), { target: { value: "amount" } });
      fireEvent.change(within(dialog).getByLabelText(/^Price per/), { target: { value: typed } });
      fireEvent.change(within(dialog).getByLabelText(/^Note/), { target: { value: "Agreed by phone" } });
      fireEvent.click(within(dialog).getByRole("button", { name: "Review" }));
      fireEvent.click(await within(dialog).findByRole("button", { name: "Activate" }));
      await waitFor(() => expect(act).toHaveBeenCalled());
      expect(act.mock.calls[0][2]).toMatchObject({ pricingKind: "discounted", priceOverrideAmount: minor });
    });
  }
});

describe("extending", () => {
  async function extend() {
    fireEvent.click(await screen.findByRole("button", { name: "Extend" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/^Note/), { target: { value: "Agreed by phone" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Review" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Extend" }));
    return dialog;
  }

  it("sent again from a new window after a lost answer carries the same key; the next one a new key", async () => {
    vi.mocked(adminApi).listPlans.mockResolvedValue([]);
    act.mockRejectedValueOnce(new Error("The answer was lost."));
    show();
    const dialog = await extend();
    await within(dialog).findByText("The answer was lost.");
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await extend();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await extend();
    await waitFor(() => expect(act).toHaveBeenCalledTimes(3));
    const keys = act.mock.calls.map((call) => call[3]);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });
});
