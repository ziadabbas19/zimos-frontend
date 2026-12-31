import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { ApiError } from "@store-builder/api-client";
import { getOrderSnapshot, saveOrderSnapshot, type OrderSnapshot } from "@/lib/commerce";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";

// Paying an online order on delivery instead, when the store wants the phone
// verified first: the switch answers 428 OTP_REQUIRED and a code goes to the
// order's phone; the code comes back in the same switch.

const getOrderPayment = vi.fn();
const switchOrderToCod = vi.fn();
const retryOrderPayment = vi.fn();
const replace = vi.fn();
const back = vi.hoisted(() => ({ path: null as string | null }));
const purchase = vi.hoisted(() => vi.fn());
vi.mock("@/lib/track", () => ({ track: vi.fn(), trackPurchaseOnce: purchase }));

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: "ws1", orderId: "o1" }),
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/components/StoreRoute", () => ({
  StoreLink: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  useStoreBasePath: () => "/store/ws1",
}));

vi.mock("@/lib/payments", async (original) => ({
  ...(await original<typeof import("@/lib/payments")>()),
  getPaymentToken: () => "pay-token",
  getPaymentReturn: () => back.path,
  paymentPageUrl: () => "/store/ws1/pay/o1",
  usePreviewToken: () => undefined,
}));

vi.mock("@/lib/apiClient", () => ({
  createStorefrontApiClient: () => ({ getOrderPayment, switchOrderToCod, retryOrderPayment }),
}));

const { default: PayPage } = await import("./page");

const STORE: StoreInfo = {
  workspaceId: "ws1",
  id: "ws1",
  slug: "shop",
  name: "Shop",
  currency: "EGP",
  logoUrl: null,
  phone: null,
  checkout: { email: "optional", postal_code: "hidden", notes: "optional" },
  orderBump: null,
};

const awaiting = {
  orderId: "o1",
  orderNumber: "1001",
  status: "awaiting_payment",
  financialState: "pending",
  paymentMethod: "card",
  totalAmount: 20000,
  amountPaid: 0,
  currency: "EGP",
  expiresAt: null,
  testMode: false,
  attempt: { id: "a1", status: "failed", provider: "paymob", method: "card", mode: "live", redirectUrl: null, failureReason: null, createdAt: "2026-10-26T10:00:00Z" },
  canRetry: false,
  retriesLeft: 0,
  canSwitchToCod: true,
  methods: [],
};

const otpRequired = () =>
  new ApiError("Enter the code we sent to your phone to place the order", 428, "OTP_REQUIRED", {
    error: { code: "OTP_REQUIRED", details: { channel: "whatsapp", codeLength: 4, resendAfterSeconds: 60, phoneHint: "•••••••5678" } },
  });

afterEach(() => {
  cleanup();
  getOrderPayment.mockReset();
  switchOrderToCod.mockReset();
  replace.mockReset();
  purchase.mockReset();
  back.path = null;
  localStorage.clear();
  vi.useRealTimers();
});

function renderPage() {
  return render(
    <StoreContextProvider locale="en" store={STORE}>
      <PayPage />
    </StoreContextProvider>
  );
}

describe("switching to cash on delivery", () => {
  it("asks for the code the store sent, then switches with it", async () => {
    getOrderPayment.mockResolvedValue(awaiting);
    switchOrderToCod.mockRejectedValueOnce(otpRequired()).mockResolvedValueOnce({ ...awaiting, status: "cod", paymentMethod: "cod" });
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "Pay cash on delivery instead" }));
    expect(await screen.findByText("Confirm your phone number first")).toBeTruthy();
    expect(screen.getByText(/ending •••••••5678/)).toBeTruthy();
    expect(switchOrderToCod).toHaveBeenLastCalledWith("ws1", "o1", "pay-token", undefined, undefined);

    fireEvent.change(screen.getByLabelText("Code"), { target: { value: "12a34" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm and pay on delivery" }));
    await waitFor(() => expect(switchOrderToCod).toHaveBeenLastCalledWith("ws1", "o1", "pay-token", undefined, "1234"));
    expect(await screen.findByText("Done. You'll pay cash on delivery.")).toBeTruthy();
  });

  it("takes the code in Arabic digits", async () => {
    getOrderPayment.mockResolvedValue(awaiting);
    switchOrderToCod.mockRejectedValueOnce(otpRequired()).mockResolvedValueOnce({ ...awaiting, status: "cod", paymentMethod: "cod" });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Pay cash on delivery instead" }));
    fireEvent.change(await screen.findByLabelText("Code"), { target: { value: "١٢٣٤" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm and pay on delivery" }));
    await waitFor(() => expect(switchOrderToCod).toHaveBeenLastCalledWith("ws1", "o1", "pay-token", undefined, "1234"));
  });

  it("says when the code is wrong, and keeps the code step open", async () => {
    getOrderPayment.mockResolvedValue(awaiting);
    switchOrderToCod
      .mockRejectedValueOnce(otpRequired())
      .mockRejectedValueOnce(new ApiError("That code is not valid", 422, "INVALID_CODE", { error: { code: "INVALID_CODE" } }));
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "Pay cash on delivery instead" }));
    fireEvent.change(await screen.findByLabelText("Code"), { target: { value: "0000" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm and pay on delivery" }));
    expect((await screen.findByRole("alert")).textContent).toContain("That code isn't right");
    expect(screen.getByRole("button", { name: "Send the code again" })).toBeTruthy();
  });
});

const paid = { ...awaiting, status: "paid", canSwitchToCod: false };
const pending = { ...awaiting, attempt: { ...awaiting.attempt, status: "initialized" } };
const SAVED = { id: "o1", orderNumber: "1001", phone: "01012345678", currency: "EGP", createdAt: "", subtotalAmount: 20000, discountAmount: 0, shippingAmount: 0, totalAmount: 20000, paymentMethod: "card", items: [{ name: "Mug", options: "", quantity: 2, lineTotal: 20000 }], productIds: ["p1"], contentIds: ["sku1"] } as OrderSnapshot;

describe("an order that is paid", () => {
  it("goes back into the funnel it was placed in", async () => {
    back.path = "/f/f1/s1#funnel-actions";
    getOrderPayment.mockResolvedValue(paid);
    renderPage();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/store/ws1/f/f1/s1#funnel-actions"));
    expect(screen.getByRole("link", { name: "Continue" }).getAttribute("href")).toBe("/f/f1/s1#funnel-actions");
  });

  it("leads to the order when it was not placed in a funnel", async () => {
    getOrderPayment.mockResolvedValue(paid);
    renderPage();
    expect((await screen.findByRole("link", { name: "View your order" })).getAttribute("href")).toBe("/orders/o1?number=1001");
    expect(replace).not.toHaveBeenCalled();
  });

  it("is reported to the pixels here, with what was bought", async () => {
    saveOrderSnapshot("ws1", SAVED);
    getOrderPayment.mockResolvedValue(paid);
    renderPage();
    await waitFor(() => expect(purchase).toHaveBeenCalledWith("o1", { valueMinor: 20000, currency: "EGP", contentIds: ["sku1"], numItems: 2 }));
  });

  it("is not reported while it is unpaid, nor for a test payment", async () => {
    getOrderPayment.mockResolvedValue(awaiting);
    renderPage();
    await screen.findByText("The payment didn't go through.");
    cleanup();
    getOrderPayment.mockResolvedValue({ ...paid, testMode: true });
    renderPage();
    await screen.findByText("Payment received. Thank you!");
    expect(purchase).not.toHaveBeenCalled();
  });

  it("is kept as cash on delivery when the shopper changed to it", async () => {
    saveOrderSnapshot("ws1", SAVED);
    getOrderPayment.mockResolvedValue({ ...awaiting, status: "cod" });
    renderPage();
    await screen.findByText("Done. You'll pay cash on delivery.");
    await waitFor(() => expect(getOrderSnapshot("ws1", "o1")?.paymentMethod).toBe("cod"));
  });
});

describe("an order cancelled unpaid", () => {
  it("is forgotten by the funnel it was placed in, and leads back to it", async () => {
    back.path = "/f/f1/s1#funnel-actions";
    localStorage.setItem("zimos_funnel_placed_s1", JSON.stringify({ id: "o1", orderNumber: "1001", stepKey: "k1" }));
    sessionStorage.setItem("zimos_pay_waiting_ws1", "o1");
    localStorage.setItem("zimos_funnel_placed_s2", JSON.stringify({ id: "o2", orderNumber: "1002", stepKey: "k1" }));
    getOrderPayment.mockResolvedValue({ ...awaiting, status: "expired" });
    renderPage();
    expect((await screen.findByRole("link", { name: "Back to store" })).getAttribute("href")).toBe("/f/f1/s1#funnel-actions");
    expect(localStorage.getItem("zimos_funnel_placed_s1")).toBeNull();
    expect(sessionStorage.getItem("zimos_pay_waiting_ws1")).toBeNull();
    expect(localStorage.getItem("zimos_funnel_placed_s2")).not.toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("waiting for the payment", () => {
  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it("asks again after a check that failed", async () => {
    vi.useFakeTimers();
    getOrderPayment.mockResolvedValueOnce(pending).mockRejectedValueOnce(new TypeError("offline")).mockResolvedValue(paid);
    renderPage();
    await pass(0);
    await pass(3000);
    expect(getOrderPayment).toHaveBeenCalledTimes(2);
    await pass(3000);
    expect(screen.getByText("Payment received. Thank you!")).toBeTruthy();
  });

  it("stops after two minutes, says so, and asks again when the shopper wants", async () => {
    vi.useFakeTimers();
    getOrderPayment.mockResolvedValue(pending);
    renderPage();
    await pass(0);
    expect(screen.queryByRole("button", { name: "Check again" })).toBeNull();
    for (let i = 0; i < 45; i += 1) await pass(3000);
    const asked = getOrderPayment.mock.calls.length;
    await pass(9000);
    expect(getOrderPayment).toHaveBeenCalledTimes(asked);
    expect(screen.getByText(/No confirmation yet/)).toBeTruthy();
    getOrderPayment.mockResolvedValue(paid);
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    await pass(0);
    expect(screen.getByText("Payment received. Thank you!")).toBeTruthy();
  });

  it("offers another try when the first check fails", async () => {
    getOrderPayment.mockRejectedValueOnce(new TypeError("offline")).mockResolvedValue(paid);
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Check again" }));
    expect(await screen.findByText("Payment received. Thank you!")).toBeTruthy();
  });
});

describe("back from the gateway to the page as it was left", () => {
  it("answers again, and asks whether the payment went through", async () => {
    getOrderPayment.mockResolvedValue({ ...awaiting, canRetry: true, methods: [{ id: "card", provider: "paymob", method: "card", mode: "live" }] });
    // An address of this very page, so the test's window stays where it is.
    retryOrderPayment.mockResolvedValue({ ...awaiting, canRetry: true, methods: [{ id: "card", provider: "paymob", method: "card", mode: "live" }], attempt: { ...awaiting.attempt, redirectUrl: "#gateway" } });
    renderPage();
    const pay = (await screen.findByRole("button", { name: /again|card/i })) as HTMLButtonElement;
    fireEvent.click(pay);
    await waitFor(() => expect(window.location.hash).toBe("#gateway"));
    expect(pay.disabled).toBe(true);
    getOrderPayment.mockResolvedValue(paid);
    fireEvent(window, Object.assign(new Event("pageshow"), { persisted: true }));
    expect(await screen.findByText("Payment received. Thank you!")).toBeTruthy();
  });
});
