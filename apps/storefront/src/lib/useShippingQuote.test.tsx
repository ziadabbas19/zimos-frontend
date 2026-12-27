import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ApiClient } from "@store-builder/api-client";

const quote = vi.fn();
vi.mock("@store-builder/api-client", async (importOriginal) => ({ ...(await importOriginal<object>()), storefrontShippingQuoteFor: () => quote() }));
vi.mock("./features", async (importOriginal) => ({ ...(await importOriginal<object>()), CART_REWARDS_ENABLED: true }));
const { useShippingQuote } = await import("./useShippingQuote");

afterEach(() => cleanup());

const PROGRESS = { thresholdAmount: 100000, remainingAmount: 13200, qualified: false };
const tier = (type: string) => ({ type, value: type === "percent" ? 5 : null, thresholdAmount: 100000, label: { en: type, ar: type }, reached: false });
const answer = (type: string) => ({
  configured: true,
  amount: 7000,
  currency: "EGP",
  freeShipping: PROGRESS,
  rewards: { currency: "EGP", tiers: [tier(type)], next: null, applied: null, notes: [], discountAmount: 0, savedAmount: 0 },
});
const client = {} as ApiClient;

describe("how far free shipping is", () => {
  it("is said once: the store's own line gives way to a reward that ships free", async () => {
    for (const [type, line] of [["percent", PROGRESS], ["free_shipping", null]] as const) {
      quote.mockResolvedValue(answer(type));
      const lines = [{ variantId: `v-${type}`, quantity: 1 }];
      const { result, unmount } = renderHook(() => useShippingQuote({ client, workspaceId: "w1", governorate: "C", lines }));
      await waitFor(() => expect(result.current.rewards).not.toBeNull());
      expect(result.current.freeShipping, type).toEqual(line);
      unmount();
    }
  });
});
