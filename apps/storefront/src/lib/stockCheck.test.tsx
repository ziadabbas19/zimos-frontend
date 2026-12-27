import { afterEach, describe, expect, it } from "vitest";
import { cleanup, renderHook } from "@testing-library/react";
import { useStockCheck } from "./stockCheck";

type Asked = Parameters<typeof useStockCheck>[0];
const base: Asked = { short: null, variantIds: ["red", "blue"], variantId: "red", quantity: 1 };
const ask = (first: Partial<Asked> = {}) => {
  const hook = renderHook((props: Partial<Asked>) => useStockCheck({ ...base, ...props }), { initialProps: first });
  return { now: () => hook.result.current, ask: (next: Partial<Asked>) => hook.rerender(next) };
};

afterEach(() => cleanup());

describe("the order form within the stock", () => {
  it("says nothing until the quote refuses a quantity, then holds + under it", () => {
    const form = ask({ short: [] });
    expect(form.now()).toEqual({ tooMany: false, max: undefined });
    form.ask({ short: ["red"], quantity: 5 });
    expect(form.now()).toEqual({ tooMany: true, max: 4 });
    // While the quote for 4 is on its way, and once it is refused as well.
    form.ask({ short: null, quantity: 4 });
    expect(form.now()).toEqual({ tooMany: false, max: 4 });
    form.ask({ short: ["red"], quantity: 4 });
    expect(form.now()).toEqual({ tooMany: true, max: 3 });
    form.ask({ short: [], quantity: 3 });
    expect(form.now()).toEqual({ tooMany: false, max: 3 });
  });

  it("keeps the notice while a newer quote is asked for at a quantity already refused", () => {
    const form = ask({ short: ["red"], quantity: 3 });
    form.ask({ short: null, quantity: 3 });
    expect(form.now().tooMany).toBe(true);
  });

  it("remembers each variant on its own", () => {
    const form = ask({ short: ["red"], quantity: 3 });
    form.ask({ short: [], variantId: "blue", quantity: 3 });
    expect(form.now()).toEqual({ tooMany: false, max: undefined });
  });

  it("leaves an add-on that ran out to its own refusal", () => {
    expect(ask({ short: ["gift-box"], quantity: 2 }).now()).toEqual({ tooMany: false, max: undefined });
  });

  it("follows the quote alone for an offer or a bundle", () => {
    const form = ask({ short: ["blue"], quantity: null });
    expect(form.now()).toEqual({ tooMany: true, max: undefined });
    form.ask({ short: null, quantity: null });
    expect(form.now().tooMany).toBe(false);
  });
});
