import { useId, useState } from "react";
import { Card, cn } from "@store-builder/ui";
import type { ComparePoint } from "@/components/charts";
import type { IconComponent } from "@/components/icons";
import { IconTile, type TileTone } from "@/components/IconTile";
import { TitleMenu } from "@/components/TitleMenu";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { Change } from "./Change";
import { LinePlot, PlotLegend } from "./LinePlot";
import { useCountUp } from "./useCountUp";
import "./board.css";

const STRINGS = {
  en: { metric: "What the chart shows", report: "View report" },
  ar: { metric: "الرقم المعروض في الرسم", report: "عرض التقرير" },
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
  /** Beside its name in the tabs. */
  icon?: IconComponent;
  /** The icon's colour, by what the figure is about (IconTile). */
  tone?: TileTone;
}

export interface PeakCardProps {
  /** The first is shown when the card opens; one alone has no menu. */
  metrics: PeakMetric[];
  /** The two periods as the legend names them: «1–21 ديسمبر». */
  currentLabel: string;
  previousLabel: string;
  height?: number;
  /** Every metric with its figure over the chart, instead of a menu that hides them: for the page's opening card, four at most. */
  tabs?: boolean;
  className?: string;
}

function Figure({ metric }: { metric: PeakMetric }) {
  const shown = useCountUp(metric.value);
  return (
    <p className="mt-1 text-[2rem] leading-10 font-semibold tracking-tight [overflow-wrap:anywhere] text-ink sm:text-4xl sm:leading-11">
      {/* The figure itself is read out, not the digits it runs through. */}
      <span className="sr-only">{metric.format(metric.value)}</span>
      <bdi aria-hidden>{metric.format(shown === metric.value ? shown : Math.round(shown))}</bdi>
    </p>
  );
}

/**
 * The board's lead card: a number in large type over its line, and a title
 * that is the menu of what the chart shows. It is read first for its size,
 * on the same white as the cards around it.
 */
export function PeakCard({ metrics, currentLabel, previousLabel, height = 260, tabs, className }: PeakCardProps) {
  const t = useT(STRINGS);
  const id = useId();
  const [key, setKey] = useState(metrics[0]?.key);
  const metric = metrics.find((m) => m.key === key) ?? metrics[0];
  if (!metric) return null;
  const compared = metric.points.some((p) => p.previous !== null);

  const report = metric.to && (
    <ViewLink
      to={metric.to}
      className="shrink-0 rounded text-[13px] font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:py-3"
    >
      {t.report}
    </ViewLink>
  );
  const plot = (
    <LinePlot
      points={metric.points}
      format={metric.format}
      formatAxis={metric.formatAxis}
      summary={metric.label}
      currentLabel={currentLabel}
      previousLabel={previousLabel}
      height={height}
    />
  );
  const legend = <PlotLegend currentLabel={currentLabel} previousLabel={compared ? previousLabel : null} />;

  if (tabs) {
    return (
      <Card data-slot="peak-card" className={cn("board-card @container h-full min-w-0 gap-0 overflow-hidden p-0", className)}>
        <h3 id={id} className="sr-only">
          {metric.label}
        </h3>
        {/* Hairlines between the tabs: each cell draws the one after it and under it, and the outer ones fall outside the card.
            Sized by the card, not the screen: beside the side menu the card is much narrower, and an amount must stay on one line. */}
        <div role="group" aria-label={t.metric} className="-me-px grid grid-cols-2 @2xl:grid-cols-4">
          {metrics.map(({ key: name, label, icon: Glyph, tone, value, change, inverted, format }) => {
            const on = name === metric.key;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                onClick={() => setKey(name)}
                className={cn(
                  "relative flex min-w-0 cursor-pointer flex-col items-start gap-1 border-e border-b border-line px-3.5 py-3.5 text-start @3xl:px-4 transition-colors hover:bg-paper-sunken focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none",
                  on && "bg-primary-soft/40 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                )}
              >
                <span className={cn("flex w-full items-start justify-between gap-1.5 text-[13px] leading-5 font-medium", on ? "text-ink" : "text-ink-soft")}>
                  {label}
                  {Glyph && (
                    <IconTile tone={tone} className="-mb-3 size-8 [&>svg]:size-[18px]">
                      <Glyph strokeWidth={1.75} />
                    </IconTile>
                  )}
                </span>
                <bdi className="max-w-full text-xl leading-8 font-semibold tracking-tight [overflow-wrap:anywhere] text-ink tabular-nums @2xl:text-lg @2xl:leading-8 @3xl:text-xl @3xl:leading-8 @5xl:text-2xl">{format(value)}</bdi>
                {change !== undefined && <Change pill percent={change} inverted={inverted} />}
              </button>
            );
          })}
        </div>
        <div className="mt-auto p-4 pt-5 sm:p-5">
          {plot}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            {legend}
            {report}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card
      role="region"
      aria-labelledby={id}
      data-slot="peak-card"
      className={cn("board-card h-full min-w-0 gap-0 overflow-hidden p-4 sm:p-5", className)}
    >
      <div className="flex min-h-9 min-w-0 items-center justify-between gap-2">
        {metrics.length > 1 ? (
          <TitleMenu id={id} label={t.metric} value={metric.key} options={metrics.map((m) => ({ value: m.key, label: m.label }))} onChange={setKey} />
        ) : (
          <h3 id={id} className="min-w-0 truncate text-[15px] leading-6 font-bold text-ink">
            {metric.label}
          </h3>
        )}
        {report}
      </div>

      {/* A figure of its own per metric: it counts between periods, never from pounds to orders. */}
      <Figure key={metric.key} metric={metric} />
      {metric.change !== undefined && (
        <p className="mt-1.5">
          <Change percent={metric.change} inverted={metric.inverted} />
        </p>
      )}

      <div className="mt-auto pt-4">
        {plot}
        {legend}
      </div>
    </Card>
  );
}
