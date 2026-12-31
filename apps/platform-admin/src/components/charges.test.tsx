import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AdminCharge } from "@store-builder/api-client";
import { ToastProvider } from "@/components/Toast";
import { LocaleProvider } from "@/i18n/LocaleContext";
import * as adminApi from "@/lib/adminApi";
import { SubscriptionCharges } from "./charges";

/** Recording money by hand: what it does to a due charge, and to a void one, is not the same. */

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ can: () => true, user: { id: "me" } }) }));
vi.mock("@/lib/adminApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/adminApi")>()),
  listCharges: vi.fn(),
  recordPayment: vi.fn(),
  grantSpecialTerms: vi.fn(),
}));

const api = vi.mocked(adminApi);
const charge = (over: Partial<AdminCharge>) =>
  ({
    id: "c1",
    status: "pending",
    periodStart: "2026-12-01T00:00:00Z",
    periodEnd: "2027-01-01T00:00:00Z",
    amountDue: 30000,
    discountAmount: 0,
    amountPaid: null,
    currency: "EGP",
    payableNow: null,
    commission: null,
    ...over,
  }) as AdminCharge;

function show(charges: AdminCharge[], onChanged?: () => void) {
  api.listCharges.mockResolvedValue({ subscription: { billingCycle: "monthly", planPrices: null, referralCode: null }, specialTerms: [], nextCharge: null, charges } as never);
  render(
    <LocaleProvider>
      <ToastProvider>
        <MemoryRouter>
          <SubscriptionCharges workspaceId="w1" onChanged={onChanged} />
        </MemoryRouter>
      </ToastProvider>
    </LocaleProvider>
  );
}
afterEach(() => vi.clearAllMocks());

describe("recording a payment", () => {
  it("on a due charge says the subscription becomes active, and tells the page", async () => {
    const onChanged = vi.fn();
    api.recordPayment.mockResolvedValue({ charge: charge({ status: "paid" }), referralCodeLapsed: false } as never);
    show([charge({})], onChanged);
    fireEvent.click(await screen.findByRole("button", { name: /Record payment/ }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/the subscription becomes active/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: /Record payment/ }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
  });

  it("on a void charge never says the subscription will start", async () => {
    api.recordPayment.mockResolvedValue({ charge: charge({ status: "void", amountPaid: 30000 }), referralCodeLapsed: false } as never);
    show([charge({ status: "void", voidReason: "voided_by_admin" })]);
    expect(await screen.findByRole("button", { name: /Record late payment/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Record payment/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Record late payment/ }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).queryByText(/the subscription becomes active/)).toBeNull();
    expect(within(dialog).getByText(/does not start or renew the subscription.*prepaid balance/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: /Record/ }));
    expect(await screen.findByText(/The charge stays void/)).toBeTruthy();
  });

  it("is not offered again on a void charge whose money was already recorded", async () => {
    show([charge({ status: "void", voidReason: "expired", amountPaid: 30000 })]);
    await screen.findByText("Expired unpaid, not due");
    expect(screen.queryByRole("button", { name: /Record/ })).toBeNull();
  });
});

describe("granting special terms", () => {
  it("a second try after a lost answer carries the same id, and the next grant a new one", async () => {
    show([]);
    const grant = async (note: string) => {
      fireEvent.click(await screen.findByRole("button", { name: "Grant special terms" }));
      const dialog = screen.getByRole("dialog");
      fireEvent.change(within(dialog).getByLabelText(/Note/), { target: { value: note } });
      const calls = api.grantSpecialTerms.mock.calls.length;
      fireEvent.click(within(dialog).getByRole("button", { name: "Grant" }));
      await waitFor(() => expect(api.grantSpecialTerms.mock.calls.length).toBe(calls + 1));
      return api.grantSpecialTerms.mock.calls[calls][2];
    };
    api.grantSpecialTerms.mockRejectedValueOnce(new Error("no answer"));
    const first = await grant("Launch promo");
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));

    const term = { id: "t1", kind: "free_months", months: 1, endsAt: "2027-02-01T00:00:00Z" };
    api.grantSpecialTerms.mockResolvedValue({ subscription: { billingCycle: "monthly", planPrices: null, referralCode: null }, specialTerms: [], nextCharge: null, charges: [], term, replayed: true } as never);
    expect(first).toBeTruthy();
    expect(await grant("Launch promo")).toBe(first);
    expect(await screen.findByText(/nothing was done twice/)).toBeTruthy();
    expect(await grant("Launch promo")).not.toBe(first);
  });
});
