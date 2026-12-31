import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { Order, PaymentMethod } from "@store-builder/api-client";
import { snapshotFromOrder } from "@/lib/commerce";
import { StoreContextProvider } from "@/lib/StoreContext";
import { OrderSnapshotSummary } from "./OrderConfirmation";

afterEach(cleanup);

const show = (paymentMethod?: PaymentMethod) => {
  const order = { id: "o1", orderNumber: "1001", currency: "EGP", subtotalAmount: "10000", discountAmount: "0", shippingAmount: "0", totalAmount: "10000", items: [], paymentMethod } as unknown as Order;
  render(
    <StoreContextProvider locale="ar" store={null}>
      <OrderSnapshotSummary snapshot={snapshotFromOrder(order, "01012345678")} currency="EGP" />
    </StoreContextProvider>
  );
};

describe("the thank-you page's summary", () => {
  it("says pay on delivery for a cash on delivery order", () => {
    show("cod");
    expect(screen.getByText("الدفع عند الاستلام")).toBeTruthy();
  });

  it.each(["card", "wallet", "bank_transfer", undefined] as const)("does not ask for the money again after %s", (method) => {
    show(method);
    expect(screen.queryByText("الدفع عند الاستلام")).toBeNull();
  });
});
