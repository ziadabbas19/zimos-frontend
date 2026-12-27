import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { resolveCheckoutForm, resolveCheckoutSettings } from "@store-builder/api-client";
import { StoreRouteProvider } from "@/components/StoreRoute";
import { CartProvider } from "@/lib/CartProvider";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/products/dress",
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/apiClient", () => ({ createStorefrontApiClient: () => new Proxy({}, { get: () => vi.fn(async () => ({})) }) }));

import { ProductLanding } from "./ProductLanding";

const INFO = { workspaceId: "shop", id: "shop", slug: "shop", name: "Shop", currency: "EGP", logoUrl: null, phone: null, checkout: {}, orderBump: null } as unknown as StoreInfo;
const variant = (color: string, inStock = true) => ({ id: `v-${color}`, sku: color, price: 100000, compareAtPrice: null, currency: "EGP", inStock, optionValues: { Colour: color }, imageUrl: null });

function show({ autoSelect = false, stock = [true, true] } = {}) {
  const product = {
    id: "p1",
    name: "Dress",
    slug: "dress",
    description: "",
    images: [],
    offers: [],
    variants: [variant("Navy", stock[0]), variant("Pink", stock[1])],
    pageSettings: { auto_select_variant: autoSelect },
  };
  const checkout = { ...resolveCheckoutSettings(undefined), form: resolveCheckoutForm(undefined) };
  return render(
    <StoreRouteProvider basePath="">
      <StoreContextProvider locale="en" store={INFO}>
        <CartProvider>
          <ProductLanding workspaceId="shop" product={product as never} bump={null} checkoutSettings={checkout as never} />
        </CartProvider>
      </StoreContextProvider>
    </StoreRouteProvider>
  );
}

const scrolled = vi.fn();
beforeEach(() => {
  Element.prototype.scrollIntoView = scrolled;
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  scrolled.mockReset();
  push.mockReset();
});

const colour = () => screen.getByRole("group", { name: /Colour/ });

describe("the product page before a colour is chosen (auto-select off)", () => {
  it("asks for the options in place of saying the product is unavailable", () => {
    show();
    expect(screen.queryByText("Currently unavailable")).toBeNull();
    expect(screen.getByRole("button", { name: "Choose options" })).toHaveProperty("disabled", false);
  });

  it("leads a press on Order now to the colour, and says so there until one is chosen", () => {
    show();
    fireEvent.click(screen.getAllByRole("button", { name: /Order now/ })[0]);
    expect(scrolled.mock.contexts[0]).toBe(colour());
    expect(within(colour()).getByRole("alert").textContent).toBe("Choose Colour");
    expect(colour().contains(document.activeElement)).toBe(true);
    expect(push).not.toHaveBeenCalled();

    fireEvent.click(within(colour()).getAllByRole("button")[0]);
    expect(within(colour()).getByRole("alert").textContent).toBe("");
    expect(screen.queryByRole("button", { name: "Choose options" })).toBeNull();
    expect(screen.getByRole("button", { name: /Add to cart/ })).toHaveProperty("disabled", false);
  });

  it("still says a product with nothing left is unavailable", () => {
    show({ stock: [false, false] });
    expect(screen.queryByRole("button", { name: "Choose options" })).toBeNull();
    expect(screen.getAllByRole("button", { name: /Order now/ })[0]).toHaveProperty("disabled", true);
  });

  it("leaves a product that picks its variant itself as it was", () => {
    show({ autoSelect: true });
    expect(screen.queryByRole("button", { name: "Choose options" })).toBeNull();
    expect(screen.getByRole("button", { name: /Add to cart/ })).toHaveProperty("disabled", false);
  });
});
