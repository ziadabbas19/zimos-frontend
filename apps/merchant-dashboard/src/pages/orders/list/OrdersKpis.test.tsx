import { describe, expect, it } from "vitest";
import type { OrderPipeline } from "@store-builder/api-client";
import { deliveryRate, kpiLines } from "./OrdersKpis";

function pipeline(stages: Partial<OrderPipeline["stages"]>): OrderPipeline {
  return { stages: stages as OrderPipeline["stages"], total: Object.values(stages).reduce((sum, n) => sum + (n ?? 0), 0) };
}

describe("deliveryRate", () => {
  it("counts delivered out of the orders that were delivered or came back", () => {
    expect(deliveryRate(pipeline({ delivered: 600, returned: 84, cancelled: 80, shipped: 39 }))).toBeCloseTo(600 / 684);
  });

  it("counts a parcel that could not be delivered as an end too, as the reports do", () => {
    const failed = pipeline({ delivered: 3, delivery_failed: 1 });
    expect(deliveryRate(failed)).toBeCloseTo(0.75);
    expect(kpiLines(failed)).toMatchObject({ open: 0, ended: 4 });
  });

  it("has no rate while no order has reached either end", () => {
    expect(deliveryRate(pipeline({ pending_confirmation: 5 }))).toBeNull();
  });
});

describe("kpiLines", () => {
  it("says what is open, how many calls ended confirmed, and the closed orders behind the rates", () => {
    const lines = kpiLines(pipeline({ pending_confirmation: 30, ready_to_ship: 4, shipped: 39, delivered: 600, returned: 84, cancelled: 80 }));
    expect(lines.open).toBe(73);
    // Confirmed: everything past the call (4 + 39 + 600 + 84), out of those and the 80 cancelled.
    expect(lines.confirmRate).toBeCloseTo(727 / 807);
    expect(lines).toMatchObject({ delivered: 600, ended: 684 });
    expect(lines.returnedShare).toBeCloseTo(84 / 684);
  });

  it("has no rate while nothing was decided", () => {
    expect(kpiLines(pipeline({ pending_confirmation: 5 }))).toMatchObject({ open: 5, confirmRate: null, ended: 0, returnedShare: null });
  });
});
