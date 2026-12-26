import { cn } from "@store-builder/ui";
import { PeriodPicker } from "@/components/date/PeriodPicker";
import { useT, type Messages } from "@/i18n/LocaleContext";
import type { AnalyticsPeriod } from "@/lib/analytics";

const STRINGS = {
  en: { compare: "Compare: previous period" },
  ar: { compare: "المقارنة: الفترة السابقة" },
} satisfies Messages;

/**
 * The period above the analytics, profit and funnel screens (PeriodPicker,
 * a ready one or picked dates), next to the always-on comparison chip.
 */
export function RangeSwitch({
  value,
  onChange,
  compare = true,
  className,
}: {
  value: AnalyticsPeriod;
  onChange: (value: AnalyticsPeriod) => void;
  /** The chip that names the comparison; off where the chart's legend does. */
  compare?: boolean;
  className?: string;
}) {
  const t = useT(STRINGS);
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <PeriodPicker value={value} onChange={onChange} />
      {compare && (
        <span className="inline-flex h-9 items-center rounded-[0.5rem] border border-line bg-paper-raised px-3 text-sm font-medium text-ink-soft">
          {t.compare}
        </span>
      )}
    </div>
  );
}
