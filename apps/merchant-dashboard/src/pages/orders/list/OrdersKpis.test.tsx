import { describe, expect, it } from "vitest";
import type { OrderPipeline } from "@store-builder/api-client";
import { deliveryRate } from "./OrdersKpis";

function pipeline(stages: Partial<OrderPipeline["stages"]>): OrderPipeline {
  return { stages: stages as OrderPipeline["stages"], total: Object.values(stages).reduce((sum, n) => sum + (n ?? 0), 0) };
}

describe("deliveryRate", () => {
  it("counts delivered out of the orders that were delivered or came back", () => {
    expect(deliveryRate(pipeline({ delivered: 600, returned: 84, cancelled: 80, shipped: 39 }))).toBeCloseTo(600 / 684);
  });

  it("has no rate while no order has reached either end", () => {
    expect(deliveryRate(pipeline({ pending_confirmation: 5 }))).toBeNull();
  });
});
