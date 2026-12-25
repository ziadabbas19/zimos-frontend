import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, renderHook, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

// The cart names and pictures its own lines (`line.product`), so the sheet
// reads no catalogue. Only an older API's lines, which come without their
// product, are looked up in it: one request for every reader at that moment.

const listStorefrontProducts = vi.fn();

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: "ws1" }),
  usePathname: () => "/store/ws1",
}));

vi.mock("@/components/StoreRoute", () => ({
  StoreLink: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  useStoreBasePath: () => "/store/ws1",
}));

// Whatever else the open sheet asks for (shipping, holidays) fails quietly.
vi.mock("@/lib/apiClient", () => ({
  createStorefrontApiClient: () =>
    new Proxy(
      {},
      { get: (_t, name) => (name === "listStorefrontProducts" ? listStorefrontProducts : () => Promise.reject(new Error("offline in tests"))) }
    ),
}));

type CartState = {
  cart: unknown;
  isLoading: boolean;
  isAdding: boolean;
  itemCount: number;
  isDrawerOpen: boolean;
};
const cartState: CartState = { cart: null, isLoading: false, isAdding: false, itemCount: 0, isDrawerOpen: false };

vi.mock("@/lib/CartProvider", () => ({
  useCart: () => ({
    ...cartState,
    updateItem: vi.fn(),
    removeItem: vi.fn(),
    closeDrawer: vi.fn(),
  }),
}));

const { CartSheet } = await import("./CartSheet");
const Sheet = () => <CartSheet config={null} />;
const { forgetCatalogs, useCatalog } = await import("@/lib/useCatalog");

const coat = {
  id: "p1",
  slug: "coat",
  name: "Belted coat",
  images: [],
  variants: [{ id: "v1", optionValues: {} }],
};
const line = {
  id: "line1",
  variantId: "v1",
  offerId: null,
  quantity: 1,
  unitPriceSnapshot: "1000",
  currentUnitPrice: "1000",
  priceChanged: false,
  lineTotal: 100000,
  variant: { id: "v1", optionValues: {} },
  isOrderBump: false,
};

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  forgetCatalogs();
  listStorefrontProducts.mockReset();
  listStorefrontProducts.mockResolvedValue({ products: [coat] });
  Object.assign(cartState, { cart: { currency: "EGP", items: [], subtotal: 0 }, isLoading: false, isAdding: false, itemCount: 0, isDrawerOpen: false });
});

afterEach(() => cleanup());

describe("the cart sheet's lines", () => {
  it("are named and pictured by the cart itself, with no catalogue read", async () => {
    const named = { ...line, product: { id: "p60", slug: "sixtieth", name: "Sixtieth product", imageUrl: "https://cdn.example.com/60.webp" } };
    Object.assign(cartState, { cart: { currency: "EGP", items: [named], subtotal: 100000 }, itemCount: 1, isDrawerOpen: true });
    const { container } = render(<Sheet />);
    expect((await screen.findByText("Sixtieth product")).getAttribute("href")).toBe("/products/sixtieth");
    expect(container.ownerDocument.querySelector('img[src*="60.webp"]')).toBeTruthy();
    await tick();
    expect(listStorefrontProducts).not.toHaveBeenCalled();
  });
});

describe("the cart sheet's catalogue, with an older API", () => {
  it("is not read on a page whose visitor has an empty cart and a closed sheet", async () => {
    render(<Sheet />);
    await tick();
    expect(listStorefrontProducts).not.toHaveBeenCalled();
  });

  it("is read for a line without its product, and names it in the open sheet", async () => {
    Object.assign(cartState, { cart: { currency: "EGP", items: [line], subtotal: 100000 }, itemCount: 1, isDrawerOpen: true });
    render(<Sheet />);
    expect(await screen.findByText("Belted coat")).toBeTruthy();
    expect(listStorefrontProducts).toHaveBeenCalledTimes(1);
    expect(listStorefrontProducts).toHaveBeenCalledWith("ws1", { limit: 48 });
  });

  it("is not read when the sheet is opened on an empty cart, nor while a first line is being added", async () => {
    Object.assign(cartState, { isAdding: true, isDrawerOpen: true });
    render(<Sheet />);
    await tick();
    expect(listStorefrontProducts).not.toHaveBeenCalled();
  });

  it("stays read when the cart empties again: no second request", async () => {
    Object.assign(cartState, { cart: { currency: "EGP", items: [line], subtotal: 100000 }, itemCount: 1 });
    const view = render(<Sheet />);
    await waitFor(() => expect(listStorefrontProducts).toHaveBeenCalledTimes(1));
    Object.assign(cartState, { cart: { currency: "EGP", items: [], subtotal: 0 }, itemCount: 0 });
    view.rerender(<Sheet />);
    Object.assign(cartState, { cart: { currency: "EGP", items: [line], subtotal: 100000 }, itemCount: 1 });
    view.rerender(<Sheet />);
    await tick();
    expect(listStorefrontProducts).toHaveBeenCalledTimes(1);
  });
});

describe("useCatalog", () => {
  it("is one request for two readers at the same moment (the sheet and the cart page)", async () => {
    const a = renderHook(() => useCatalog("ws1"));
    const b = renderHook(() => useCatalog("ws1"));
    await waitFor(() => expect(a.result.current.loaded && b.result.current.loaded).toBe(true));
    expect(listStorefrontProducts).toHaveBeenCalledTimes(1);
    expect(b.result.current.byVariant.get("v1")?.name).toBe("Belted coat");
  });

  it("asks nothing without a store", async () => {
    const { result } = renderHook(() => useCatalog(undefined));
    await tick();
    expect(listStorefrontProducts).not.toHaveBeenCalled();
    expect(result.current.loaded).toBe(false);
  });

  it("asks again after a failure", async () => {
    listStorefrontProducts.mockRejectedValueOnce(new Error("offline"));
    const first = renderHook(() => useCatalog("ws1"));
    await waitFor(() => expect(first.result.current.loaded).toBe(true));
    expect(first.result.current.products).toEqual([]);
    const second = renderHook(() => useCatalog("ws1"));
    await waitFor(() => expect(second.result.current.products).toEqual([coat]));
    expect(listStorefrontProducts).toHaveBeenCalledTimes(2);
  });
});
