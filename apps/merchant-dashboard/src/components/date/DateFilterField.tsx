import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { formatDate } from "@/lib/dates";
import { presetDays, dayString, storeToday } from "@/lib/reportRange";
import { DateRangePicker } from "./DateRangePicker";
import { formatDays, useDatePresetNames } from "./datePresets";

const STRINGS = {
  en: { from: "From {day}", to: "Until {day}" },
  ar: { from: "من {day}", to: "حتى {day}" },
} satisfies Messages;

/** Two days as a list's filter keeps them: "YYYY-MM-DD", "" where it is open. */
export interface DateFilter {
  from: string;
  to: string;
}

const PRESETS = ["today", "yesterday", "7d", "30d", "90d", "month", "lastMonth"] as const;
type FilterPreset = (typeof PRESETS)[number];

/** The days of a ready period, both included: on this device's calendar, or on `timeZone`'s for a list the server filters by the store's days. */
export function filterDays(preset: FilterPreset, timeZone?: string): DateFilter {
  const [first, last] = presetDays(preset, storeToday(timeZone));
  return { from: dayString(first), to: dayString(last) };
}

/** The ready period two dates amount to today, if any. */
const presetOf = ({ from, to }: DateFilter, timeZone?: string): FilterPreset | undefined =>
  PRESETS.find((preset) => {
    const days = filterDays(preset, timeZone);
    return days.from === from && days.to === to;
  });

/** What a filter's two dates say, for its chip: «Last 7 days», «1 – 21 Dec 2026», «From 1 Dec 2026». */
export function useDateFilterText(timeZone?: string): (filter: DateFilter) => string {
  const t = useT(STRINGS);
  const names = useDatePresetNames();
  return ({ from, to }) => {
    const preset = presetOf({ from, to }, timeZone);
    if (preset) return names[preset];
    if (from && to) return formatDays({ fromDay: from, toDay: to });
    const day = formatDate(`${from || to}T00:00:00`);
    return fmt(from ? t.from : t.to, { day });
  };
}

/**
 * The dates of a filter sheet or a dialog: the dashboard's period control,
 * opening in place, over the two dates the filter keeps. `clearable` offers
 * "Any time", which leaves both empty.
 */
export function DateFilterField({
  value,
  onChange,
  label,
  clearable,
  timeZone,
}: {
  value: DateFilter;
  onChange: (next: DateFilter) => void;
  label?: string;
  clearable?: boolean;
  /** The store's, where the server reads the days on its clock (the orders). Left out: this device's. */
  timeZone?: string;
}) {
  const { from, to } = value;
  const presets = clearable ? (["any", ...PRESETS] as const) : PRESETS;
  return (
    <DateRangePicker
      inline
      label={label}
      presets={presets}
      value={!from && !to && clearable ? "any" : (presetOf(value, timeZone) ?? "custom")}
      onPreset={(preset) => onChange(preset === "any" ? { from: "", to: "" } : filterDays(preset, timeZone))}
      // One end alone comes from an address written before: the calendar opens on the day it has.
      days={from || to ? { fromDay: from || to, toDay: to || from } : null}
      onDays={(days) => onChange({ from: days.fromDay, to: days.toDay })}
    />
  );
}
