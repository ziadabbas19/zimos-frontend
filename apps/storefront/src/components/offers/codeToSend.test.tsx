import { describe, expect, it } from "vitest";
import type { StorefrontCouponPreview } from "@store-builder/api-client";
import { codeToSend } from "./CouponBits";

const preview = (over: Partial<StorefrontCouponPreview>) => ({ code: "SAVE10", valid: true, amount: 1000, ...over }) as StorefrontCouponPreview;

describe("the discount code an order carries", () => {
  it("is the one the server said applies", () => {
    expect(codeToSend(preview({}), "save10")).toEqual({ discountCode: "SAVE10" });
    expect(codeToSend(preview({ valid: false }), "save10")).toEqual({});
  });

  it("is the one shown, typed or a link's, while its answer has not come", () => {
    expect(codeToSend(null, "save10")).toEqual({ discountCode: "save10" });
    expect(codeToSend(null, null)).toEqual({});
    expect(codeToSend(null, "")).toEqual({});
  });
});
