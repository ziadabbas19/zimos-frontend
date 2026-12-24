import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { daysUntil, formatDay, hourName, weekdayName } from "@/lib/dates";

/**
 * The dashboard takes its icons from one file and its dates from one file:
 * a glyph or the way a date reads is changed there, and every page follows.
 * These checks keep a screen from growing its own again.
 */
const SRC = fileURLToPath(new URL("..", import.meta.url));

function sources(dir = SRC): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [relative(SRC, path).replaceAll("\\", "/")] : [];
  });
}

describe("one source", () => {
  it("draws every icon from components/icons", () => {
    // brandIcons and glyphs are the icon file's own helpers.
    const allowed = new Set(["components/icons.ts", "components/brandIcons.tsx", "components/glyphs.ts"]);
    const strays = sources().filter((file) => !allowed.has(file) && /from "lucide-react"/.test(readFileSync(join(SRC, file), "utf8")));
    expect(strays).toEqual([]);
  });

  it("writes every date through lib/dates", () => {
    const strays = sources().filter((file) => {
      if (file === "lib/dates.ts") return false;
      const text = readFileSync(join(SRC, file), "utf8");
      return /new Intl\.(DateTimeFormat|RelativeTimeFormat)\(|\.toLocale(Date|Time)String\(|new Date\([^)]*\)\.toLocaleString\(/.test(text);
    });
    expect(strays).toEqual([]);
  });
});

describe("lib/dates", () => {
  it("reads a calendar day as that day, whatever the device's time zone", () => {
    expect(formatDay("2026-12-24", { day: "numeric", month: "numeric", year: "numeric" })).toMatch(/24/);
    expect(formatDay("not a day")).toBe("");
  });

  it("counts the days to a deadline: 0 on the day, below 0 once passed", () => {
    const now = new Date(2026, 11, 24, 18, 0);
    expect(daysUntil("2026-12-24", now)).toBe(0);
    expect(daysUntil("2026-12-27", now)).toBe(3);
    expect(daysUntil("2026-12-20", now)).toBe(-4);
  });

  it("names an hour and a weekday without the device's clock", () => {
    expect(hourName(0)).toMatch(/12/);
    expect(weekdayName(0, "long", "en-US")).toBe("Sunday");
  });
});
