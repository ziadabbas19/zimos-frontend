import { describe, expect, it } from "vitest";
import { isEgyptianMobile, normalizePhone, toLatinDigits, whatsappNumber } from "./egypt";

describe("a number pasted from a chat, with the direction marks around it", () => {
  // Left-to-right mark, embedding and isolate, as phones copy them.
  it.each(["\u200E+20 10 1234 5678", "\u202A01012345678\u202C", "\u2066+20\u00A010\u00A01234\u00A05678\u2069", "\u200F٠١٠١٢٣٤٥٦٧٨\u200F"])("%j is the number", (pasted) => {
    expect(normalizePhone(pasted)).toBe("01012345678");
    expect(isEgyptianMobile(pasted)).toBe(true);
    expect(whatsappNumber(pasted)).toBe("201012345678");
  });

  it("goes for an order number and a code too", () => {
    expect(toLatinDigits("\u200E١٠٠١\u200E")).toBe("1001");
  });
});
