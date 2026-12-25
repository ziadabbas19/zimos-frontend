import { afterEach, describe, expect, it } from "vitest";
import { ApiError } from "@store-builder/api-client";
import { getDictionary, type Locale } from "./i18n";
import { cartErrorMessage, orderErrorMessage } from "./placeOrder";

// What a checkout, the cart and the pay page are refused for, in the shopper's
// language: never the server's English.

const LOCALES: Locale[] = ["ar", "en", "fr"];
const copyOf = (locale: Locale) => getDictionary(locale).form.errors;
const refused = (code: string, details?: unknown) => new ApiError("The server's own words", 422, code, details ? { error: { code, details } } : undefined);

afterEach(() => {
  document.documentElement.lang = "";
});

describe("a refused order", () => {
  it.each([
    ["PAYMENT_METHOD_UNAVAILABLE", "methodUnavailable"],
    ["CART_NOT_FOUND", "cartGone"],
    ["FUNNEL_NOT_AVAILABLE", "offerPageClosed"],
    ["FUNNEL_ITEM_NOT_OFFERED", "offerItemGone"],
    ["ORDER_ALREADY_PAID", "alreadyPaid"],
    ["ORDER_PAYMENT_EXPIRED", "payExpired"],
    ["PAYMENT_RETRY_LIMIT", "payRetryLimit"],
    ["ORDER_CANCELLED", "orderCancelled"],
    ["ORDER_IS_COD", "alreadyCod"],
    ["ORDER_IS_MANUAL", "paidByTransfer"],
  ] as const)("%s says why in every language", (code, key) => {
    const said = LOCALES.map((locale) => orderErrorMessage(refused(code), copyOf(locale)));
    expect(said).toEqual(LOCALES.map((locale) => copyOf(locale)[key]));
    expect(new Set(said).size).toBe(LOCALES.length);
  });

  it("a shipping option switched off meanwhile asks for another one", () => {
    const err = refused("VALIDATION_ERROR", [{ field: "shippingOption", message: "not available" }]);
    expect(orderErrorMessage(err, copyOf("ar"))).toBe(copyOf("ar").shippingOptionGone);
  });

  it("any other refusal is said as it was", () => {
    expect(orderErrorMessage(refused("SOMETHING_NEW"), copyOf("ar"))).toBe("The server's own words");
  });
});

describe("a purchase limit", () => {
  const err = refused("PURCHASE_LIMIT", [{ field: "quantity", message: 'At most 3 of "Lamp" per order', productId: "p1", max: 3 }]);

  it("names the product and the number wherever it is met: the cart, an add, the checkout", () => {
    document.documentElement.lang = "ar";
    for (const text of [cartErrorMessage(err, copyOf("ar"), "x"), orderErrorMessage(err, copyOf("ar"))]) {
      expect(text).toContain("Lamp");
      expect(text).toMatch(/3|٣/);
      expect(text).toMatch(/[\u0600-\u06ff]/);
    }
  });
});
