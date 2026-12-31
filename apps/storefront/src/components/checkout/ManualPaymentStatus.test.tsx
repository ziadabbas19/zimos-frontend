import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ApiError } from "@store-builder/api-client";
import { saveOrderSnapshot, type OrderSnapshot } from "@/lib/commerce";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { ManualPaymentStatus } from "./ManualPayment";

const read = vi.fn();
vi.mock("@/lib/payments", () => ({ getPaymentToken: () => "pay-token" }));
vi.mock("@/lib/apiClient", () => ({ createStorefrontApiClient: () => ({ getShopperManualPayment: read }) }));

const show = (locale: "ar" | "en" | "fr" = "en") =>
  render(
    <StoreContextProvider locale={locale} store={{ workspaceId: "ws1", id: "ws1", name: "Shop", currency: "EGP" } as unknown as StoreInfo}>
      <ManualPaymentStatus workspaceId="ws1" orderId="o1" />
    </StoreContextProvider>
  );
const settled = () => act(async () => {});

beforeEach(() => {
  localStorage.clear();
  read.mockReset();
});
afterEach(cleanup);

it("says that the payment details did not load, and asks again", async () => {
  read.mockRejectedValueOnce(new ApiError("Internal error", 500)).mockResolvedValue({ status: "submitted", canSubmit: false });
  show();
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await screen.findByText(/We received your payment proof/)).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

it.each([
  ["ar", "تعذّر تحميل بيانات الدفع."],
  ["fr", "Les informations de paiement ne se sont pas chargées."],
] as const)("says it in %s", async (locale, words) => {
  read.mockRejectedValue(new TypeError("offline"));
  show(locale);
  expect(await screen.findByText(words)).toBeTruthy();
});

it("shows nothing for an order that has no such payment", async () => {
  read.mockRejectedValue(new ApiError("Order not found", 404));
  const { container } = show();
  await settled();
  expect(container.textContent).toBe("");
});

it("shows nothing for an order this phone knows was paid another way", async () => {
  saveOrderSnapshot("ws1", { id: "o1", orderNumber: "1001", totalAmount: 20000, currency: "EGP", items: [], paymentMethod: "card" } as unknown as OrderSnapshot);
  read.mockRejectedValue(new TypeError("offline"));
  const { container } = show();
  await settled();
  expect(container.textContent).toBe("");
});
