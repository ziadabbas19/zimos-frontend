import { afterEach, describe, expect, it, vi } from "vitest";
import { dayString, reportQuery, resolveReportRange, storeToday } from "./reportRange";

// Monday 21 December 2026, in the afternoon.
const NOW = new Date(2026, 11, 21, 14, 30);
const at = (query: string, now = NOW) => resolveReportRange(new URLSearchParams(query), now);
const days = (query: string, now = NOW) => {
  const range = at(query, now);
  return [range.fromDay, range.toDay];
};

describe("the store's today", () => {
  afterEach(() => vi.useRealTimers());

  it("is the day on the store's clock, not on this device's", () => {
    vi.useFakeTimers({ now: new Date("2026-12-21T22:30:00Z") });
    expect(dayString(storeToday("Africa/Cairo"))).toBe("2026-12-22");
    expect(dayString(storeToday("America/New_York"))).toBe("2026-12-21");
  });

  it("is this device's when the zone is unknown", () => {
    vi.useFakeTimers({ now: NOW });
    expect(dayString(storeToday("Nowhere/Land"))).toBe("2026-12-21");
  });
});

describe("the presets", () => {
  it.each([
    ["week", "2026-12-19", "2026-12-21"], // from Saturday
    ["lastWeek", "2026-12-12", "2026-12-18"],
    ["month", "2026-12-01", "2026-12-21"],
    ["lastMonth", "2026-11-01", "2026-11-30"],
    ["quarter", "2026-10-01", "2026-12-21"],
    ["lastQuarter", "2026-07-01", "2026-09-30"],
    ["year", "2026-01-01", "2026-12-21"],
    ["lastYear", "2025-01-01", "2025-12-31"],
    ["whiteFriday", "2026-11-27", "2026-11-30"],
  ])("%s is %s to %s", (preset, from, to) => {
    expect(days(`range=${preset}`)).toEqual([from, to]);
  });

  it("reads last year's sale until this year's has begun, and stops at today inside it", () => {
    expect(days("range=whiteFriday", new Date(2026, 9, 1, 12))).toEqual(["2025-11-28", "2025-12-01"]);
    expect(days("range=whiteFriday", new Date(2026, 10, 28, 12))).toEqual(["2026-11-27", "2026-11-28"]);
  });

  it("finds the last quarter in the year before", () => {
    expect(days("range=lastQuarter", new Date(2026, 1, 3, 12))).toEqual(["2025-10-01", "2025-12-31"]);
  });

  it("never asks for an hour that has not come", () => {
    expect(at("range=today").to).toBe(NOW.toISOString());
  });
});

describe("the comparison", () => {
  it("sends the picked days, the last one whole", () => {
    const query = reportQuery(at("compare=custom&compareFrom=2026-06-01&compareTo=2026-06-30"));
    expect(query).toMatchObject({
      compare: "custom",
      compareFrom: new Date(2026, 5, 1).toISOString(),
      compareTo: new Date(2026, 6, 1).toISOString(),
    });
  });

  it("falls back to the previous period when the picked days are missing or reversed", () => {
    for (const query of ["compare=custom", "compare=custom&compareFrom=2026-06-30&compareTo=2026-06-01", "compare=nonsense"]) {
      const sent = reportQuery(at(query));
      expect(sent.compare).toBe("previous");
      expect(sent).not.toHaveProperty("compareFrom");
    }
  });

  it("knows last year by the weekday too", () => {
    expect(reportQuery(at("compare=year_weekday")).compare).toBe("year_weekday");
  });
});
