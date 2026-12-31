import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { StoreRouteProvider } from "@/components/StoreRoute";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { getDictionary, type Locale } from "@/lib/i18n";

const address = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/orders/o1",
  useParams: () => ({ workspaceId: "shop", orderId: "o1" }),
  useSearchParams: () => new URLSearchParams(address.query),
}));
vi.mock("@/lib/track", () => ({ track: vi.fn(), trackPurchaseOnce: vi.fn() }));
vi.mock("@/lib/CartProvider", () => ({ useCart: () => ({ cart: null, addItem: vi.fn() }) }));
vi.mock("@/lib/apiClient", () => ({ createStorefrontApiClient: () => new Proxy({}, { get: () => () => Promise.reject(new Error("offline")) }) }));

const { default: OrderPage } = await import("./page");

const show = (locale: Locale) =>
  render(
    <StoreRouteProvider basePath="">
      <StoreContextProvider locale={locale} store={{ workspaceId: "shop", currency: "EGP", name: "Shop" } as unknown as StoreInfo}>
        <OrderPage />
      </StoreContextProvider>
    </StoreRouteProvider>
  );

beforeEach(() => {
  localStorage.clear();
  address.query = "";
});
afterEach(cleanup);

it.each(["ar", "en"] as const)("thanks nobody for an order this phone does not know (%s)", async (locale) => {
  show(locale);
  const t = getDictionary(locale);
  expect(await screen.findByText(t.thankYou.notFoundTitle)).toBeTruthy();
  expect(screen.queryByText(t.thankYou.title)).toBeNull();
  expect(screen.getByRole("link", { name: t.thankYou.track }).getAttribute("href")).toBe("/track");
});

it("still thanks for one whose number came with the address, when nothing could be saved", async () => {
  address.query = "number=1001";
  show("en");
  expect(await screen.findByText(getDictionary("en").thankYou.title)).toBeTruthy();
});
