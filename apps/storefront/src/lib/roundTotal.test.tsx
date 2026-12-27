import { describe, expect, it } from "vitest";
import type { StorefrontMeta } from "@store-builder/api-client";
import { roundingOff } from "./roundTotal";

const store = (round_total?: boolean) => ({ checkout: { form: { round_total } } }) as unknown as StorefrontMeta;

describe("roundingOff", () => {
  it("takes the piastres off where the store rounds, never down to nothing", () => {
    expect(roundingOff(17977, store(true))).toBe(77);
    expect(roundingOff(18000, store(true))).toBe(0);
    expect(roundingOff(60, store(true))).toBe(0);
  });

  it("leaves every other store's total alone", () => {
    expect(roundingOff(17977, store(false))).toBe(0);
    expect(roundingOff(17977, store())).toBe(0);
    expect(roundingOff(17977, null)).toBe(0);
  });
});
