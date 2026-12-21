import { describe, expect, it } from "vitest";
import { usualDay, usualWindows, verdictOf, WEEKS, type DayNumbers } from "./usual";

const day = (visits: number, checkouts: number, orders: number): DayNumbers => ({ visits, checkouts, orders, sales: orders * 100 });
const USUAL = day(1000, 80, 40);

describe("today against an ordinary day", () => {
  it("looks back on the same hours of the same weekday", () => {
    const at = new Date(2026, 11, 21, 14, 30).getTime();
    const { today, before } = usualWindows(at);
    expect(before).toHaveLength(WEEKS);
    before.forEach(({ from, to }, i) => {
      expect(new Date(from).getDay()).toBe(new Date(today.from).getDay());
      expect(new Date(from).getHours()).toBe(0);
      expect([new Date(to).getHours(), new Date(to).getMinutes()]).toEqual([14, 30]);
      expect(new Date(from).getDate()).toBe(new Date(2026, 11, 21 - 7 * (i + 1)).getDate());
    });
  });

  it("averages the days the store was open, and calls one day no habit", () => {
    expect(usualDay([day(100, 10, 4), day(200, 20, 8), day(0, 0, 0), day(0, 0, 0)])).toEqual(day(150, 15, 6));
    expect(usualDay([day(100, 10, 4), day(0, 0, 0)])).toBeNull();
  });

  it("says nothing of a store with too few orders to compare", () => {
    expect(verdictOf(day(10, 1, 0), null)).toBe("few");
    expect(verdictOf(day(10, 1, 0), day(60, 5, 3))).toBe("few");
  });

  it("does not make news of an ordinary swing", () => {
    expect(verdictOf(day(1000, 80, 31), USUAL)).toBe("usual");
    // Half as many, on a day of eight: still luck.
    expect(verdictOf(day(100, 10, 4), day(200, 20, 8))).toBe("usual");
  });

  it("names the first step that fell short", () => {
    expect(verdictOf(day(1000, 80, 70), USUAL)).toBe("above");
    expect(verdictOf(day(400, 32, 16), USUAL)).toBe("fewerVisits");
    expect(verdictOf(day(1000, 30, 15), USUAL)).toBe("fewerCheckouts");
    expect(verdictOf(day(1000, 80, 10), USUAL)).toBe("fewerPurchases");
    expect(verdictOf(day(800, 52, 21), USUAL)).toBe("below");
    expect(verdictOf(day(0, 0, 0), USUAL)).toBe("fewerVisits");
  });
});
