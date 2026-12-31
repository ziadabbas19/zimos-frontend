import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { resolveCheckoutForm, resolveCheckoutSettings, type Cart, type Order } from "@store-builder/api-client";
import { StoreRouteProvider } from "@/components/StoreRoute";
import { CartProvider } from "@/lib/CartProvider";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { snapshotFromOrder } from "@/lib/commerce";
import type { Locale } from "@/lib/i18n";
import { emptyOrderFormFor } from "@/lib/storeCountry";

// A store that adds tax to its prices: 100 of goods, 50 of delivery and 21 of
// tax are 171 everywhere the shopper reads a total, the tax on a line of its own.

const CART = {
  currency: "EGP",
  subtotal: 10000,
  guestToken: "cart-token",
  items: [{ id: "line1", variantId: "v1", offerId: null, quantity: 1, lineTotal: 10000, variant: { optionValues: {} }, customizations: null }],
} as unknown as Cart;

const server = vi.hoisted(() => ({ tax: { amount: 2100, inclusive: false } as unknown, bodies: [] as Record<string, unknown>[] }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/checkout",
  useParams: () => ({ workspaceId: "shop" }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/track", () => ({ track: vi.fn(), trackPurchaseOnce: vi.fn(), useTrackOnce: () => undefined }));
vi.mock("@/lib/CartProvider", async (original) => ({
  ...(await original<typeof import("@/lib/CartProvider")>()),
  useCart: () => ({ cart: CART, isLoading: false, clearCart: vi.fn(), removeItem: vi.fn(), addItem: vi.fn(), openCart: vi.fn() }),
}));
vi.mock("@/lib/apiClient", () => ({
  // Everything else fails quietly, as it does offline.
  createStorefrontApiClient: () => new Proxy({
    request: async (path: string, opts: { body?: Record<string, unknown> }) => {
      if (!path.endsWith("/shipping-quote")) throw new Error("offline");
      server.bodies.push(opts.body!);
      return { quote: { pricingMode: "rates", configured: true, amount: 5000, currency: "EGP", subtotal: 10000, destinationRequired: true, freeShipping: null, shortVariantIds: [], tax: server.tax } };
    },
  }, { get: (own, name) => (own as Record<string, unknown>)[name as string] ?? (() => Promise.reject(new Error("offline"))) }),
}));

const { default: CheckoutPage } = await import("@/app/store/[workspaceId]/checkout/page");
const { CartShippingSummary } = await import("./CartShippingSummary");
const { FunnelCheckoutTotal } = await import("@/components/funnel/FunnelCheckoutTotal");
const { ProductLanding } = await import("@/components/product/ProductLanding");
const { OrderSnapshotSummary } = await import("@/components/OrderConfirmation");
const { createStorefrontApiClient } = await import("@/lib/apiClient");

const checkout = { ...resolveCheckoutSettings(undefined), form: resolveCheckoutForm(undefined) };
const INFO = { workspaceId: "shop", id: "shop", slug: "shop", name: "Shop", currency: "EGP", logoUrl: null, phone: null, checkout, orderBump: null } as unknown as StoreInfo;
const PRODUCT = {
  id: "p1",
  name: "Dress",
  slug: "dress",
  description: "",
  images: [],
  offers: [],
  variants: [{ id: "v1", sku: "D", price: 10000, priceAmount: 10000, compareAtAmount: null, currency: "EGP", inStock: true, optionValues: {}, imageUrl: null }],
  pageSettings: { inline_checkout: true },
};
const ORDER = { id: "o1", orderNumber: "1001", currency: "EGP", subtotalAmount: "10000", discountAmount: "0", shippingAmount: "5000", taxAmount: "2100", totalAmount: "17100", items: [] } as unknown as Order;

const show = (node: React.ReactNode, locale: Locale = "en") =>
  render(
    <StoreRouteProvider basePath="">
      <StoreContextProvider locale={locale} store={INFO}>
        <CartProvider>{node}</CartProvider>
      </StoreContextProvider>
    </StoreRouteProvider>
  );
/** The summary's rows, as [label, value]. */
const rows = () => [...document.querySelectorAll("dl > div")].map((row) => [row.querySelector("dt")?.textContent, row.querySelector("dd")?.textContent?.replace(/\u00a0/g, " ")]);
const row = (label: string) => rows().find(([name]) => name === label)?.[1];

beforeEach(() => {
  server.tax = { amount: 2100, inclusive: false };
  server.bodies = [];
  localStorage.clear();
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  localStorage.setItem("zimos_ship_to_shop", "cairo");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const PLACES: Array<[string, () => unknown, string]> = [
  ["the cart", () => show(<CartShippingSummary workspaceId="shop" cart={CART} />), "Estimated total"],
  ["the checkout", () => show(<CheckoutPage />), "Estimated total"],
  [
    "the product page's own order form",
    () => {
      show(<ProductLanding workspaceId="shop" product={PRODUCT as never} bump={null} description={null} checkoutSettings={checkout as never} />);
      fireEvent.change(document.querySelector('select[autocomplete="address-level1"]')!, { target: { value: "cairo" } });
    },
    "Total",
  ],
  [
    "a funnel's checkout",
    () =>
      show(
        <FunnelCheckoutTotal client={createStorefrontApiClient()} workspaceId="shop" funnelId="f1" values={{ ...emptyOrderFormFor("EG"), governorate: "cairo" }} lines={[{ variantId: "v1", quantity: 1 }]} productName="Dress" unit={10000} bump={null} coupon={null} currency="EGP" />
      ),
    "Total",
  ],
];

describe("tax added to the prices", () => {
  it.each(PLACES)("has its line in %s, and counts in the total", async (_where, open, total) => {
    open();
    await waitFor(() => expect(row("Tax")).toMatch(/21/));
    expect(row(total)).toMatch(/171/);
  });

  it.each(PLACES)("is not mentioned in %s when the prices include it, or by an older server", async (_where, open, total) => {
    for (const tax of [{ amount: 0, inclusive: true }, undefined]) {
      server.tax = tax;
      open();
      await waitFor(() => expect(row(total)).toMatch(/150/));
      expect(row("Tax")).toBeUndefined();
      cleanup();
    }
  });

  it("is on the thank-you page's summary, in the shopper's language", () => {
    const snapshot = snapshotFromOrder(ORDER, "01012345678");
    for (const [locale, label] of [["en", "Tax"], ["ar", "الضريبة"], ["fr", "Taxes"]] as const) {
      show(<OrderSnapshotSummary snapshot={snapshot} currency="EGP" />, locale);
      expect(rows().map(([name]) => name)).toContain(label);
      cleanup();
    }
    // An order saved before the tax was kept, or placed without any.
    show(<OrderSnapshotSummary snapshot={{ ...snapshot, taxAmount: undefined }} currency="EGP" />);
    expect(row("Tax")).toBeUndefined();
  });
});
