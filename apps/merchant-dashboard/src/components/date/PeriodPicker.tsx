import { ANALYTICS_PRESETS, daysOfPeriod, isPicked, pickedPeriod, type AnalyticsPeriod } from "@/lib/analytics";
import { MAX_REPORT_DAYS } from "@/lib/reportRange";
import { DateRangePicker } from "./DateRangePicker";

/** A list that is not read over time until it is asked to be. */
export type ListPeriod = AnalyticsPeriod | "any";

const LIST_PRESETS = ["any", ...ANALYTICS_PRESETS] as const;

interface Shared {
  label?: string;
  /** The dates beside the period's name, where nothing else on the page says them. */
  showDays?: boolean;
  /** Opens in place: inside a sheet. */
  inline?: boolean;
  className?: string;
}

/** The period of a report: DateRangePicker over an AnalyticsPeriod, a year at most, as the API reads it. */
export function PeriodPicker({ value, onChange, ...rest }: Shared & { value: AnalyticsPeriod; onChange: (period: AnalyticsPeriod) => void }) {
  return (
    <DateRangePicker
      {...rest}
      presets={ANALYTICS_PRESETS}
      value={isPicked(value) ? "custom" : value}
      onPreset={onChange}
      days={daysOfPeriod(value)}
      onDays={(days) => onChange(pickedPeriod(days))}
      maxDays={MAX_REPORT_DAYS}
    />
  );
}

/** The period of a list, which may be left open. */
export function ListPeriodPicker({ value, onChange, ...rest }: Shared & { value: ListPeriod; onChange: (period: ListPeriod) => void }) {
  return (
    <DateRangePicker
      {...rest}
      presets={LIST_PRESETS}
      value={value !== "any" && isPicked(value) ? "custom" : value}
      onPreset={onChange}
      days={value === "any" ? null : daysOfPeriod(value)}
      onDays={(days) => onChange(pickedPeriod(days))}
    />
  );
}
