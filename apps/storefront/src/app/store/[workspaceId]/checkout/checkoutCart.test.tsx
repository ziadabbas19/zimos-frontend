import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ApiError, resolveCheckoutForm, resolveCheckoutSettings, type Cart } from "@store-builder/api-client";
import { StoreRouteProvider } from "@/components/StoreRoute";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { getDictionary, type Locale } from "@/lib/i18n";
import { storeCoupon } from "@/lib/storedCoupon";

// The checkout's codes and its lines, against a server that prices them: 100 of goods and 50 of delivery.

const server = vi.hoisted(() => ({
  coupon: (code: string): unknown => ({ valid: true, code, type: "percentage", amount: 1000, subtotal: 10000, reason: null }),
  automatic: null as unknown,
  sent: [] as Record<string, unknown>[],
  previewed: [] as string[],
  previewedItems: [] as unknown[],
  quoted: [] as Record<string, unknown>[],
  refusal: null as Error | null,
}));
const cartOf = (line: Record<string, unknown> = {}) =>
  ({
    currency: "EGP",
    subtotal: 10000,
    guestToken: "cart-token",
    items: [{ id: "line1", variantId: "v1", offerId: null, quantity: 1, lineTotal: 10000, variant: { optionValues: {} }, customizations: null, ...line }],
  }) as unknown as Cart;
const shop = vi.hoisted(() => ({ cart: null as unknown, removeItem: vi.fn(async () => {}), refreshCart: vi.fn(async () => {}) }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/checkout",
  useParams: () => ({ workspaceId: "shop" }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/track", () => ({ track: vi.fn(), trackPurchaseOnce: vi.fn(), useTrackOnce: () => undefined }));
vi.mock("@/lib/CartProvider", () => ({
  useCart: () => ({ cart: shop.cart, isLoading: false, clearCart: vi.fn(), removeItem: shop.removeItem, refreshCart: shop.refreshCart, addItem: vi.fn() }),
}));
vi.mock("@/lib/apiClient", () => {
  const client = {
    request: async (path: string, opts: { body?: Record<string, unknown> }) => {
      if (path.endsWith("/coupon-preview")) {
        server.previewed.push(String(opts.body!.code));
        server.previewedItems.push(opts.body!.items);
        return { coupon: server.coupon(String(opts.body!.code)) };
      }
      if (!path.endsWith("/shipping-quote")) throw new Error("offline");
      server.quoted.push(opts.body!);
      return { quote: { pricingMode: "rates", configured: true, amount: 5000, currency: "EGP", subtotal: 10000, destinationRequired: true, freeShipping: null, shortVariantIds: [], automaticDiscount: server.automatic } };
    },
  };
  return { createStorefrontApiClient: () => new Proxy(client, { get: (own, name) => (own as Record<string, unknown>)[name as string] ?? (() => Promise.reject(new Error("offline"))) }) };
});
vi.mock("@/lib/placeOrder", async (original) => ({
  ...(await original<typeof import("@/lib/placeOrder")>()),
  placeCodOrder: async ({ payload }: { payload: Record<string, unknown> }) => {
    server.sent.push(payload);
    if (server.refusal) throw server.refusal;
    return new Promise(() => {});
  },
}));

const { default: CheckoutPage } = await import("./page");

const form = resolveCheckoutForm(undefined);
const storeOf = (codes = true) =>
  ({ workspaceId: "shop", id: "shop", slug: "shop", name: "Shop", currency: "EGP", logoUrl: null, phone: null, checkout: { ...resolveCheckoutSettings(undefined), form: { ...form, allow_discount_codes: codes } }, orderBump: null }) as unknown as StoreInfo;

const show = (locale: Locale = "en", codes = true) =>
  render(
    <StoreRouteProvider basePath="">
      <StoreContextProvider locale={locale} store={storeOf(codes)}>
        <CheckoutPage />
      </StoreContextProvider>
    </StoreRouteProvider>
  );
const row = (label: string) =>
  [...document.querySelectorAll("dl > div")].find((r) => r.querySelector("dt")?.textContent === label)?.querySelector("dd")?.textContent;
const type = (code: string) => {
  const field = document.getElementById("discount-code")!;
  fireEvent.change(field, { target: { value: code } });
  fireEvent.keyDown(field, { key: "Enter" });
};
const place = () => {
  for (const [name, value] of Object.entries({ fullName: "Salma Nabil", phone: "01012345678", governorate: "cairo", city: "Nasr City", address: "12 Abbas" }))
    fireEvent.change(document.getElementById(`checkout-${name}`)!, { target: { value } });
  fireEvent.click(screen.getAllByRole("button", { hidden: true }).find((b) => b.getAttribute("type") === "submit")!);
};

beforeEach(() => {
  Object.assign(server, {
    coupon: (code: string) => ({ valid: true, code, type: "percentage", amount: 1000, subtotal: 10000, reason: null }),
    automatic: null,
    sent: [],
    previewed: [],
    previewedItems: [],
    quoted: [],
    refusal: null,
  });
  shop.cart = cartOf();
  shop.removeItem.mockClear();
  shop.refreshCart.mockClear();
  localStorage.clear();
  localStorage.setItem("zimos_ship_to_shop", "cairo");
});
afterEach(cleanup);

describe("a discount code at checkout", () => {
  it("says what it takes off, and the total is what the order will be charged", async () => {
    show();
    await waitFor(() => expect(row("Estimated total")).toMatch(/150/));
    type("save10");
    await waitFor(() => expect(row("Coupon SAVE10")).toMatch(/10/));
    expect(row("Estimated total")).toMatch(/140/);
    place();
    await waitFor(() => expect(server.sent[0]?.discountCode).toBe("SAVE10"));
  });

  it("says why a code does not apply, and leaves it out of the order", async () => {
    server.coupon = (code) => ({ valid: false, code, type: null, amount: 0, subtotal: 10000, reason: "DISCOUNT_EXPIRED" });
    show("ar");
    type("old");
    await screen.findByText("انتهت صلاحية هذا الكود.");
    expect(row(getDictionary("ar").checkout.totalEstimate)).toMatch(/150|١٥٠/);
    place();
    await waitFor(() => expect(server.sent).toHaveLength(1));
    expect(server.sent[0].discountCode).toBeUndefined();
  });

  it("a stale link's code never refuses the order", async () => {
    storeCoupon("shop", "SUMMER");
    server.coupon = (code) => ({ valid: false, code, type: null, amount: 0, subtotal: 10000, reason: "DISCOUNT_USAGE_LIMIT_REACHED" });
    show();
    await screen.findByText("This code has been used up.");
    place();
    await waitFor(() => expect(server.sent).toHaveLength(1));
    expect(server.sent[0].discountCode).toBeUndefined();
  });

  it("a code refused with the order is let go, so the next press goes without it", async () => {
    storeCoupon("shop", "ONCE");
    server.refusal = new ApiError("You have already used this code", 422, "DISCOUNT_PER_CUSTOMER_LIMIT_REACHED", null);
    show();
    await waitFor(() => expect(row("Coupon ONCE")).toBeTruthy());
    place();
    await waitFor(() => expect(server.sent[0]?.discountCode).toBe("ONCE"));
    expect((await screen.findAllByText("You've already used this code.")).length).toBeGreaterThan(0);
    server.refusal = null;
    fireEvent.click(screen.getAllByRole("button", { hidden: true }).find((b) => b.getAttribute("type") === "submit")!);
    await waitFor(() => expect(server.sent).toHaveLength(2));
    expect(server.sent[1].discountCode).toBeUndefined();
  });

  it("is previewed with the priced options in the cart, and shown", async () => {
    shop.cart = cartOf({ options: [{ groupId: "g", name: "Size", choices: [{ choiceId: "c", name: "Large", priceDeltaAmount: 500 }] }] });
    show();
    type("save10");
    await waitFor(() => expect(row("Coupon SAVE10")).toMatch(/10/));
    expect(server.previewedItems.at(-1)).toEqual([{ variantId: "v1", quantity: 1, options: [{ groupId: "g", choiceIds: ["c"] }] }]);
    await waitFor(() => expect(server.quoted.at(-1)?.discountCode).toBe("SAVE10"));
    place();
    await waitFor(() => expect(server.sent[0]?.discountCode).toBe("SAVE10"));
  });

  it("counts for nothing in a store that takes no codes: the automatic discount shows, as it is charged", async () => {
    storeCoupon("shop", "SUMMER");
    server.automatic = { name: "Sale", amount: 2000 };
    show("en", false);
    await waitFor(() => expect(row("Estimated total")).toMatch(/130/));
    place();
    await waitFor(() => expect(server.sent).toHaveLength(1));
    expect(server.sent[0].discountCode).toBeUndefined();
  });
});

describe("a line the store no longer sells", () => {
  it.each(["ar", "en"] as const)("is named, holds the order, and can be removed (%s)", async (locale) => {
    shop.cart = cartOf({ unavailable: true, lineTotal: 0 });
    show(locale);
    const t = getDictionary(locale);
    expect(screen.getByText(t.cart.lineUnavailable)).toBeTruthy();
    expect(screen.getByText(t.cart.checkoutBlocked)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: t.cart.remove }));
    expect(shop.removeItem).toHaveBeenCalledWith("line1");
  });

  it("found only as the order is placed: said in the shopper's language, and the cart is read again to show it", async () => {
    server.refusal = new ApiError("An item in the cart is no longer available", 422, "CART_ITEM_UNAVAILABLE", [{ itemId: "line1", variantId: "v1" }]);
    show("ar");
    place();
    expect((await screen.findAllByText(getDictionary("ar").form.errors.cartItemGone)).length).toBeGreaterThan(0);
    expect(shop.refreshCart).toHaveBeenCalled();
  });
});
