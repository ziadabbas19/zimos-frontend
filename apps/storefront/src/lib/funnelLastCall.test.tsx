import { describe, expect, it } from "vitest";
import type { PageTree } from "@store-builder/api-client";
import { lastCallOf } from "./funnelLastCall";

const page = (settings: unknown, props: unknown) =>
  ({
    version: 1,
    sections: [{ id: "s", type: "section", settings, rows: [{ id: "r", type: "row", columns: [{ id: "c", type: "column", span: 12, elements: [{ id: "b", type: "button", props }] }] }] }],
  }) as unknown as PageTree;

describe("a funnel page that ends with its own button", () => {
  it("is one whose closing section is marked and still holds a button the funnel follows", () => {
    expect(lastCallOf(page({ lastCall: true }, { label: "Order now", href: "" }))).toEqual({ elementId: "b", label: "Order now" });
  });

  it("is no page made before the mark, nor one whose button is gone, hidden or leads elsewhere", () => {
    expect(lastCallOf(page({}, { label: "Order now", href: "" }))).toBeNull();
    expect(lastCallOf(page({ lastCall: true }, { label: " ", href: "" }))).toBeNull();
    expect(lastCallOf(page({ lastCall: true }, { label: "Shop", href: "/products" }))).toBeNull();
    expect(lastCallOf(page({ lastCall: true, hidden: true }, { label: "Order now", href: "" }))).toBeNull();
    expect(lastCallOf(null)).toBeNull();
  });
});
