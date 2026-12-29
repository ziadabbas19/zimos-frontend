import { describe, expect, it } from "vitest";
import { MONTH_LINES, ORDER_LINES, ORDER_PROFIT, ORDER_RECEIVED, ORDER_RETURN_LOSS, SAMPLE_MONTH } from "./sample-store";

/** The home page prints these figures beside screens that show them: they have to add up. */
describe("the sample store's figures", () => {
  it("come down from total sales to the profit, line by line", () => {
    let left = 0;
    for (const { id, sum } of MONTH_LINES) {
      const { amount } = SAMPLE_MONTH[id];
      if (id === "total") left = amount;
      else if (sum) expect(amount, id).toBe(left);
      else left -= amount;
    }
    expect(left).toBe(134_716);
  });

  it("count each of the month's orders once", () => {
    const { total, cancelled, returned, open, delivered } = SAMPLE_MONTH;
    expect(cancelled.orders + returned.orders + open.orders + delivered.orders).toBe(total.orders);
  });

  it("leave the followed order 78,951 received, 9,651 in profit, and 1,450 lost if it comes back", () => {
    expect(ORDER_RECEIVED).toBe(78_951);
    expect(ORDER_PROFIT).toBe(9_651);
    expect(ORDER_RETURN_LOSS).toBe(1_450);
  });

  it("take the followed order from its value to its profit, one cost after another", () => {
    const { value, profit, ...costs } = Object.fromEntries(ORDER_LINES.map(({ id, amount }) => [id, amount]));
    expect(Object.values(costs).reduce((left, cost) => left - cost, value)).toBe(profit);
  });
});
