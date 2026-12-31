import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/Toast";
import { LocaleProvider } from "@/i18n/LocaleContext";
import * as adminApi from "@/lib/adminApi";
import { StoreWalletPanel } from "./storeWallet";

/** A store's balance: a credit sent again after a lost answer is the same credit; the next one is new. */

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ can: () => true, user: { id: "me" } }) }));
vi.mock("@/lib/adminApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/adminApi")>()),
  getWorkspaceWallet: vi.fn(),
  adjustWallet: vi.fn(),
  grantWalletFreeOrders: vi.fn(),
}));

const api = vi.mocked(adminApi);
const WRITTEN = { entry: { id: "e1", createdAt: "2026-12-01T10:00:00Z", note: "Launch gift" }, replayed: false } as never;
const idOf = (call: number) => api.adjustWallet.mock.calls[call][1].requestId;

function show() {
  return render(
    <LocaleProvider>
      <ToastProvider>
        <MemoryRouter>
          <StoreWalletPanel workspaceId="w1" />
        </MemoryRouter>
      </ToastProvider>
    </LocaleProvider>
  );
}

async function openCredit(amount: string, reason = "Launch gift") {
  fireEvent.click(await screen.findByRole("button", { name: "Add credit or correct" }));
  fireEvent.change(screen.getByLabelText(/Amount/), { target: { value: amount } });
  fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: reason } });
}
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

beforeEach(() => {
  sessionStorage.clear();
  api.getWorkspaceWallet.mockResolvedValue({
    wallet: { enabled: true, balance: 0, currency: "EGP", onFeePlan: false, fee: null, phase: "ok", totalToppedUp: 0, overdraft: 0, month: { fees: 0, orders: 0 } },
    ledger: { entries: [], total: 0 },
  } as never);
});
afterEach(() => vi.clearAllMocks());

describe("adding credit to a store's balance", () => {
  it("keeps the request id of a credit whose answer was lost, in a window opened again", async () => {
    api.adjustWallet.mockRejectedValueOnce(new Error("The answer was lost.")).mockResolvedValue(WRITTEN);
    const page = show();
    await openCredit("100");
    save();
    await screen.findByText("The answer was lost.");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await closed();
    // Even after the page itself was left and opened again.
    page.unmount();
    show();
    await openCredit("100", "Launch gift, again");
    save();
    await closed();
    expect(api.adjustWallet).toHaveBeenCalledTimes(2);
    expect(idOf(1)).toBe(idOf(0));
  });

  it("gives a new id to the next credit, even one of the same amount", async () => {
    api.adjustWallet.mockResolvedValue(WRITTEN);
    show();
    await openCredit("100");
    save();
    await closed();
    await openCredit("100");
    save();
    await closed();
    expect(api.adjustWallet).toHaveBeenCalledTimes(2);
    expect(idOf(1)).not.toBe(idOf(0));
  });

  it("gives another id to another amount after a lost answer", async () => {
    api.adjustWallet.mockRejectedValueOnce(new Error("The answer was lost.")).mockResolvedValue(WRITTEN);
    show();
    await openCredit("100");
    save();
    await screen.findByText("The answer was lost.");
    fireEvent.change(screen.getByLabelText(/Amount/), { target: { value: "150" } });
    save();
    await closed();
    expect(idOf(1)).not.toBe(idOf(0));
  });

  it("says so when the credit had already been written, instead of reporting a second one", async () => {
    api.adjustWallet.mockResolvedValue({ ...(WRITTEN as object), replayed: true } as never);
    show();
    await openCredit("100");
    save();
    expect(await screen.findByText(/already written.*Launch gift.*Nothing was added twice/)).toBeTruthy();
    expect(screen.queryByText("The gift was added.")).toBeNull();
  });

  it("cannot be closed while it is saving", async () => {
    let answer: (result: never) => void = () => {};
    api.adjustWallet.mockReturnValue(new Promise((resolve) => (answer = resolve)) as never);
    show();
    await openCredit("100");
    save();
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    await act(async () => answer(WRITTEN));
    await closed();
  });
});
