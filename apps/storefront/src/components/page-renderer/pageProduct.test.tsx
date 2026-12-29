import { describe, expect, it } from "vitest";
import type { PageTree } from "@store-builder/api-client";
import { chosenPageProductId, pageProductId } from "./bindings";

/**
 * Which product a page is about. The funnel wizard writes the merchant's
 * choice on the tree itself; a product card that names no product shows that
 * one, and only that one: next to another card it stays the store's newest.
 */
const CHOSEN = "5d966bee-e483-4422-8a67-949197db90f3";
const OTHER = "923bc6db-0263-44fc-98c7-f64494993518";

const page = (elements: unknown[], productId?: string) =>
  ({
    version: 1,
    ...(productId ? { productId } : {}),
    sections: [{ id: "s", type: "section", settings: {}, rows: [{ id: "r", type: "row", settings: {}, columns: [{ id: "c", type: "column", span: 12, settings: {}, elements }] }] }],
  }) as unknown as PageTree;

const card = (productId: string) => ({ id: "card", type: "product_card", props: { productId } });

describe("the product chosen for a page", () => {
  it("is the tree's own, for the page and for a card that names none", () => {
    const tree = page([card("")], CHOSEN);
    expect(chosenPageProductId(tree)).toBe(CHOSEN);
    expect(pageProductId(tree)).toBe(CHOSEN);
  });

  it("is not borrowed from another element", () => {
    const tree = page([card(OTHER), card("")]);
    expect(pageProductId(tree)).toBe(OTHER);
    expect(chosenPageProductId(tree)).toBe("");
  });

  it("is nothing on an empty page or for a value that is no id", () => {
    expect(chosenPageProductId(null)).toBe("");
    expect(chosenPageProductId(page([], "shirt"))).toBe("");
  });
});
