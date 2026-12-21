import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@store-builder/ui";
import type { ComparePoint } from "@/components/charts";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { Change } from "./Change";
import { LinePlot, PlotLegend } from "./LinePlot";
import { useCountUp } from "./useCountUp";
import "./board.css";

const STRINGS = {
  en: { metric: "What the chart shows" },
  ar: { metric: "الرقم المعروض في الرسم" },
} satisfies Messages;

export interface PeakMetric {
  key: string;
  /** As in the menu and over the number: «إجمالي المبيعات». */
  label: string;
  value: number;
  change?: number | null;
  inverted?: boolean;
  format: (value: number) => string;
  formatAxis?: (value: number) => string;
  points: ComparePoint[];
  /** The report behind this metric. */
  to?: string;
}

export interface PeakCardProps {
  /** The first is shown when the card opens; one alone has no menu. */
  metrics: PeakMetric[];
  /** The two periods as the legend names them: «1–21 ديسمبر». */
  currentLabel: string;
  previousLabel: string;
  height?: number;
  className?: string;
}

function Figure({ metric }: { metric: PeakMetric }) {
  const shown = useCountUp(metric.value);
  return (
    <p className="mt-1 text-4xl leading-tight font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-5xl">
      {/* The figure itself is read out, not the digits it runs through. */}
      <span className="sr-only">{metric.format(metric.value)}</span>
      <bdi aria-hidden>{metric.format(shown === metric.value ? shown : Math.round(shown))}</bdi>
    </p>
  );
}

/**
 * The board's one loud card: a number in large type over its line, lit on a
 * dark ground, with a beacon on the highest point and a menu that puts
 * another metric on the same chart. Everything else on the page is quiet so
 * that this is read first.
 */
export function PeakCard({ metrics, currentLabel, previousLabel, height = 260, className }: PeakCardProps) {
  const t = useT(STRINGS);
  const id = useId();
  const [key, setKey] = useState(metrics[0]?.key);
  const metric = metrics.find((m) => m.key === key) ?? metrics[0];
  if (!metric) return null;
  const compared = metric.points.some((p) => p.previous !== null);

  return (
    <section
      aria-labelledby={id}
      data-slot="peak-card"
      className={cn("board-peak flex h-full min-w-0 flex-col overflow-hidden rounded-[var(--radius-card)] p-4 shadow-[var(--shadow-raised)] sm:p-5", className)}
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h3 id={id} className="min-w-0 text-sm font-medium text-white/90">
          {metric.to ? (
            <ViewLink
              to={metric.to}
              className="rounded underline decoration-white/40 decoration-dotted underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white pointer-coarse:inline-block pointer-coarse:py-3"
            >
              {metric.label}
            </ViewLink>
          ) : (
            metric.label
          )}
        </h3>
        {metrics.length > 1 && (
          <span className="relative">
            <select
              aria-label={t.metric}
              value={metric.key}
              onChange={(event) => setKey(event.target.value)}
              className="h-9 max-w-52 cursor-pointer appearance-none truncate rounded-full border border-white/20 bg-white/12 ps-3.5 pe-8 text-[13px] font-medium text-white hover:bg-white/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white pointer-coarse:h-11 [&>option]:bg-paper-raised [&>option]:text-ink"
            >
              {metrics.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-white/80" />
          </span>
        )}
      </div>

      {/* A figure of its own per metric: it counts between periods, never from pounds to orders. */}
      <Figure key={metric.key} metric={metric} />
      {metric.change !== undefined && (
        <p className="mt-1.5">
          <Change percent={metric.change} inverted={metric.inverted} lit />
        </p>
      )}

      <div className="mt-auto pt-4">
        <LinePlot
          lit
          points={metric.points}
          format={metric.format}
          formatAxis={metric.formatAxis}
          summary={metric.label}
          currentLabel={currentLabel}
          previousLabel={previousLabel}
          height={height}
        />
        <PlotLegend lit currentLabel={currentLabel} previousLabel={compared ? previousLabel : null} />
      </div>
    </section>
  );
}
