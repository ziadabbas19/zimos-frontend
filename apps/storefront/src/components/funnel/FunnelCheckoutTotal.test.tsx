import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import type { OrderFormValues } from "@/lib/orderForm";
import type { ShippingQuoteState } from "@/lib/useShippingQuote";
import { FunnelCheckoutTotal } from "./FunnelCheckoutTotal";

/** A funnel's checkout says what will be collected at the door, shipping included, before the order is placed. */

const quote = vi.hoisted(() => ({ state: null as unknown, asked: [] as Record<string, unknown>[] }));
vi.mock("@/lib/useShippingQuote", () => ({
  useShippingQuote: (args: Record<string, unknown>) => {
    quote.asked.push(args);
    return quote.state;
  },
}));

const NO_EXTRAS = { automaticDiscount: null, minimumOrder: null, bundleDiscountAmount: 0 };
const state = (over: Partial<ShippingQuoteState>) =>
  ({ line: { kind: "on_confirmation" }, amount: 0, freeShipping: null, extras: NO_EXTRAS, rewards: null, lineSavings: 0, stale: false, ...over }) as ShippingQuoteState;

function show(over: { store?: Partial<StoreInfo>; values?: Partial<OrderFormValues>; coupon?: unknown } = {}) {
  render(
    <StoreContextProvider locale="en" store={{ currency: "EGP", ...over.store } as StoreInfo}>
      <FunnelCheckoutTotal
        client={{} as never}
        workspaceId="ws"
        funnelId="fn"
        values={{ governorate: "GZ", country: "EG", deliveryMethod: "", deliveryZoneId: "", ...over.values } as OrderFormValues}
        lines={[{ variantId: "v", quantity: 1 }]}
        productName="Shirt"
        unit={95000}
        bump={null}
        coupon={(over.coupon ?? null) as never}
        currency="EGP"
      />
    </StoreContextProvider>
  );
  return document.querySelector("[data-funnel-total]")!.textContent!.replace(/\u00a0/g, " ");
}

afterEach(() => {
  cleanup();
  quote.asked = [];
});

describe("FunnelCheckoutTotal", () => {
  it("adds the funnel's own shipping to the total", () => {
    quote.state = state({ line: { kind: "amount", amount: 6000 }, amount: 6000 });
    const text = show();
    expect(text).toContain("60");
    expect(text).toMatch(/1,010/);
    expect(quote.asked[0]).toMatchObject({ funnelId: "fn", governorate: "GZ" });
  });

  it("asks for the governorate instead of a total that leaves shipping out silently", () => {
    quote.state = state({ line: { kind: "pick_governorate" } });
    expect(show({ values: { governorate: "" } })).toMatch(/after you choose your area/);
  });

  it("charges the chosen delivery area's fee", () => {
    quote.state = state({ line: { kind: "amount", amount: 6000 }, amount: 6000 });
    const store = { delivery: { pickup: null, zones: [{ id: "z1", feeAmount: 3500 }] } } as unknown as Partial<StoreInfo>;
    expect(show({ store, values: { deliveryZoneId: "z1" } })).toMatch(/985/);
  });

  it("takes a code off, and a free-shipping code takes off the shipping", () => {
    quote.state = state({ line: { kind: "amount", amount: 6000 }, amount: 6000 });
    expect(show({ coupon: { valid: true, code: "TEN", type: "percentage", amount: 9500 } })).toMatch(/915/);
    cleanup();
    expect(show({ coupon: { valid: true, code: "SHIP", type: "free_shipping", amount: 0 } })).toMatch(/Free/);
    expect(screen.getAllByText(/950/).length).toBeGreaterThan(1);
  });
});
