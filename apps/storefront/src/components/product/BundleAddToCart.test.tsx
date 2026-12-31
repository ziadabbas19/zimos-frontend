import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ApiError } from "@store-builder/api-client";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";

const cart = vi.hoisted(() => ({ items: [] as { variantId: string }[], soldOut: "" }));
const addItem = vi.hoisted(() => vi.fn());
vi.mock("@/lib/CartProvider", () => ({ useCart: () => ({ cart: { items: cart.items }, addItem, openDrawer: vi.fn() }) }));
vi.mock("@/lib/cartSheet", async (original) => ({ ...(await original<typeof import("@/lib/cartSheet")>()), useCartSheet: () => ({ afterAdd: vi.fn() }) }));

const { BundleAddToCartButton } = await import("./BundlePicker");
afterEach(cleanup);

it("adds only what is missing when a try stopped halfway", async () => {
  addItem.mockImplementation(async (variantId: string) => {
    if (variantId === cart.soldOut) throw new ApiError("short", 422, "INSUFFICIENT_STOCK", null);
    cart.items = [...cart.items, { variantId }];
  });
  cart.soldOut = "blue";
  const button = (lines: { variantId: string; quantity: number }[]) => (
    <StoreContextProvider locale="en" store={{ currency: "EGP" } as StoreInfo}>
      <BundleAddToCartButton selection={{ lines } as never} disabled={false} />
    </StoreContextProvider>
  );
  const { rerender } = render(button([{ variantId: "red", quantity: 1 }, { variantId: "blue", quantity: 1 }]));
  fireEvent.click(screen.getByRole("button"));
  await waitFor(() => expect(addItem).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(document.querySelector("p")?.textContent).toBeTruthy());

  // The shopper takes another colour for the second piece and presses again.
  rerender(button([{ variantId: "red", quantity: 1 }, { variantId: "green", quantity: 1 }]));
  fireEvent.click(screen.getByRole("button"));
  await waitFor(() => expect(cart.items.map((i) => i.variantId)).toEqual(["red", "green"]));

  // The next bundle is a new one, and is added whole.
  await waitFor(() => expect(screen.getByRole("button")).toHaveProperty("disabled", false));
  fireEvent.click(screen.getByRole("button"));
  await waitFor(() => expect(cart.items.map((i) => i.variantId)).toEqual(["red", "green", "red", "green"]));
});
