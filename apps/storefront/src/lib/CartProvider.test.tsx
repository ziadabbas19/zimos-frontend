import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, waitFor } from "@testing-library/react";

// The shopper's cart: a visitor without one asks nothing and gets one at the
// first add, one only however many adds ask at once; and two changes whose
// answers cross leave the cart the server has, not the older answer.

vi.mock("next/navigation", () => ({ useParams: () => ({ workspaceId: "ws1" }) }));
vi.mock("@/lib/track", () => ({ track: vi.fn() }));
vi.mock("@/lib/visitorId", () => ({ getVisitorId: () => "visitor" }));

const api = { getCart: vi.fn(), getOrCreateCart: vi.fn(), addCartItem: vi.fn(), updateCartItem: vi.fn(), removeCartItem: vi.fn() };
vi.mock("@/lib/apiClient", () => ({ createStorefrontApiClient: () => api }));

const { ApiError } = await import("@store-builder/api-client");
const { CartProvider, useCart } = await import("./CartProvider");

const KEY = "zimos_cart_token_ws1";
const cartOf = (quantities: Record<string, number>, guestToken = "t1") => ({
  id: guestToken,
  guestToken,
  currency: "EGP",
  status: "active",
  items: Object.entries(quantities).map(([id, quantity]) => ({ id, variantId: id, offerId: null, quantity, unitPriceSnapshot: "1000" })),
  subtotal: 0,
});
const ended = () => new ApiError("Cart not found", 404, "NOT_FOUND");

let cart: ReturnType<typeof useCart>;
function Probe() {
  cart = useCart();
  return null;
}
const open = () =>
  render(
    <CartProvider>
      <Probe />
    </CartProvider>
  );
/** An answer that comes when the test says. */
function later<T>() {
  let answer!: (value: T) => void;
  const promise = new Promise<T>((resolve) => (answer = resolve));
  return { promise, answer };
}

beforeEach(() => {
  window.localStorage.clear();
  for (const fn of Object.values(api)) fn.mockReset();
});
afterEach(cleanup);

describe("a visitor without a cart", () => {
  it("has an empty one, and nothing is asked", async () => {
    open();
    await waitFor(() => expect(cart.isLoading).toBe(false));
    expect(cart.cart).toBeNull();
    for (const fn of Object.values(api)) expect(fn).not.toHaveBeenCalled();
  });

  it("gets one cart at the first add, however many adds ask at once", async () => {
    const made = later<unknown>();
    api.getOrCreateCart.mockReturnValue(made.promise);
    api.addCartItem.mockResolvedValueOnce(cartOf({ a: 1 })).mockResolvedValueOnce(cartOf({ a: 1, b: 1 }));
    open();
    await waitFor(() => expect(cart.isLoading).toBe(false));
    await act(async () => {
      const adds = [cart.addItem("a"), cart.addItem("b")];
      made.answer(cartOf({}));
      await Promise.all(adds);
    });
    expect(api.getOrCreateCart).toHaveBeenCalledTimes(1);
    expect(api.addCartItem.mock.calls.map((call) => call[1])).toEqual(["t1", "t1"]);
    expect(window.localStorage.getItem(KEY)).toBe("t1");
    expect(cart.itemCount).toBe(2);
  });
});

describe("a saved cart", () => {
  beforeEach(() => window.localStorage.setItem(KEY, "t1"));

  it("is asked once and shown", async () => {
    api.getCart.mockResolvedValue(cartOf({ a: 2 }));
    open();
    await waitFor(() => expect(cart.itemCount).toBe(2));
    expect(api.getCart).toHaveBeenCalledTimes(1);
    expect(api.getOrCreateCart).not.toHaveBeenCalled();
  });

  it("is forgotten once it has ended, and no empty one is made for it", async () => {
    api.getCart.mockRejectedValue(ended());
    open();
    await waitFor(() => expect(cart.isLoading).toBe(false));
    expect(cart.cart).toBeNull();
    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(api.getOrCreateCart).not.toHaveBeenCalled();
  });

  it("an add made before the old cart's refusal stays, in the new cart the server made", async () => {
    let refuse!: (err: unknown) => void;
    api.getCart.mockReturnValue(new Promise((_, reject) => (refuse = reject)));
    api.addCartItem.mockResolvedValue(cartOf({ a: 1 }, "t2"));
    open();
    await act(() => cart.addItem("a"));
    await act(async () => refuse(ended()));
    expect(cart.itemCount).toBe(1);
    expect(window.localStorage.getItem(KEY)).toBe("t2");
  });

  it("two changes whose answers cross: the cart is asked once more and is the server's", async () => {
    api.getCart.mockResolvedValueOnce(cartOf({ a: 1, b: 1 }));
    open();
    await waitFor(() => expect(cart.itemCount).toBe(2));
    const first = later<unknown>();
    api.updateCartItem.mockReturnValue(first.promise);
    api.removeCartItem.mockResolvedValue(cartOf({ a: 1 }));
    api.getCart.mockResolvedValueOnce(cartOf({ a: 5 }));
    await act(async () => {
      const update = cart.updateItem("a", 5);
      await cart.removeItem("b");
      first.answer(cartOf({ a: 5, b: 1 }));
      await update;
    });
    expect(api.getCart).toHaveBeenCalledTimes(2);
    expect(cart.cart?.items.map((l) => [l.id, l.quantity])).toEqual([["a", 5]]);
  });

  it("an answer that comes after the order does not bring the cart back", async () => {
    const slow = later<unknown>();
    api.getCart.mockReturnValue(slow.promise);
    open();
    act(() => cart.clearCart());
    await act(async () => slow.answer(cartOf({ a: 1 })));
    expect(cart.cart).toBeNull();
    expect(cart.isLoading).toBe(false);
  });
});
