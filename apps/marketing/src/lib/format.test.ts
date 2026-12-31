import { describe, expect, it } from "vitest";
import { formatDeduction, formatPrice } from "./format";

const LRM = "\u200e";

describe("an amount as a reader sees it", () => {
  it("says whole pounds with no decimals, in the figures and symbol of each language", () => {
    expect(formatPrice(79900, "EGP", "en")).toBe("EGP\u00a0799");
    expect(formatPrice(79950, "EGP", "en")).toBe("EGP\u00a0799.50");
    expect(formatPrice(79900, "EGP", "ar")).toMatch(/799\u00a0ج\.م$/);
  });

  it("marks what comes off with a real minus, on the figure's left in Arabic too", () => {
    expect(formatDeduction(18000, "EGP", "en")).toBe("−EGP\u00a0180");
    // A left-to-right mark before the sign keeps the two together in a right-to-left line.
    expect(formatDeduction(18000, "EGP", "ar")).toContain(`${LRM}−180\u00a0ج.م`);
  });
});
