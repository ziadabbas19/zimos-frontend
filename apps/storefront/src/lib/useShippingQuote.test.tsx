import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ApiClient } from "@store-builder/api-client";

const quote = vi.fn();
vi.mock("@store-builder/api-client", async (importOriginal) => ({ ...(await importOriginal<object>()), storefrontShippingQuoteFor: (_client: unknown, _ws: string, body: unknown) => quote(body) }));
vi.mock("./features", async (importOriginal) => ({ ...(await importOriginal<object>()), CART_REWARDS_ENABLED: true }));
const { useShippingQuote } = await import("./useShippingQuote");
const { useQuotedShippingChoice } = await import("./shippingChoice");

afterEach(() => {
  cleanup();
  quote.mockReset();
});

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

describe("the tax the order will add", () => {
  const LINES = [{ variantId: "v1", quantity: 1 }];
  const priced = { configured: true, amount: 5000, currency: "EGP", destinationRequired: true, tax: { amount: 2100, inclusive: false } };
  type Args = { governorate: string; regionAsked?: boolean; choices?: { discountCode?: string; deliveryMethod?: "pickup" } };
  const open = (initialProps: Args) => renderHook((args: Args) => useShippingQuote({ client, workspaceId: "w1", lines: LINES, ...args }), { initialProps });

  it("waits for the place, as the delivery does, and adds nothing until then", async () => {
    quote.mockResolvedValue(priced);
    const { result, rerender } = open({ governorate: "" });
    await waitFor(() => expect(result.current.tax).toEqual({ line: { kind: "pick_governorate" }, amount: 0 }));
    rerender({ governorate: "cairo" });
    expect(result.current.tax).toEqual({ line: { kind: "calculating" }, amount: 0 });
    await waitFor(() => expect(result.current.tax).toEqual({ line: { kind: "amount", amount: 2100 }, amount: 2100 }));
  });

  it("is asked again with the code, and only the tax waits for that answer", async () => {
    quote.mockImplementation(async (body: { discountCode?: string }) => ({ ...priced, tax: { amount: body.discountCode ? 1900 : 2100, inclusive: false } }));
    const { result, rerender } = open({ governorate: "cairo" });
    await waitFor(() => expect(result.current.tax?.amount).toBe(2100));
    rerender({ governorate: "cairo", choices: { discountCode: "TEN" } });
    expect(result.current.tax).toEqual({ line: { kind: "calculating" }, amount: 0 });
    expect(result.current.line).toEqual({ kind: "amount", amount: 5000 });
    await waitFor(() => expect(result.current.tax?.amount).toBe(1900));
  });

  it("waits for no governorate in a store whose form does not ask for one", async () => {
    quote.mockResolvedValue({ ...priced, destinationRequired: true, tax: { amount: 1400, inclusive: false } });
    const { result } = open({ governorate: "", regionAsked: false });
    await waitFor(() => expect(result.current.line).toEqual({ kind: "amount", amount: 5000 }));
    expect(result.current.tax?.amount).toBe(1400);
  });

  it("needs no governorate for an order collected from the store", async () => {
    quote.mockResolvedValue({ ...priced, tax: { amount: 1400, inclusive: false } });
    const { result } = open({ governorate: "", choices: { deliveryMethod: "pickup" } });
    await waitFor(() => expect(result.current.tax?.amount).toBe(1400));
  });

  it("follows the shipping option picked, which stays picked while its answer comes", async () => {
    const options = [{ key: "standard", amount: 5000 }, { key: "express", amount: 8000 }];
    for (const rewards of [undefined, { tiers: [], applied: null }]) {
      quote.mockImplementation(async (body: { shippingOption?: string }) => ({ ...priced, options, rewards, tax: { amount: body.shippingOption ? 2520 : 2100, inclusive: false } }));
      const { result, unmount } = renderHook(() => useQuotedShippingChoice({ client, workspaceId: "w1", governorate: "cairo", lines: LINES }));
      await waitFor(() => expect(result.current.options).toHaveLength(2));
      act(() => result.current.choose("express"));
      expect(result.current.value).toBe("express");
      expect(result.current.state.tax?.amount).toBe(0);
      await waitFor(() => expect(result.current.state.tax?.amount).toBe(2520));
      expect(result.current.state.amount).toBe(8000);
      expect(result.current.value).toBe("express");
      unmount();
    }
  });
});

describe("the delivery outside Egypt", () => {
  const LINES = [{ variantId: "v1", quantity: 1 }];
  const open = (initialProps: { governorate: string; country: string }) => renderHook((args: { governorate: string; country: string }) => useShippingQuote({ client, workspaceId: "w1", lines: LINES, ...args }), { initialProps });

  it("is priced for the region the shopper typed, and counts in the total", async () => {
    quote.mockResolvedValue({ configured: true, amount: 3000, currency: "SAR", destinationRequired: true });
    const { result, rerender } = open({ governorate: "", country: "SA" });
    await waitFor(() => expect(result.current.line.kind).toBe("pick_governorate"));
    rerender({ governorate: " Riyadh ", country: "SA" });
    await waitFor(() => expect(result.current.line).toEqual({ kind: "amount", amount: 3000 }));
    expect(result.current.amount).toBe(3000);
    expect(quote).toHaveBeenLastCalledWith(expect.objectContaining({ country: "SA", governorate: "Riyadh" }));
  });

  it("still takes only a governorate in Egypt, the country the form leaves out", async () => {
    quote.mockResolvedValue({ configured: true, amount: 3000, currency: "EGP", destinationRequired: true });
    const { result } = open({ governorate: "Riyadh", country: "" });
    await waitFor(() => expect(quote).toHaveBeenCalled());
    await waitFor(() => expect(result.current.stale).toBe(false));
    expect(result.current.line.kind).toBe("pick_governorate");
  });
});
