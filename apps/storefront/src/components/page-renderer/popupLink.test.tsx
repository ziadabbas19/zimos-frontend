import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { StoreRouteProvider } from "@/components/StoreRoute";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { PopupBlock } from "./builderExtrasClient";

afterEach(cleanup);

const popup = (basePath: string, href: string) =>
  render(
    <StoreRouteProvider basePath={basePath}>
      <StoreContextProvider locale="en" store={{ currency: "EGP" } as StoreInfo}>
        <PopupBlock popupKey="sale" title="Sale" text="" image={null} buttonLabel="Shop now" buttonHref={href} trigger="click" delaySeconds={0} editable />
      </StoreContextProvider>
    </StoreRouteProvider>
  );

it("a popup's button stays in the store, on a shared address too", () => {
  popup("/store/shop", "/products");
  expect(screen.getByRole("link").getAttribute("href")).toBe("/store/shop/products");
  cleanup();
  popup("/store/shop", "https://example.com/sale");
  expect(screen.getByRole("link").getAttribute("href")).toBe("https://example.com/sale");
});
