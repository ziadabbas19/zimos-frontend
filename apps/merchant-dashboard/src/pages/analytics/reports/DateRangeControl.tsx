import { useRef, useState } from "react";
import { cn } from "@store-builder/ui";
import type { ReportsCompare } from "@store-builder/api-client";
import { DATE_TRIGGER, DateRangePicker } from "@/components/date/DateRangePicker";
import { DaysPicker } from "@/components/date/DatePanel";
import { formatDays } from "@/components/date/datePresets";
import { IconCaretDown, IconCheck } from "@/components/icons";
import { Popover } from "@/components/Popover";
import { useCommon, useT, type Messages } from "@/i18n/LocaleContext";
import {
  MAIN_REPORT_PRESETS,
  MAX_REPORT_DAYS,
  MORE_REPORT_PRESETS,
  REPORT_COMPARES,
  addDays,
  dayString,
  parseDay,
  type Days,
  type ReportPreset,
  type ReportRange,
} from "@/lib/reportRange";

const STRINGS = {
  en: {
    compareLabel: "Compare with",
    previous: "Previous period",
    compare_year: "Same days last year",
    year_weekday: "Last year, same weekdays",
    compare_custom: "Other dates",
    none: "No comparison",
    vs: "vs",
  },
  ar: {
    compareLabel: "المقارنة مع",
    previous: "الفترة السابقة",
    compare_year: "نفس الأيام العام الماضي",
    year_weekday: "العام الماضي بنفس أيام الأسبوع",
    compare_custom: "تواريخ أخرى",
    none: "بدون مقارنة",
    vs: "مقابل",
  },
} satisfies Messages;

const OPTION =
  "flex min-h-9 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 text-start text-sm whitespace-nowrap transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:min-h-11";

/** The reports' period (DateRangePicker) and what to compare it with. */
export function DateRangeControl({
  range,
  onPreset,
  onDays,
  onCompare,
  showCompare = true,
}: {
  range: ReportRange;
  onPreset: (preset: ReportPreset) => void;
  onDays: (fromDay: string, toDay: string) => void;
  onCompare: (compare: ReportsCompare, days?: Days) => void;
  showCompare?: boolean;
}) {
  const t = useT(STRINGS);
  const common = useCommon();
  const [open, setOpen] = useState(false);
  const [otherDates, setOtherDates] = useState(false);
  const compareRef = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    setOtherDates(false);
  };
  const compareName = (compare: ReportsCompare) => (compare === "year" ? t.compare_year : compare === "custom" ? t.compare_custom : t[compare]);
  const compareText =
    range.compare === "custom" && range.compareFromDay && range.compareToDay
      ? `${t.vs} ${formatDays({ fromDay: range.compareFromDay, toDay: range.compareToDay })}`
      : range.compare === "none"
        ? t.none
        : `${t.vs} ${compareName(range.compare)}`;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <DateRangePicker
        presets={MAIN_REPORT_PRESETS}
        more={MORE_REPORT_PRESETS}
        value={range.preset}
        onPreset={onPreset}
        days={range}
        onDays={(days) => onDays(days.fromDay, days.toDay)}
        maxDays={MAX_REPORT_DAYS}
      />
      {showCompare && (
        <>
          <button ref={compareRef} type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={`${t.compareLabel}: ${compareText}`} onClick={() => setOpen(true)} className={DATE_TRIGGER}>
            <span className="truncate">{compareText}</span>
            <IconCaretDown className="size-3.5 shrink-0 text-ink-soft" aria-hidden />
          </button>
          <Popover open={open} onClose={close} anchorRef={compareRef} closeLabel={common.close} className="date-panel">
            {otherDates ? (
              <DaysPicker
                maxDays={MAX_REPORT_DAYS}
                initial={{
                  fromDay: range.compareFromDay ?? dayString(addDays(parseDay(range.fromDay)!, -30)),
                  toDay: range.compareToDay ?? dayString(addDays(parseDay(range.fromDay)!, -1)),
                }}
                onCancel={close}
                onApply={(days) => {
                  onCompare("custom", days);
                  close();
                }}
              />
            ) : (
              <div className="p-2">
                {REPORT_COMPARES.map((compare) => (
                  <button
                    key={compare}
                    type="button"
                    aria-pressed={range.compare === compare}
                    onClick={() => {
                      if (compare === "custom") return setOtherDates(true);
                      onCompare(compare);
                      close();
                    }}
                    className={cn(OPTION, range.compare === compare ? "font-semibold text-primary" : "text-ink")}
                  >
                    {compareName(compare)}
                    {range.compare === compare && <IconCheck className="size-4 shrink-0" aria-hidden />}
                  </button>
                ))}
              </div>
            )}
          </Popover>
        </>
      )}
    </div>
  );
}
