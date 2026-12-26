import { describe, expect, it } from "vitest";
import type { PageTree } from "@store-builder/api-client";
import type { UiEdge, UiStep } from "./funnelAdapter";
import { inheritedEdge, linkPointsOf } from "./FlowLinkPoints";

const LABELS = { order: "Order placed", yes: "Yes", no: "No", next: "Continue" };

const button = (id: string, label: string) => ({ id, type: "button", props: { label } });

function step(key: string, elements: unknown[] = []): UiStep {
  const tree = { sections: [{ id: "s", rows: [{ id: "r", columns: [{ id: "c", elements }] }] }] } as unknown as PageTree;
  return { id: null, key, name: key, type: "custom", offerId: null, bumpOfferId: null, experimentId: null, seo: {}, tree, x: 0, y: 0 };
}

const edge = (over: Partial<UiEdge>): UiEdge => ({ id: Math.random().toString(36), serverId: null, fromStepKey: "sales", toStepKey: "pay", condition: "always", priority: 0, ...over });

describe("a button's dot on the funnel map", () => {
  const sales = step("sales", [button("b1", "Order now"), button("b2", "Order now")]);
  const points = linkPointsOf(sales, LABELS);

  it("follows the card's general arrow while it has none of its own, as the shopper does", () => {
    const always = edge({});
    expect(inheritedEdge(points, points[0], [always], "sales")).toBe(always);
    const anyButton = edge({ condition: "clicked_through", sourceElementId: null });
    expect(inheritedEdge(points, points[1], [anyButton], "sales")).toBe(anyButton);
  });

  it("leads nowhere when the card has no general arrow, or only another card's", () => {
    expect(inheritedEdge(points, points[0], [], "sales")).toBeUndefined();
    expect(inheritedEdge(points, points[0], [edge({ fromStepKey: "pay", toStepKey: "thanks" })], "sales")).toBeUndefined();
    // Another button's own arrow is that button's alone.
    expect(inheritedEdge(points, points[0], [edge({ condition: "clicked_through", sourceElementId: "b2" })], "sales")).toBeUndefined();
  });

  it("never lends an order its arrow: the order is an outcome of its own", () => {
    const checkout = { ...step("pay"), type: "checkout" as const };
    const [order] = linkPointsOf(checkout, LABELS);
    expect(inheritedEdge([order], order, [edge({ fromStepKey: "pay" })], "pay")).toBeUndefined();
  });
});
