import { describe, expect, it } from "vitest";
import { ORDER_LINES, ORDER_PROFIT, ORDER_RECEIVED, ORDER_RETURN_LOSS } from "./sample-store";

/** The home page prints these figures in its words and in its drawings: they have to add up. */
describe("the sample order's figures", () => {
  it("leave 78,951 received, 9,651 in profit, and 1,450 lost if it comes back", () => {
    expect(ORDER_RECEIVED).toBe(78_951);
    expect(ORDER_PROFIT).toBe(9_651);
    expect(ORDER_RETURN_LOSS).toBe(1_450);
  });

  it("take the order from its value to its profit, one cost after another", () => {
    const { value, profit, ...costs } = Object.fromEntries(ORDER_LINES.map(({ id, amount }) => [id, amount]));
    expect(Object.values(costs).reduce((left, cost) => left - cost, value)).toBe(profit);
  });
});
