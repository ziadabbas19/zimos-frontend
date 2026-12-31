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
const variant = (color: string, inStock = true, was: number | null = null) => ({ id: `v-${color}`, sku: color, price: 37900, compareAtPrice: null, priceAmount: 37900, compareAtAmount: was, currency: "EGP", inStock, optionValues: { Colour: color }, imageUrl: null });

/** A quantity bundle: one piece at the product's price, two for less. */
const tier = (quantity: number, total: number) => ({
  id: `t${quantity}`,
  title: null,
  quantity,
  discountType: "percent",
  label: null,
  stickerText: null,
  freeShipping: false,
  isDefault: quantity === 1,
  prices: Object.fromEntries(["v-Navy", "v-Pink"].map((id) => [id, { full: quantity * 37900, total, discount: quantity * 37900 - total }])),
});
const BUNDLE = { id: "b1", name: "More for less", displayStyle: "list", tiers: [tier(1, 37900), tier(2, 68200)] };

function show({ autoSelect = false, stock = [true, true], bundle = null as unknown, form = false, was = [null, null] as Array<number | null>, about = null as "before" | "after" | null, sample = false } = {}) {
  const product = {
    id: "p1",
    name: "Dress",
    slug: "dress",
    description: "",
    images: [],
    offers: [],
    variants: [variant("Navy", stock[0], was[0]), variant("Pink", stock[1], was[1])],
    pageSettings: { auto_select_variant: autoSelect, ...(form ? { inline_checkout: true, sticky_buy_button: true } : {}), ...(sample ? { sample } : {}) },
    ...(bundle ? { bundle } : {}),
  };
  const checkout = { ...resolveCheckoutSettings(undefined), form: resolveCheckoutForm(undefined) };
  return render(
    <StoreRouteProvider basePath="">
      <StoreContextProvider locale="en" store={INFO}>
        <CartProvider>
          <ProductLanding workspaceId="shop" product={product as never} bump={null} description={about && "Soft cotton"} descriptionAfter={about === "after"} checkoutSettings={checkout as never} />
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
    expect(screen.getAllByRole("button", { name: "Choose Colour" })[0]).toHaveProperty("disabled", false);
  });

  it("shows the reduction every colour shares from the start, and none when they differ", () => {
    const { unmount } = show({ was: [49900, 49900] });
    expect(document.querySelector(".zt-pdp-compare")?.textContent).toContain("499");
    expect(document.querySelector(".zt-pdp-save")?.textContent).toBe("Save 24%");
    unmount();
    show({ was: [49900, 45900] });
    expect(document.querySelector(".zt-pdp-compare")).toBeNull();
  });

  it("has one button that leads to the colour, and says so there until one is chosen", () => {
    show();
    expect(screen.queryByRole("button", { name: /Order now/ })).toBeNull();
    // The bar that follows on a phone says the same.
    const buttons = screen.getAllByRole("button", { name: "Choose Colour" });
    expect(document.querySelectorAll(".zt-pdp-buy button")).toHaveLength(1);
    fireEvent.click(buttons[0]);
    expect(scrolled.mock.contexts[0]).toBe(colour());
    expect(within(colour()).getByRole("alert").textContent).toBe("Choose Colour");
    expect(colour().contains(document.activeElement)).toBe(true);
    expect(push).not.toHaveBeenCalled();

    fireEvent.click(within(colour()).getAllByRole("button")[0]);
    expect(within(colour()).getByRole("alert").textContent).toBe("");
    expect(screen.queryByRole("button", { name: "Choose Colour" })).toBeNull();
    expect(screen.getByRole("button", { name: /Add to cart/ })).toHaveProperty("disabled", false);
  });

  it("prices a quantity bundle as its first choice until one is made, never at 0", () => {
    show({ bundle: BUNDLE, form: true });
    const totals = () => (document.body.textContent ?? "").match(/EGP\s?[\d,.]+/g) ?? [];
    expect(totals().length).toBeGreaterThan(0);
    expect(totals().filter((sum) => /EGP\s?0(?![\d.,]*[1-9])/.test(sum))).toEqual([]);
    const form = screen.getByText(/Dress × 1/).closest("dl") as HTMLElement;
    expect(form.textContent).toMatch(/379/);

    // Two pieces: their own price, still before a colour, and still only a lead to the colours.
    fireEvent.click(screen.getByRole("radio", { name: /2 pieces/ }));
    expect((screen.getByText(/Dress × 2/).closest("dl") as HTMLElement).textContent).toMatch(/682/);
    fireEvent.click(screen.getAllByRole("button", { name: /Choose Colour/ })[0]);
    expect(within(colour()).getByRole("alert").textContent).toBe("Choose Colour");
    expect(push).not.toHaveBeenCalled();
  });

  it("still says a product with nothing left is unavailable", () => {
    show({ stock: [false, false] });
    expect(screen.queryByRole("button", { name: "Choose Colour" })).toBeNull();
    expect(screen.getAllByRole("button", { name: /Order now/ })[0]).toHaveProperty("disabled", true);
  });

  it("leaves a product that picks its variant itself as it was", () => {
    show({ autoSelect: true });
    expect(screen.queryByRole("button", { name: "Choose Colour" })).toBeNull();
    expect(screen.getByRole("button", { name: /Add to cart/ })).toHaveProperty("disabled", false);
  });

  it("keeps the description by the form, on the side the store chose", () => {
    const before = () => document.querySelector(".zt-pdp-about")!.compareDocumentPosition(document.getElementById("order-form")!) & Node.DOCUMENT_POSITION_FOLLOWING;
    const { unmount } = show({ form: true, about: "before" });
    expect(before()).toBeTruthy();
    unmount();
    show({ form: true, about: "after" });
    expect(before()).toBeFalsy();
  });
});

describe("a sample the store opened with", () => {
  it("is shown with its price, says it is not for sale, and has no way to order it", () => {
    show({ sample: true, form: true, autoSelect: true });
    expect(screen.getByText("This is a sample shown for display. It can't be ordered.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Sample, not for sale" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: /add to cart|order now|buy now/i })).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByText("Quantity")).toBeNull();
    expect(screen.getByText("In stock").classList.contains("hidden")).toBe(true);
  });
});
