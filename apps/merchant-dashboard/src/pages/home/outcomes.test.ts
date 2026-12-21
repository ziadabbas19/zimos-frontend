import { describe, expect, it } from "vitest";
import { ORDER_STAGES, type OrderPipeline, type OrderStage } from "@store-builder/api-client";
import { OPEN_STAGES, outOfHundred, outcomesOf } from "./outcomes";

const pipeline = (counts: Partial<Record<OrderStage, number>>): OrderPipeline => ({
  stages: Object.fromEntries(ORDER_STAGES.map((stage) => [stage, counts[stage] ?? 0])) as Record<OrderStage, number>,
  total: Object.values(counts).reduce((sum, count) => sum + count, 0),
});

describe("how orders ended", () => {
  it("knows every stage: ended, or still open", () => {
    expect([...OPEN_STAGES, "delivered", "returned", "cancelled"].sort()).toEqual([...ORDER_STAGES].sort());
  });

  it("puts an order in one of four, and leaves out one not paid online yet", () => {
    expect(outcomesOf(pipeline({ delivered: 5, returned: 1, cancelled: 2, pending_confirmation: 3, shipped: 4, delivery_failed: 1, awaiting_payment: 9 }))).toEqual({
      delivered: 5,
      returned: 1,
      cancelled: 2,
      open: 8,
    });
  });
});

describe("of every hundred orders", () => {
  it("adds up to exactly a hundred, whatever the rounding", () => {
    for (const counts of [[1, 1, 1, 0], [120, 15, 20, 49], [1, 2, 3, 1], [999, 1, 0, 0]]) {
      expect(outOfHundred(counts).reduce((sum, share) => sum + share, 0), counts.join()).toBe(100);
    }
  });

  it("gives what is left over to the largest remainders", () => {
    // 28.57, 28.57, 28.57, 14.29: 98 rounded down, so two of the three larger remainders take one each.
    expect(outOfHundred([2, 2, 2, 1])).toEqual([29, 29, 28, 14]);
  });

  it("is all zeros for no orders", () => {
    expect(outOfHundred([0, 0, 0, 0])).toEqual([0, 0, 0, 0]);
  });
});
