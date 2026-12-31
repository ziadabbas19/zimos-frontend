import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { resolveCheckoutForm, resolveCheckoutSettings } from "@store-builder/api-client";
import { StoreRouteProvider } from "@/components/StoreRoute";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { FunnelCheckout, useAdvance } from "./FunnelStep";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/f/f1/s1",
  useParams: () => ({ workspaceId: "shop" }),
  useSearchParams: () => new URLSearchParams(),
  useSelectedLayoutSegment: () => null,
}));
vi.mock("@/lib/track", () => ({ track: vi.fn(), trackPurchaseOnce: vi.fn() }));
// Every request fails quietly, as it does offline.
vi.mock("@/lib/apiClient", () => ({ createStorefrontApiClient: () => new Proxy({}, { get: () => () => Promise.reject(new Error("offline")) }) }));

const PRODUCT = { id: "p1", name: "Dress", slug: "dress", images: [], offers: [], variants: [{ id: "v1", sku: "D", priceAmount: 10000, currency: "EGP", inStock: true, optionValues: {} }] };

function Step() {
  const flow = useAdvance("shop", "f1", "s1", "checkout");
  return <FunnelCheckout workspaceId="shop" funnelId="f1" sessionId="s1" stepKey="checkout" sessionOrderId={null} product={PRODUCT as never} bumpOffer={null} flow={flow} />;
}

afterEach(cleanup);

it("Enter in a funnel's discount box applies the code, and does not send the order form", () => {
  const checkout = resolveCheckoutSettings(undefined);
  const store = { workspaceId: "shop", id: "shop", name: "Shop", currency: "EGP", checkout: { ...checkout, form: { ...resolveCheckoutForm(checkout), allow_discount_codes: true } } };
  render(
    <StoreRouteProvider basePath="/store/shop">
      <StoreContextProvider locale="en" store={store as unknown as StoreInfo}>
        <Step />
      </StoreContextProvider>
    </StoreRouteProvider>
  );
  const box = screen.getByLabelText("Discount code");
  fireEvent.change(box, { target: { value: "summer" } });
  // false: the browser's own answer to Enter, sending the form, is stopped.
  expect(fireEvent.keyDown(box, { key: "Enter" })).toBe(false);
  expect(screen.getByRole("button", { name: /remove/i })).toBeTruthy();
  expect(screen.queryByLabelText("Discount code")).toBeNull();
});
