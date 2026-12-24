import { useMemo, useRef, useState } from "react";
import { Button, cn } from "@store-builder/ui";
import type { ReportsCompare } from "@store-builder/api-client";
import { IconCalendar, IconCaretDown, IconCaretLeft, IconCaretRight, IconCheck } from "@/components/icons";
import { Popover } from "@/components/Popover";
import { PHONE_QUERY, useMediaQuery } from "@/components/report/useMediaQuery";
import { getIntlLocale, useCommon, useT, type Messages } from "@/i18n/LocaleContext";
import { REPORT_COMPARES, REPORT_PRESET_GROUPS, addDays, dayString, parseDay, type ReportPreset, type ReportRange } from "@/lib/reportRange";
import { dateFormat } from "@/lib/dates";
import { numberFormat } from "@/lib/numbers";

const STRINGS = {
  en: {
    label: "Date range",
    recent: "Day",
    last: "Last",
    toDate: "Up to today",
    season: "Season",
    today: "Today",
    yesterday: "Yesterday",
    "7d": "Last 7 days",
    "30d": "Last 30 days",
    "90d": "Last 90 days",
    "12m": "Last 12 months",
    week: "This week",
    month: "This month",
    quarter: "This quarter",
    year: "This year",
    lastWeek: "Last week",
    lastMonth: "Last month",
    lastQuarter: "Last quarter",
    lastYear: "Last year",
    whiteFriday: "White Friday sale",
    custom: "Custom dates",
    from: "From",
    to: "To",
    compareLabel: "Compare with",
    previous: "Previous period",
    compare_year: "Same days last year",
    year_weekday: "Last year, same weekdays",
    compare_custom: "Other dates",
    none: "No comparison",
    vs: "vs",
    pick: "Pick the first day, then the last.",
    apply: "Apply",
    earlier: "Earlier month",
    later: "Later month",
  },
  ar: {
    label: "الفترة",
    recent: "يوم",
    last: "آخر",
    toDate: "حتى اليوم",
    season: "مواسم",
    today: "اليوم",
    yesterday: "أمس",
    "7d": "آخر 7 أيام",
    "30d": "آخر 30 يومًا",
    "90d": "آخر 90 يومًا",
    "12m": "آخر 12 شهرًا",
    week: "هذا الأسبوع",
    month: "هذا الشهر",
    quarter: "هذا الربع",
    year: "هذا العام",
    lastWeek: "الأسبوع الماضي",
    lastMonth: "الشهر الماضي",
    lastQuarter: "الربع الماضي",
    lastYear: "العام الماضي",
    whiteFriday: "تخفيضات الجمعة البيضاء",
    custom: "تواريخ محددة",
    from: "من",
    to: "إلى",
    compareLabel: "المقارنة مع",
    previous: "الفترة السابقة",
    compare_year: "نفس الأيام العام الماضي",
    year_weekday: "العام الماضي بنفس أيام الأسبوع",
    compare_custom: "تواريخ أخرى",
    none: "بدون مقارنة",
    vs: "مقابل",
    pick: "اختر أول يوم ثم آخر يوم.",
    apply: "تطبيق",
    earlier: "الشهر السابق",
    later: "الشهر التالي",
  },
} satisfies Messages;

const TRIGGER =
  "inline-flex h-9 max-w-full cursor-pointer items-center gap-2 rounded-[0.5rem] border border-line-strong bg-paper-raised px-3 text-sm font-medium text-ink transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:h-11";
const OPTION =
  "flex min-h-9 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 text-start text-sm whitespace-nowrap transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:min-h-11";
const DATE_INPUT =
  "h-9 min-w-0 flex-1 rounded-[0.5rem] border border-line-strong bg-paper-raised px-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:h-11";

/** "1 – 21 Dec 2026", in the dashboard's language. */
function formatDays(fromDay: string, toDay: string): string {
  const [from, to] = [parseDay(fromDay), parseDay(toDay)];
  if (!from || !to) return "";
  const format = dateFormat({ day: "numeric", month: "short", year: "numeric" });
  return fromDay === toDay ? format.format(from) : format.formatRange(from, to);
}

interface Days {
  fromDay: string;
  toDay: string;
}

/** One month as a grid of days, the week from Saturday; the days still to come cannot be picked. */
function Month({ month, days, onPick }: { month: Date; days: { from: string; to: string }; onPick: (day: string) => void }) {
  const locale = getIntlLocale();
  const today = dayString(new Date());
  const lead = (month.getDay() + 1) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  // 6 January 2024 was a Saturday.
  const names = useMemo(() => Array.from({ length: 7 }, (_, i) => dateFormat({ weekday: "short" }, locale).format(new Date(2024, 0, 6 + i))), [locale]);
  const full = dateFormat({ dateStyle: "full" }, locale);
  const number = numberFormat({}, locale);
  return (
    <div className="w-[17.5rem]">
      <p className="mb-2 text-center text-sm font-semibold text-ink">{dateFormat({ month: "long", year: "numeric" }, locale).format(month)}</p>
      <div className="grid grid-cols-7 gap-y-0.5 text-center text-[11px] text-ink-soft" aria-hidden>
        {names.map((name) => (
          <span key={name} className="truncate px-0.5 pb-1">
            {name}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {Array.from({ length: count }, (_, i) => {
          const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
          const day = dayString(date);
          const edge = day === days.from || day === days.to;
          const inside = day >= days.from && day <= days.to;
          return (
            <button
              key={day}
              type="button"
              disabled={day > today}
              aria-label={full.format(date)}
              aria-pressed={inside}
              onClick={() => onPick(day)}
              style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
              className={cn(
                "h-9 cursor-pointer text-sm tabular-nums transition-colors focus-visible:relative focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:text-ink-soft/50",
                inside && !edge && "bg-primary-soft text-ink",
                edge && "bg-primary font-semibold text-white",
                day === days.from && "rounded-s-lg",
                day === days.to && "rounded-e-lg",
                !inside && "rounded-lg enabled:hover:bg-paper-sunken",
                day === today && !edge && "font-semibold text-primary"
              )}
            >
              {number.format(i + 1)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Two dates: typed, or picked on two months side by side (one on a phone). Nothing changes until Apply. */
function DaysPicker({ initial, onApply, onCancel }: { initial: Days; onApply: (days: Days) => void; onCancel: () => void }) {
  const t = useT(STRINGS);
  const common = useCommon();
  const phone = useMediaQuery(PHONE_QUERY);
  const [draft, setDraft] = useState(initial);
  // The first of two presses starts a new range; the second closes it, whichever is earlier.
  const [half, setHalf] = useState(false);
  const shown = phone ? 1 : 2;
  const [month, setMonth] = useState(() => {
    const last = parseDay(initial.toDay) ?? new Date();
    return new Date(last.getFullYear(), last.getMonth() - (shown - 1), 1);
  });
  const today = dayString(new Date());
  const move = (by: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1));
  const atEnd = dayString(new Date(month.getFullYear(), month.getMonth() + shown, 1)) > today;

  function pick(day: string) {
    if (!half) setDraft({ fromDay: day, toDay: day });
    else setDraft((d) => (day < d.fromDay ? { fromDay: day, toDay: d.fromDay } : { fromDay: d.fromDay, toDay: day }));
    setHalf(!half);
  }

  const valid = Boolean(parseDay(draft.fromDay) && parseDay(draft.toDay)) && draft.fromDay <= draft.toDay;
  const arrow = "flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-35 pointer-coarse:size-11";
  return (
    <div className="p-3">
      <div className="flex items-center gap-2">
        <input type="date" aria-label={t.from} value={draft.fromDay} max={today} onChange={(e) => setDraft((d) => ({ ...d, fromDay: e.target.value }))} className={DATE_INPUT} />
        <span aria-hidden className="text-ink-soft">
          –
        </span>
        <input type="date" aria-label={t.to} value={draft.toDay} max={today} onChange={(e) => setDraft((d) => ({ ...d, toDay: e.target.value }))} className={DATE_INPUT} />
      </div>
      <div className="relative mt-3">
        <button type="button" aria-label={t.earlier} onClick={() => move(-1)} className={cn(arrow, "absolute start-0 -top-2")}>
          <IconCaretLeft className="size-4 rtl:-scale-x-100" aria-hidden />
        </button>
        <button type="button" aria-label={t.later} disabled={atEnd} onClick={() => move(1)} className={cn(arrow, "absolute end-0 -top-2")}>
          <IconCaretRight className="size-4 rtl:-scale-x-100" aria-hidden />
        </button>
        <div className="flex justify-center gap-6">
          {Array.from({ length: shown }, (_, i) => (
            <Month key={i} month={new Date(month.getFullYear(), month.getMonth() + i, 1)} days={{ from: draft.fromDay, to: draft.toDay }} onPick={pick} />
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
        <p className="text-xs text-ink-soft">{t.pick}</p>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={onCancel}>
            {common.cancel}
          </Button>
          <Button size="sm" disabled={!valid} onClick={() => onApply(draft)}>
            {t.apply}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Option({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn(OPTION, on ? "font-semibold text-primary" : "text-ink")}>
      {label}
      {on && <IconCheck className="size-4 shrink-0" aria-hidden />}
    </button>
  );
}

/** The range picker (presets beside a calendar) and what to compare it with. */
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
  const [open, setOpen] = useState<"range" | "compare" | null>(null);
  const [otherDates, setOtherDates] = useState(false);
  const rangeRef = useRef<HTMLButtonElement>(null);
  const compareRef = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(null);
    setOtherDates(false);
  };
  const compareName = (compare: ReportsCompare) => (compare === "year" ? t.compare_year : compare === "custom" ? t.compare_custom : t[compare]);
  const compareText =
    range.compare === "custom" && range.compareFromDay && range.compareToDay
      ? `${t.vs} ${formatDays(range.compareFromDay, range.compareToDay)}`
      : range.compare === "none"
        ? t.none
        : `${t.vs} ${compareName(range.compare)}`;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <button ref={rangeRef} type="button" aria-haspopup="dialog" aria-expanded={open === "range"} aria-label={`${t.label}: ${range.preset === "custom" ? formatDays(range.fromDay, range.toDay) : t[range.preset]}`} onClick={() => setOpen("range")} className={TRIGGER}>
        <IconCalendar className="size-4 shrink-0 text-ink-soft" aria-hidden />
        <span className="truncate">{range.preset === "custom" ? formatDays(range.fromDay, range.toDay) : t[range.preset]}</span>
        <IconCaretDown className="size-3.5 shrink-0 text-ink-soft" aria-hidden />
      </button>
      <Popover open={open === "range"} onClose={close} anchorRef={rangeRef} closeLabel={common.close}>
        <div className="flex max-sm:flex-col">
          <div className="border-line p-2 max-sm:border-b sm:max-h-[25rem] sm:overflow-y-auto sm:border-e">
            {REPORT_PRESET_GROUPS.map((group) => (
              <div key={group.key} role="group" aria-label={t[group.key]} className="mb-1.5 max-sm:grid max-sm:grid-cols-2">
                <p className="px-2.5 pt-1 text-xs font-semibold text-ink-soft max-sm:col-span-2">{t[group.key]}</p>
                {group.presets.map((preset) => (
                  <Option
                    key={preset}
                    label={t[preset]}
                    on={range.preset === preset}
                    onClick={() => {
                      onPreset(preset);
                      close();
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
          <DaysPicker
            initial={range}
            onCancel={close}
            onApply={(days) => {
              onDays(days.fromDay, days.toDay);
              close();
            }}
          />
        </div>
      </Popover>

      {showCompare && (
        <>
          <button ref={compareRef} type="button" aria-haspopup="dialog" aria-expanded={open === "compare"} aria-label={`${t.compareLabel}: ${compareText}`} onClick={() => setOpen("compare")} className={TRIGGER}>
            <span className="truncate">{compareText}</span>
            <IconCaretDown className="size-3.5 shrink-0 text-ink-soft" aria-hidden />
          </button>
          <Popover open={open === "compare"} onClose={close} anchorRef={compareRef} closeLabel={common.close}>
            {otherDates ? (
              <DaysPicker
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
                  <Option
                    key={compare}
                    label={compareName(compare)}
                    on={range.compare === compare}
                    onClick={() => {
                      if (compare === "custom") return setOtherDates(true);
                      onCompare(compare);
                      close();
                    }}
                  />
                ))}
              </div>
            )}
          </Popover>
        </>
      )}
    </div>
  );
}
