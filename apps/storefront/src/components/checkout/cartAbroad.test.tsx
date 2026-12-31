import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import type { Cart } from "@store-builder/api-client";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";

// The cart of a store that sells outside Egypt: its list of areas is Egypt's,
// so it is not shown there, and nothing picked from it is sent.

const bodies = vi.hoisted(() => [] as Record<string, unknown>[]);
vi.mock("@/lib/apiClient", () => ({
  createStorefrontApiClient: () => ({
    request: async (_path: string, opts: { body: Record<string, unknown> }) => {
      bodies.push(opts.body);
      return { quote: { pricingMode: "rates", configured: true, amount: 3000, currency: "SAR", destinationRequired: true, freeShipping: null, shortVariantIds: [] } };
    },
  }),
}));

const { CartShippingSummary } = await import("./CartShippingSummary");

const CART = { currency: "SAR", subtotal: 10000, guestToken: "t", items: [{ id: "l1", variantId: "v1", offerId: null, quantity: 1, lineTotal: 10000, variant: null }] } as unknown as Cart;
const show = (country: string) =>
  render(
    <StoreContextProvider locale="en" store={{ workspaceId: "shop", id: "shop", name: "Shop", currency: "SAR", country } as unknown as StoreInfo}>
      <CartShippingSummary workspaceId="shop" cart={CART} />
    </StoreContextProvider>
  );

beforeEach(() => {
  bodies.length = 0;
  localStorage.setItem("zimos_ship_to_shop", "cairo");
});
afterEach(cleanup);

describe("the cart's delivery line", () => {
  it("offers no Egyptian governorate in a store that sells elsewhere", async () => {
    show("SA");
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ country: "SA", governorate: null });
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(await screen.findByText("Calculated at checkout")).toBeTruthy();
  });

  it("keeps the list, and what was picked from it, in Egypt", async () => {
    show("EG");
    await waitFor(() => expect(bodies[0]).toMatchObject({ country: "EG", governorate: "القاهرة (Cairo)" }));
    expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe("cairo");
  });
});
