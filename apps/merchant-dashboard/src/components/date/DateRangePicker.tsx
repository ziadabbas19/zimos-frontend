import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@store-builder/ui";
import { IconCalendar, IconCaretDown } from "@/components/icons";
import { ToneIcon } from "@/components/IconTile";
import { Popover } from "@/components/Popover";
import { PHONE_QUERY, useMediaQuery } from "@/components/report/useMediaQuery";
import { useCommon, useT, type Messages } from "@/i18n/LocaleContext";
import { addDays, dayString, storeToday, type Days } from "@/lib/reportRange";
import { DaysPicker, PresetRail } from "./DatePanel";
import { formatDays, useDatePresetNames, type DatePreset } from "./datePresets";

const STRINGS = {
  en: { label: "Date range", custom: "Pick dates" },
  ar: { label: "الفترة", custom: "اختر التواريخ" },
} satisfies Messages;

export const DATE_TRIGGER =
  "inline-flex h-9 max-w-full cursor-pointer items-center gap-2 rounded-[0.625rem] border border-line bg-paper-raised px-3 text-sm font-medium text-ink shadow-[var(--shadow-card)] transition-colors hover:border-primary/50 aria-expanded:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none pointer-coarse:h-11";

export interface DateRangePickerProps<K extends DatePreset> {
  /** The periods this page can answer, in the order they are offered. */
  presets: readonly K[];
  /** More of them, under a hairline: the ones reached for now and then. */
  more?: readonly K[];
  value: K | "custom";
  onPreset: (preset: K) => void;
  /** The dates on the page now: the button names them when no preset does, and the calendar opens on them. */
  days?: Days | null;
  /** Leave out where the API answers its ready periods alone: there is no calendar then. */
  onDays?: (days: Days) => void;
  /** The longest period the API answers for; a longer one cannot be applied. */
  maxDays?: number;
  /** What the period is of, for a screen reader. */
  label?: string;
  /** Opens in place, under its button, instead of floating: inside a sheet or a dialog, which hold the focus. */
  inline?: boolean;
  /** The dates beside the period's name, where nothing else on the page says them. */
  showDays?: boolean;
  className?: string;
}

/**
 * The dashboard's one way to choose a period: a button that names it, opening
 * into the ready periods beside a calendar. A ready period is taken at once;
 * picked dates wait for Apply. Every page that is read over time shows this
 * same control, with the periods its own report can answer.
 */
export function DateRangePicker<K extends DatePreset>({
  presets,
  more,
  value,
  onPreset,
  days,
  onDays,
  maxDays,
  label,
  inline,
  showDays,
  className,
}: DateRangePickerProps<K>) {
  const t = useT(STRINGS);
  const common = useCommon();
  const names = useDatePresetNames();
  const phone = useMediaQuery(PHONE_QUERY);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [align, setAlign] = useState<"start" | "end">("start");
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const name = label ?? t.label;
  const text = value === "custom" ? (days && formatDays(days)) || t.custom : names[value];

  // It opens toward the middle of the screen, whichever side of the page its button stands on.
  const toggle = () => {
    const box = button.current?.getBoundingClientRect();
    if (box) {
      const left = box.left + box.width / 2 < window.innerWidth / 2;
      setAlign(left === (document.documentElement.dir !== "rtl") ? "start" : "end");
    }
    setOpen(!open);
  };
  const close = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };
  // The keyboard goes on from the period in effect.
  useEffect(() => {
    if (!open) return;
    const start = panel.current?.querySelector<HTMLElement>('[data-preset][aria-pressed="true"]') ?? panel.current?.querySelector<HTMLElement>("button");
    start?.focus({ preventScroll: true });
  }, [open]);
  // The panel is drawn far from its button, so Tab is kept going round inside it.
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (inline && event.key === "Escape") {
      event.stopPropagation();
      return close();
    }
    if (inline || event.key !== "Tab") return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]), input'));
    const edge = event.shiftKey ? items[0] : items[items.length - 1];
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? items[items.length - 1] : items[0])?.focus();
  }

  const row = Boolean(onDays) && (phone || Boolean(inline));
  const now = storeToday();
  const body = (
    <div
      ref={panel}
      id={id}
      role="dialog"
      aria-label={name}
      onKeyDown={onKeyDown}
      className={cn("flex", row && "flex-col", !inline && !row && "sm:max-h-[27rem]", phone && !inline && onDays && "w-[calc(100vw_-_1rem)]")}
    >
      <div className={cn("flex min-w-0", onDays && (row ? "border-b border-line" : "border-e border-line"))}>
        <PresetRail
          presets={presets}
          more={more}
          value={value}
          row={row}
          onPreset={(preset) => {
            onPreset(preset);
            close();
          }}
        />
      </div>
      {onDays && (
        <DaysPicker
          single={inline}
          maxDays={maxDays}
          initial={days?.fromDay && days.toDay ? days : { fromDay: dayString(addDays(now, -29)), toDay: dayString(now) }}
          onCancel={close}
          onApply={(picked) => {
            onDays(picked);
            close();
          }}
        />
      )}
    </div>
  );

  return (
    <div className={cn("min-w-0", inline ? "w-full" : "inline-flex max-w-full", className)}>
      <button
        ref={button}
        type="button"
        data-slot="date-range"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`${name}: ${text}`}
        onClick={toggle}
        className={cn(DATE_TRIGGER, inline && "h-11 w-full")}
      >
        <ToneIcon icon={IconCalendar} />
        <span className="min-w-0 flex-1 truncate text-start">{text}</span>
        {showDays && value !== "custom" && days && <bdi className="truncate text-[13px] font-normal text-ink-soft">{formatDays(days)}</bdi>}
        <IconCaretDown className={cn("size-3.5 shrink-0 text-ink-soft transition-transform motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
      </button>
      {inline ? (
        open && <div className="date-panel mt-2 rounded-2xl border border-line bg-paper-raised">{body}</div>
      ) : (
        <Popover open={open} onClose={close} anchorRef={button} closeLabel={common.close} align={align} className="date-panel">
          {body}
        </Popover>
      )}
    </div>
  );
}
