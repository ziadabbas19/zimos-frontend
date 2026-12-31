import { describe, expect, it } from "vitest";
import { rangeNow } from "./timeWindow";
import { rangeWindows } from "./analytics";
import { resolveReportRange } from "./reportRange";
import { webRangeWindow } from "./webAnalytics";

const at = (iso: string) => new Date(iso).getTime();

describe("a date range's now", () => {
  it("is the start of the next minute, so nothing up to now is left out", () => {
    expect(new Date(rangeNow(at("2026-10-30T10:15:20.123Z"))).toISOString()).toBe("2026-10-30T10:16:00.000Z");
    expect(new Date(rangeNow(at("2026-10-30T10:15:00.000Z"))).toISOString()).toBe("2026-10-30T10:15:00.000Z");
  });

  it("gives the same windows for every read within a minute", () => {
    const first = rangeWindows("30d", at("2026-10-30T10:15:01.000Z"));
    const later = rangeWindows("30d", at("2026-10-30T10:15:59.999Z"));
    expect(later).toEqual(first);
    expect(first.current.to).toBe("2026-10-30T10:16:00.000Z");
    expect(first.previous.to).toBe(first.current.from);

    expect(webRangeWindow("7d", at("2026-10-30T10:15:01.000Z"))).toEqual(webRangeWindow("7d", at("2026-10-30T10:15:42.000Z")));
    expect(webRangeWindow("7d", at("2026-10-30T10:15:01.000Z")).to).toBe("2026-10-30T10:16:00.000Z");
  });

  it("counts a named period as the reports count it, so one name is one number", () => {
    const evening = at("2026-10-30T16:00:00.000Z");
    for (const [here, there] of [["today", "today"], ["yesterday", "yesterday"], ["7d", "7d"], ["30d", "30d"], ["90d", "90d"], ["365d", "12m"]] as const) {
      const report = resolveReportRange(new URLSearchParams({ range: there }), new Date(evening));
      expect(rangeWindows(here, evening).current, here).toEqual({ from: report.from, to: report.to });
    }
    // The comparison is the same length, right before it.
    const { current, previous } = rangeWindows("30d", evening);
    expect(previous.to).toBe(current.from);
  });

  it("still moves on with the next minute", () => {
    expect(rangeWindows("7d", at("2026-10-30T10:16:00.001Z")).current.to).toBe("2026-10-30T10:17:00.000Z");
  });
});
