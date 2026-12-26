import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { getDictionary } from "@/lib/i18n";
import { ShippingPaid } from "./ShippingPaid";

const STORE = { workspaceId: "ws1", id: "ws1", slug: "shop", name: "Shop", currency: "EGP", logoUrl: null, phone: null, checkout: {}, orderBump: null } as unknown as StoreInfo;
const t = getDictionary("en");
const says = (amount: number | string, pending?: boolean) =>
  render(
    <StoreContextProvider locale="en" store={STORE}>
      <ShippingPaid amount={amount} pending={pending} currency="EGP" />
    </StoreContextProvider>
  ).container.textContent;

afterEach(cleanup);

describe("an order's shipping row", () => {
  it("does not call a delivery the store has no price for free", () => {
    expect(says(0, true)).toBe(t.checkout.shippingOnConfirmation);
  });

  it("says free when it is, and the price when there is one", () => {
    expect(says("0", false)).toBe(t.checkout.shippingFree);
    expect(says("6000", true)).toContain("60.00");
  });
});
