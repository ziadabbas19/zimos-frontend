// @vitest-environment node
import { describe, expect, it } from "vitest";
import { storeHref } from "./storeHref";

describe("a category link saved the old way", () => {
  it("opens the category's own listing, behind a prefix or on the store's own host", () => {
    expect(storeHref("/store/ws1", "/?collection=abc#products")).toBe("/store/ws1/products?collection=abc");
    expect(storeHref("", "/?collection=abc#products")).toBe("/products?collection=abc");
    expect(storeHref("", "/?collection=abc&sort=newest")).toBe("/products?collection=abc&sort=newest");
  });

  it("leaves every other address to the home page as it was", () => {
    expect(storeHref("/store/ws1", "/?ref=x")).toBe("/store/ws1?ref=x");
    expect(storeHref("", "/#products")).toBe("/#products");
    expect(storeHref("", "/products?collection=abc")).toBe("/products?collection=abc");
  });
});
