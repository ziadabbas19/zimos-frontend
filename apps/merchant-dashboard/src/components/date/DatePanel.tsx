import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button, cn } from "@store-builder/ui";
import { IconArrowRight, IconCaretLeft, IconCaretRight } from "@/components/icons";
import { useMediaQuery } from "@/components/report/useMediaQuery";
import { fmt, useCommon, useT, type Messages } from "@/i18n/LocaleContext";
import { countOf } from "@/lib/plural";
import { addDays, dayString, parseDay, storeToday, type Days } from "@/lib/reportRange";
import { formatDays, useDatePresetNames, type DatePreset } from "./datePresets";
import { MonthGrid } from "./MonthGrid";
import "./dateRange.css";

const STRINGS = {
  en: {
    periods: "Ready periods",
    from: "From",
    to: "To",
    second: "Now the last day.",
    tooLong: "Up to {days} at a time.",
    apply: "Apply",
    earlier: "Earlier month",
    later: "Later month",
  },
  ar: {
    periods: "فترات جاهزة",
    from: "من",
    to: "إلى",
    second: "الآن اختر آخر يوم.",
    tooLong: "بحد أقصى {days} في المرة.",
    apply: "تطبيق",
    earlier: "الشهر السابق",
    later: "الشهر التالي",
  },
} satisfies Messages;

/** Two months side by side need this much room beside the ready periods. */
const ONE_MONTH = "(max-width: 56rem)";

const DATE_INPUT =
  "h-9 min-w-0 flex-1 rounded-[0.5rem] border border-line-strong bg-paper-raised px-2.5 text-sm text-ink tabular-nums focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:h-11";

/** Days from the first to the last, both counted. */
const lengthOf = ({ fromDay, toDay }: Days) => Math.round((parseDay(toDay)!.getTime() - parseDay(fromDay)!.getTime()) / 86_400_000) + 1;

/** The months, two typed dates, and Apply: nothing on the page changes before it. */
export function DaysPicker({
  initial,
  onApply,
  onCancel,
  maxDays,
  single,
}: {
  initial: Days;
  onApply: (days: Days) => void;
  onCancel: () => void;
  /** The longest period the page can be read for. */
  maxDays?: number;
  /** One month even where there is room for two. */
  single?: boolean;
}) {
  const t = useT(STRINGS);
  const common = useCommon();
  const narrow = useMediaQuery(ONE_MONTH);
  const shown = single || narrow ? 1 : 2;
  const today = dayString(storeToday());
  const [draft, setDraft] = useState(initial);
  // The first of two presses starts a new range; the second closes it, whichever is earlier.
  const [half, setHalf] = useState(false);
  // While the second is on its way the range reaches for the day under the pointer.
  const [pointed, setPointed] = useState<string | null>(null);
  const [month, setMonth] = useState(() => {
    const last = parseDay(initial.toDay) ?? new Date();
    return new Date(last.getFullYear(), last.getMonth() - (shown - 1), 1);
  });
  const [turn, setTurn] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const [toFocus, setToFocus] = useState<string | null>(null);

  const move = (by: number) => {
    setTurn(by);
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1));
  };
  const atEnd = dayString(new Date(month.getFullYear(), month.getMonth() + shown, 1)) > today;

  const order = (a: string, b: string): Days => (a <= b ? { fromDay: a, toDay: b } : { fromDay: b, toDay: a });
  function pick(day: string) {
    setDraft(half ? order(draft.fromDay, day) : { fromDay: day, toDay: day });
    setPointed(null);
    setHalf(!half);
  }

  // The arrows walk the days, over the edge of the month too; the page keys turn it.
  function onKeyDown(event: KeyboardEvent<HTMLElement>, day: string) {
    const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const steps: Record<string, number> = { ArrowRight: forward, ArrowLeft: -forward, ArrowDown: 7, ArrowUp: -7 };
    const at = parseDay(day)!;
    const next =
      event.key in steps
        ? addDays(at, steps[event.key])
        : event.key === "PageDown" || event.key === "PageUp"
          ? new Date(at.getFullYear(), at.getMonth() + (event.key === "PageDown" ? 1 : -1), Math.min(at.getDate(), 28))
          : null;
    if (!next) return;
    event.preventDefault();
    const target = dayString(next) > today ? today : dayString(next);
    const first = dayString(month);
    const after = dayString(new Date(month.getFullYear(), month.getMonth() + shown, 1));
    if (target < first) move(-1);
    else if (target >= after) move(1);
    setToFocus(target);
  }
  useLayoutEffect(() => {
    if (!toFocus) return;
    grid.current?.querySelector<HTMLElement>(`[data-day="${toFocus}"]`)?.focus();
    setToFocus(null);
  }, [toFocus, month]);

  const range = half && pointed ? order(draft.fromDay, pointed) : draft;
  const whole = Boolean(parseDay(draft.fromDay) && parseDay(draft.toDay)) && draft.fromDay <= draft.toDay;
  const tooLong = whole && maxDays !== undefined && lengthOf(draft) > maxDays;
  const months = Array.from({ length: shown }, (_, i) => new Date(month.getFullYear(), month.getMonth() + i, 1));
  // Tab lands on the range where it is on screen, or else on the first day shown.
  const onScreen = (day: string) => day >= dayString(months[0]) && day < dayString(new Date(month.getFullYear(), month.getMonth() + shown, 1));
  const stop = onScreen(draft.toDay) ? draft.toDay : onScreen(draft.fromDay) ? draft.fromDay : dayString(months[0]);
  const arrow =
    "absolute top-0 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-35 pointer-coarse:size-11";

  return (
    <div className="min-w-0 flex-1 p-3">
      <div className="flex items-center gap-2">
        <input type="date" aria-label={t.from} value={draft.fromDay} max={today} onChange={(e) => setDraft((d) => ({ ...d, fromDay: e.target.value }))} className={DATE_INPUT} />
        <IconArrowRight className="size-4 shrink-0 text-ink-soft rtl:-scale-x-100" aria-hidden />
        <input type="date" aria-label={t.to} value={draft.toDay} max={today} onChange={(e) => setDraft((d) => ({ ...d, toDay: e.target.value }))} className={DATE_INPUT} />
      </div>
      <div ref={grid} className="relative mt-3 overflow-hidden">
        <button type="button" aria-label={t.earlier} onClick={() => move(-1)} className={cn(arrow, "start-0")}>
          <IconCaretLeft className="size-4 rtl:-scale-x-100" aria-hidden />
        </button>
        <button type="button" aria-label={t.later} disabled={atEnd} onClick={() => move(1)} className={cn(arrow, "end-0")}>
          <IconCaretRight className="size-4 rtl:-scale-x-100" aria-hidden />
        </button>
        <div key={dayString(month)} onPointerLeave={() => setPointed(null)} style={{ "--turn": turn } as React.CSSProperties} className="date-months flex justify-center gap-7">
          {months.map((at) => (
            <MonthGrid key={dayString(at)} month={at} days={range} last={today} stop={stop} onPick={pick} onPoint={setPointed} onKeyDown={onKeyDown} />
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line pt-3">
        <p aria-live="polite" className={cn("min-w-0 text-xs leading-5", tooLong ? "font-medium text-danger" : "text-ink-soft")}>
          {tooLong ? (
            fmt(t.tooLong, { days: countOf("day", maxDays!) })
          ) : half ? (
            t.second
          ) : whole ? (
            <>
              <bdi className="font-medium text-ink">{formatDays(draft)}</bdi> · {countOf("day", lengthOf(draft))}
            </>
          ) : null}
        </p>
        <div className="ms-auto flex shrink-0 gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>
            {common.cancel}
          </Button>
          <Button type="button" size="sm" disabled={!whole || tooLong} onClick={() => onApply(draft)}>
            {t.apply}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The ready periods: a column beside the months, a row that scrolls over them on a phone. One soft mark glides between them. */
export function PresetRail<K extends DatePreset>({
  presets,
  more,
  value,
  onPreset,
  row,
}: {
  presets: readonly K[];
  /** The rest of what a page can answer, under a hairline. */
  more?: readonly K[];
  value: K | "custom";
  onPreset: (preset: K) => void;
  row: boolean;
}) {
  const t = useT(STRINGS);
  const names = useDatePresetNames();
  const box = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<string | null>(null);
  const [mark, setMark] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const at = over ?? value;
  useLayoutEffect(() => {
    const item = box.current?.querySelector<HTMLElement>(`[data-preset="${at}"]`);
    setMark(item ? { x: item.offsetLeft, y: item.offsetTop, w: item.offsetWidth, h: item.offsetHeight } : null);
  }, [at, row]);

  const option = (preset: K) => (
    <button
      key={preset}
      type="button"
      data-preset={preset}
      aria-pressed={value === preset}
      onClick={() => onPreset(preset)}
      onPointerEnter={() => setOver(preset)}
      onFocus={() => setOver(preset)}
      className={cn(
        "relative flex min-h-9 shrink-0 cursor-pointer items-center rounded-lg px-3 text-start text-[13px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none pointer-coarse:min-h-11",
        value === preset ? "font-semibold text-primary" : "font-medium text-ink"
      )}
    >
      {names[preset]}
    </button>
  );
  return (
    <div
      ref={box}
      role="group"
      aria-label={t.periods}
      onPointerLeave={() => setOver(null)}
      onBlur={() => setOver(null)}
      className={cn("relative flex p-2", row ? "gap-1 overflow-x-auto [scrollbar-width:none]" : "min-w-[10.5rem] flex-col overflow-y-auto")}
    >
      <span
        aria-hidden
        style={mark ? { translate: `${mark.x}px ${mark.y}px`, width: mark.w, height: mark.h } : undefined}
        className={cn("date-mark pointer-events-none absolute top-0 left-0 rounded-lg bg-primary-soft", !mark && "opacity-0")}
      />
      {presets.map(option)}
      {more && more.length > 0 && (
        <>
          <span aria-hidden className={cn("shrink-0 bg-line", row ? "mx-1 my-2 w-px" : "mx-3 my-1.5 h-px")} />
          {more.map(option)}
        </>
      )}
    </div>
  );
}
