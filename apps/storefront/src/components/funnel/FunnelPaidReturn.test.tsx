import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ApiError } from "@store-builder/api-client";
import { StoreRouteProvider } from "@/components/StoreRoute";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { rememberPlacedOrder } from "@/lib/funnelSession";
import { FunnelCheckout, useAdvance } from "./FunnelStep";

// A funnel order paid online: the shopper comes back from the payment page to
// the step it was placed on.

const refresh = vi.hoisted(() => vi.fn());
const advances = vi.hoisted(() => ({ bodies: [] as unknown[], answer: () => ({}) as unknown }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh, prefetch: vi.fn() }),
  usePathname: () => "/f/f1/s1",
  useParams: () => ({ workspaceId: "shop" }),
  useSearchParams: () => new URLSearchParams(),
  useSelectedLayoutSegment: () => null,
}));
vi.mock("@/lib/track", () => ({ track: vi.fn(), trackPurchaseOnce: vi.fn() }));
vi.mock("@/lib/apiClient", () => ({
  // Everything else fails quietly, as it does offline.
  createStorefrontApiClient: () => new Proxy({
    request: async (path: string, opts: { body?: unknown } = {}) => {
      if (!path.endsWith("/advance")) throw new Error("offline");
      advances.bodies.push(opts.body);
      return advances.answer();
    },
  }, { get: (own, name) => (own as Record<string, unknown>)[name as string] ?? (() => Promise.reject(new Error("offline"))) }),
}));

const PRODUCT = { id: "p1", name: "Dress", slug: "dress", images: [], offers: [], variants: [{ id: "v1", sku: "D", priceAmount: 10000, currency: "EGP", inStock: true, optionValues: {} }] };

function Step() {
  const flow = useAdvance("shop", "f1", "s1", "checkout");
  return <FunnelCheckout workspaceId="shop" funnelId="f1" sessionId="s1" stepKey="checkout" sessionOrderId={null} product={PRODUCT as never} bumpOffer={null} flow={flow} />;
}
const show = () =>
  render(
    <StoreRouteProvider basePath="/store/shop">
      <StoreContextProvider locale="en" store={{ workspaceId: "shop", id: "shop", name: "Shop", currency: "EGP" } as unknown as StoreInfo}>
        <Step />
      </StoreContextProvider>
    </StoreRouteProvider>
  );

beforeEach(() => {
  localStorage.clear();
  advances.bodies = [];
  advances.answer = () => ({});
  refresh.mockReset();
});
afterEach(cleanup);

describe("a funnel step whose order is already placed", () => {
  it("goes on by itself once, with that order", async () => {
    rememberPlacedOrder("s1", { id: "o1", orderNumber: "1001", stepKey: "checkout" });
    show();
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(advances.bodies).toEqual([{ fromStepKey: "checkout", outcome: { type: "completed_checkout", orderId: "o1" } }]);
  });

  it("leads to the payment while the order is not paid", async () => {
    advances.answer = () => {
      throw new ApiError("This order has not been paid yet", 409, "FUNNEL_ORDER_NOT_PAID", null);
    };
    rememberPlacedOrder("s1", { id: "o1", orderNumber: "1001", stepKey: "checkout" });
    show();
    expect((await screen.findByRole("link", { name: "Continue to payment" })).getAttribute("href")).toBe("/store/shop/pay/o1");
    expect(screen.getByRole("alert").textContent).toContain("isn't paid yet");
    expect(screen.queryByRole("button", { name: "Continue" })).toBeNull();
  });

  it("asks again when the browser shows the page as it was left for the gateway", async () => {
    advances.answer = () => {
      throw new ApiError("This order has not been paid yet", 409, "FUNNEL_ORDER_NOT_PAID", null);
    };
    rememberPlacedOrder("s1", { id: "o1", orderNumber: "1001", stepKey: "checkout" });
    show();
    await screen.findByRole("link", { name: "Continue to payment" });
    advances.answer = () => ({});
    fireEvent(window, Object.assign(new Event("pageshow"), { persisted: true }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(advances.bodies).toHaveLength(2);
  });

  it("waits for the shopper when nothing is placed", async () => {
    show();
    expect(await screen.findByRole("button", { name: /place/i })).toBeTruthy();
    expect(advances.bodies).toEqual([]);
  });
});
