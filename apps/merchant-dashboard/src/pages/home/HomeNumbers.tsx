import { useRef, useState, type ReactNode } from "react";
import { Card, cn } from "@store-builder/ui";
import type { InsightsDay, InsightsMetricKey, InsightsOverview } from "@store-builder/api-client";
import { Change, TrendChart } from "@/components/board";
import type { PlotPoint } from "@/components/board/LinePlot";
import { smoothPath } from "@/components/board/plot";
import { useCountUp } from "@/components/board/useCountUp";
import { DataState } from "@/components/DataState";
import { IconArrowOut, IconCaretDown } from "@/components/icons";
import { ViewLink } from "@/components/ViewLink";
import { useAuth } from "@/context/AuthContext";
import { fmt, useLocale, useT, textIn, type Messages } from "@/i18n/LocaleContext";
import { formatAxisDate, formatCount, formatWindow, percentToRatio } from "@/lib/analytics";
import { daysUntil } from "@/lib/dates";
import { formatMoney, formatPercentValue } from "@/lib/format";
import { formatCompactMoney } from "@/lib/reportRange";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { metricOf, parseNumbers, useDeviceChoice, withNumber, type HomeMetric } from "./homeMetrics";
import "./homeNumbers.css";
import { MetricPicker } from "./MetricPicker";
import type { StorePeriod } from "./StoreOverview";

const STRINGS = {
  en: { title: "Your store's numbers", change: "change this number", report: "Open report", now: "This period", past: "The period before", cancelledSales: "Cancelled orders", returnedSales: "Returned orders", refunds: "Refunds", ofWhichCancelled: "{amount} of it cancelled" },
  ar: { title: "أرقام متجرك", change: "تغيير هذا الرقم", report: "افتح التقرير", now: "هذه الفترة", past: "الفترة السابقة", cancelledSales: "الطلبات الملغية", returnedSales: "الطلبات المرتجعة", refunds: "المبالغ المستردة", ofWhichCancelled: "منها {amount} ملغاة" },
} satisfies Messages;

const changeOf = (value: number | null, previous: number | null) =>
  value === null || previous === null || previous === 0 ? null : ((value - previous) / Math.abs(previous)) * 100;

const formatOf =
  (kind: HomeMetric["kind"], currency: string) =>
  (value: number | null): string =>
    kind === "money" ? (value === null ? "—" : formatMoney(value, currency)) : kind === "rate" ? formatPercentValue(percentToRatio(value)) : formatCount(value);

/**
 * What Home is read for: four numbers of the member's own choosing, and under
 * them the days of the one that is pressed. A number is changed from its own
 * card, by its name. All of it is drawn from the period's one answer, so
 * changing a number asks the server for nothing. `aside` lies beside the days
 * where there is room for both, and under them where there is not.
 */
export function HomeNumbers({ period, aside }: { period: StorePeriod; aside?: ReactNode }) {
  const { overview } = period;
  const data = overview.data;
  return (
    <DataState loading={!data && !overview.error} error={overview.error} onRetry={() => void overview.refresh()}>
      {data && <Numbers data={data} busy={overview.loading} aside={aside} />}
    </DataState>
  );
}

function Numbers({ data, busy, aside }: { data: InsightsOverview; busy: boolean; aside?: ReactNode }) {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const { user } = useAuth();
  const [stored, save] = useDeviceChoice("homeNumbers", user?.id, useWorkspaceId());
  const numbers = parseNumbers(stored);
  const [place, setPlace] = useState(0);
  const metric = metricOf(numbers[place]);
  const format = formatOf(metric.kind, data.currency);

  return (
    <section aria-label={t.title} data-slot="home-numbers" className={cn("home-numbers min-w-0 space-y-3 transition-opacity", busy && "opacity-75")}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 max-sm:gap-2">
        {numbers.map((id, index) => (
          <NumberCard
            key={index}
            metric={metricOf(id)}
            data={data}
            on={index === place}
            onSelect={() => setPlace(index)}
            numbers={numbers}
            index={index}
            onPick={(next) => {
              save(JSON.stringify(withNumber(numbers, index, next)));
              setPlace(index);
            }}
          />
        ))}
      </div>

      <div className={cn("grid gap-3", Boolean(aside) && "xl:grid-cols-[minmax(0,1fr)_20rem]")}>
        <Card className="home-card min-w-0 gap-0 p-5 max-sm:p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <h2 className="text-base font-semibold text-ink">
              {textIn(metric.title, locale)} <bdi className="ms-1 text-sm font-normal text-ink-soft">{formatWindow(data.range.from, data.range.to)}</bdi>
            </h2>
            <ViewLink to={metric.to} className="inline-flex items-center gap-1 rounded text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:py-2.5">
              {t.report}
              <IconArrowOut aria-hidden className="size-4 rtl:-scale-x-100" />
            </ViewLink>
          </div>
          <TrendChart
            points={pointsOf(data.series, data.previousSeries, metric.day)}
            format={format}
            formatAxis={metric.kind === "money" ? formatCompactMoney : format}
            summary={textIn(metric.title, locale)}
            currentLabel={t.now}
            previousLabel={t.past}
            height={260}
          />
          {(metric.id === "sales" || metric.id === "netSales") && data.metrics.netSales && <DownToNet data={data} />}
        </Card>
        {aside}
      </div>
    </section>
  );
}

/** Why total sales and net sales are two figures: what lies between them, taken off one at a time. */
function DownToNet({ data }: { data: InsightsOverview }) {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const amount = (id: InsightsMetricKey) => data.metrics[id].value ?? 0;
  const lines = [
    { id: "sales", name: textIn(metricOf("sales").title, locale), strong: true },
    ...(["cancelledSales", "returnedSales", "refunds"] as const).map((id) => ({ id, name: t[id], strong: false })),
    { id: "netSales", name: textIn(metricOf("netSales").title, locale), strong: true },
  ] as const;
  return (
    <dl data-slot="down-to-net" className="mt-4 flex justify-between gap-x-6 gap-y-2 border-t border-line pt-4 text-sm max-md:flex-col">
      {lines.map(({ id, name, strong }) => (
        <div key={id} className="flex min-w-0 justify-between gap-3 md:flex-col md:gap-0.5">
          <dt className="min-w-0 text-ink-soft">{name}</dt>
          <dd className={cn("text-ink tabular-nums", strong && "font-semibold")}>
            <bdi>
              {!strong && amount(id) > 0 ? "−" : ""}
              {formatMoney(amount(id), data.currency)}
            </bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

const pointsOf = (series: InsightsDay[], before: InsightsDay[] | null | undefined, day: HomeMetric["day"]): PlotPoint[] =>
  series.map((row, index) => ({
    label: formatAxisDate(row.date),
    value: day(row),
    previous: before?.[index] ? day(before[index]) : null,
    previousLabel: before?.[index] ? formatAxisDate(before[index].date) : undefined,
    // Today is still being counted: its line is dotted, so a morning is not read as a fall.
    partial: index === series.length - 1 && daysUntil(row.date) === 0,
  }));

/** One number. Its name opens the list it is chosen from; anywhere else on the card draws its days. */
function NumberCard({
  metric,
  data,
  on,
  onSelect,
  ...picker
}: {
  metric: HomeMetric;
  data: InsightsOverview;
  on: boolean;
  onSelect: () => void;
  numbers: ReturnType<typeof parseNumbers>;
  index: number;
  onPick: (id: InsightsMetricKey) => void;
}) {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const [picking, setPicking] = useState(false);
  const name = useRef<HTMLButtonElement>(null);
  // An API older than this figure does not send it.
  const { value, previous } = data.metrics[metric.id] ?? { value: null, previous: null };
  // Total sales counts the cancelled orders too: said with the figure, so it is not read as money made.
  const cancelled = metric.id === "sales" ? (data.metrics.cancelledSales?.value ?? 0) : 0;
  const Glyph = metric.icon;
  const title = textIn(metric.title, locale);
  const close = () => {
    setPicking(false);
    name.current?.focus({ preventScroll: true });
  };
  return (
    <Card data-on={on ? "" : undefined} className="home-card number-card relative min-w-0 items-start gap-0 p-4 max-sm:p-3">
      <button
        ref={name}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={picking}
        aria-label={`${title}: ${t.change}`}
        onClick={() => setPicking(true)}
        className="number-name relative z-10 -ms-1.5 -mt-1.5 flex max-w-[calc(100%+0.75rem)] cursor-pointer items-center gap-2.5 rounded-xl p-1.5 text-start text-[13px] leading-4.5 font-medium focus-visible:outline-2 focus-visible:outline-current max-sm:gap-2"
      >
        <span aria-hidden className="number-icon grid size-8.5 shrink-0 place-items-center rounded-full max-sm:size-7">
          <Glyph className="size-4.5 max-sm:size-4" strokeWidth={1.75} />
        </span>
        <span className="min-w-0">{title}</span>
        <IconCaretDown aria-hidden className="size-4 shrink-0 opacity-70" />
      </button>
      <button type="button" aria-pressed={on} onClick={onSelect} className="number-value mt-auto cursor-pointer pt-3 text-start">
        <span className="sr-only">{title}</span>
        {/* A figure of its own per metric: it counts between periods, never from pounds to orders. */}
        <Figure key={metric.id} value={value} format={formatOf(metric.kind, data.currency)} />
        {cancelled > 0 && (
          <span data-slot="sales-cancelled" className="mb-1.5 block text-xs leading-4 font-medium opacity-80">
            {fmt(t.ofWhichCancelled, { amount: formatMoney(cancelled, data.currency) })}
          </span>
        )}
        <Change pill percent={changeOf(value, previous)} inverted={metric.inverted} />
      </button>
      <Spark values={data.series.map(metric.day)} />
      <MetricPicker
        {...picker}
        open={picking}
        onClose={close}
        anchorRef={name}
        onPick={(id) => {
          picker.onPick(id);
          close();
        }}
      />
    </Card>
  );
}

function Figure({ value, format }: { value: number | null; format: (value: number | null) => string }) {
  const shown = useCountUp(value ?? 0);
  return (
    <span className="mb-1.5 block text-xl leading-7 font-semibold tracking-tight [overflow-wrap:anywhere] xl:text-[1.75rem] xl:leading-9 rtl:tracking-normal">
      {/* The figure itself is read out, not the digits it runs through. */}
      <span className="sr-only">{format(value)}</span>
      <bdi aria-hidden className="tabular-nums">
        {format(value === null || shown === value ? value : Math.round(shown))}
      </bdi>
    </span>
  );
}

const SPARK_W = 96;
const SPARK_H = 32;

/** The number's days in small, at the foot of its card. Decoration: the figure and its change say it in words. */
function Spark({ values }: { values: (number | null)[] }) {
  const known = values.flatMap((value, i) => (value === null ? [] : [{ i, value }]));
  const max = Math.max(0, ...known.map((p) => p.value));
  const min = Math.min(0, ...known.map((p) => p.value));
  if (known.length < 2 || max === min) return null;
  const line = smoothPath(known.map(({ i, value }) => [(i * SPARK_W) / (values.length - 1), SPARK_H - 2 - ((value - min) / (max - min)) * (SPARK_H - 4)] as const));
  return (
    <svg viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} preserveAspectRatio="none" aria-hidden data-slot="spark" className="number-spark pointer-events-none absolute end-4 bottom-4 h-8 w-20 max-xl:hidden">
      <path d={line} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
