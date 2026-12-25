import { useMemo, type KeyboardEvent } from "react";
import { cn } from "@store-builder/ui";
import { getIntlLocale } from "@/i18n/LocaleContext";
import { dateFormat } from "@/lib/dates";
import { numberFormat } from "@/lib/numbers";
import { dayString, type Days } from "@/lib/reportRange";

export interface MonthGridProps {
  /** Any day of the month to draw. */
  month: Date;
  days: Days;
  /** The last day that can be picked. */
  last: string;
  /** The one day Tab stops at; the arrows go on from it. */
  stop: string;
  onPick: (day: string) => void;
  onPoint: (day: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>, day: string) => void;
}

/** One month as a grid of days, the week from Saturday; the days still to come cannot be picked. */
export function MonthGrid({ month, days, last, stop, onPick, onPoint, onKeyDown }: MonthGridProps) {
  const locale = getIntlLocale();
  const today = dayString(new Date());
  const lead = (month.getDay() + 1) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  // 6 January 2024 was a Saturday.
  const names = useMemo(() => Array.from({ length: 7 }, (_, i) => dateFormat({ weekday: "narrow" }, locale).format(new Date(2024, 0, 6 + i))), [locale]);
  const full = dateFormat({ dateStyle: "full" }, locale);
  const number = numberFormat({}, locale);
  const title = dateFormat({ month: "long", year: "numeric" }, locale).format(month);
  return (
    <div className="w-full sm:w-[16.5rem]">
      <p className="mb-2 flex h-9 items-center justify-center text-sm font-semibold text-ink pointer-coarse:h-11">{title}</p>
      <div className="grid grid-cols-7 text-center text-[11px] text-ink-soft" aria-hidden>
        {names.map((name, i) => (
          <span key={i} className="pb-1.5">
            {name}
          </span>
        ))}
      </div>
      <div role="group" aria-label={title} className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: count }, (_, i) => {
          const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
          const day = dayString(date);
          const first = day === days.fromDay;
          const end = day === days.toDay;
          const inside = day >= days.fromDay && day <= days.toDay;
          // The band runs under the days, cell to cell; the two ends are round marks on it, and it is round again at each week's edges.
          const column = (lead + i) % 7;
          return (
            <span
              key={day}
              style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
              className={cn(
                "date-band flex",
                inside && !(first && end) && "bg-primary-soft",
                (first || column === 0 || i === 0) && "rounded-s-full",
                (end || column === 6 || i === count - 1) && "rounded-e-full"
              )}
            >
              <button
                type="button"
                data-day={day}
                disabled={day > last}
                tabIndex={day === stop ? 0 : -1}
                aria-label={full.format(date)}
                aria-pressed={inside}
                aria-current={day === today ? "date" : undefined}
                onClick={() => onPick(day)}
                onPointerEnter={() => onPoint(day)}
                onFocus={() => onPoint(day)}
                onKeyDown={(event) => onKeyDown(event, day)}
                className={cn(
                  "date-day relative mx-auto size-9 cursor-pointer rounded-full text-[13px] tabular-nums focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:text-ink-soft/45",
                  first || end ? "bg-primary font-semibold text-white" : "text-ink enabled:hover:bg-primary/15",
                  day === today && !first && !end && "font-semibold text-primary after:absolute after:inset-x-0 after:bottom-1 after:mx-auto after:size-1 after:rounded-full after:bg-primary"
                )}
              >
                {number.format(i + 1)}
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}
