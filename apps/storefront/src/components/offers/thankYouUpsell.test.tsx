import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";

// The thank-you offer says what it costs before the tap: after an order paid
// online it is an order of its own that ships free; on a cash-on-delivery
// order it joins that order, whose shipping the page already shows.

vi.mock("next/navigation", () => ({ usePathname: () => "/orders/o1", useRouter: () => ({ push: vi.fn() }) }));
const upsell = vi.hoisted(() => vi.fn());
vi.mock("@store-builder/api-client", async (original) => ({
  ...(await original<typeof import("@store-builder/api-client")>()),
  storefrontOrderUpsell: () => upsell(),
}));
vi.mock("@/lib/apiClient", () => ({ createStorefrontApiClient: () => ({ getStorefrontProduct: vi.fn().mockRejectedValue(new Error("unused")) }) }));

import { ThankYouUpsell } from "./StoreOffers";

const OFFER = { ruleId: "r1", offerId: "of1", variantId: "v1", productId: "p1", productName: "Cap", title: null, description: null, imageUrl: null, priceAmount: 7000, compareAtAmount: null, currency: "EGP" };
const store = { workspaceId: "w1", id: "w1", slug: "shop", name: "Shop", currency: "EGP", logoUrl: null, phone: null, checkout: {}, orderBump: null } as unknown as StoreInfo;

function show(followOn: boolean, locale: "en" | "ar" = "en") {
  upsell.mockResolvedValue({ ...OFFER, followOn });
  return render(
    <StoreContextProvider locale={locale} store={store}>
      <ThankYouUpsell workspaceId="w1" orderId="o1" orderNumber="ORD-1" />
    </StoreContextProvider>
  );
}

afterEach(cleanup);

it("says an order of its own ships free", async () => {
  show(true);
  expect((await screen.findByText(/^Shipping/)).textContent).toMatch(/Free/);
  expect(screen.getByText("It comes as a separate order.")).toBeTruthy();
});

it("says it in Arabic", async () => {
  show(true, "ar");
  expect((await screen.findByText(/^الشحن/)).textContent).toContain("مجان");
});

it("says nothing of shipping when it joins the order", async () => {
  show(false);
  await screen.findByRole("heading", { name: "Cap" });
  expect(screen.queryByText(/^Shipping/)).toBeNull();
});
