import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

vi.mock("./features", async (original) => ({ ...(await original<typeof import("./features")>()), CART_REWARDS_ENABLED: true }));
const asked = vi.hoisted(() => vi.fn(async () => null));
vi.mock("@store-builder/api-client", async (original) => ({
  ...(await original<typeof import("@store-builder/api-client")>()),
  storefrontCartRewards: asked,
}));

import { storeOffersOn } from "@store-builder/api-client";
import { forgetCartRewardsConfigs, useCartRewardsConfig } from "./cartRewards";
import { StoreContextProvider, type StoreInfo } from "./StoreContext";

const inStore = (store: object) => {
  function Store({ children }: { children: ReactNode }) {
    return (
      <StoreContextProvider locale="en" store={store as StoreInfo}>
        {children}
      </StoreContextProvider>
    );
  }
  return Store;
};

afterEach(() => {
  cleanup();
  asked.mockClear();
  forgetCartRewardsConfigs();
});

describe("the store's rewards", () => {
  it("are not asked for where the store has them off", () => {
    const { result } = renderHook(() => useCartRewardsConfig("w1"), { wrapper: inStore({ offersOn: storeOffersOn({ offersOn: { cartRewards: false } }) }) });
    expect(result.current).toBeNull();
    expect(asked).not.toHaveBeenCalled();
  });

  it("are asked for where they are on, and by an API that does not say", async () => {
    renderHook(() => useCartRewardsConfig("w1"), { wrapper: inStore({ offersOn: storeOffersOn({ offersOn: { cartRewards: true } }) }) });
    await waitFor(() => expect(asked).toHaveBeenCalledTimes(1));
    renderHook(() => useCartRewardsConfig("w2"), { wrapper: inStore({}) });
    await waitFor(() => expect(asked).toHaveBeenCalledTimes(2));
  });
});
