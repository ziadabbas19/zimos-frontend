import { useState } from "react";
import { Card, cn } from "@store-builder/ui";
import {
  funnelsList,
  insightsGetOverview,
  type InsightsDay,
  type InsightsMetricKey,
  type InsightsOverview,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { formatMinorMoney, formatPercentValue } from "@/lib/format";
import { formatAxisDate, formatCount, formatWindow, percentToRatio, rangeWindows, type AnalyticsRange } from "@/lib/analytics";
import { formatCompactMoney } from "@/lib/reportRange";
import { Change, PeakCard, type PeakMetric } from "@/components/board";
import {
  IconCash,
  IconClick,
  IconConfirm,
  IconLostOrders,
  IconOrders,
  IconPacked,
  IconPeople,
  IconReceipt,
  IconReports,
  type IconComponent,
} from "@/components/icons";
import { DataState } from "@/components/DataState";
import { IconTile, type TileTone } from "@/components/IconTile";
import { RangeSwitch } from "@/components/RangeSwitch";
import { Select } from "@/components/Select";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    allStore: "Whole store",
    rates: "Store performance",
    funnelFilter: "Store or funnel",
    currencyFilter: "Currency",
    allReports: "All reports",
    visits: "Visits",
    orders: "Orders",
    sales: "Total sales",
    averageOrderValue: "Average order value",
    lostOrders: "Lost orders",
    conversionRate: "Conversion rate",
    confirmationRate: "Confirmation rate",
    deliveryRate: "Delivery rate",
  },
  ar: {
    allStore: "المتجر كله",
    rates: "أداء المتجر",
    funnelFilter: "المتجر أو مسار البيع",
    currencyFilter: "العملة",
    allReports: "كل التقارير",
    visits: "الزيارات",
    orders: "الطلبات",
    sales: "إجمالي المبيعات",
    averageOrderValue: "متوسط قيمة الطلب",
    lostOrders: "طلبات ضائعة",
    conversionRate: "معدل التحويل",
    confirmationRate: "نسبة التأكيد",
    deliveryRate: "نسبة التسليم",
  },
} satisfies Messages;

type Kind = "count" | "money" | "rate";

interface Tile {
  key: InsightsMetricKey;
  kind: Kind;
  to?: string;
}

/** How well the period's numbers were made, whatever the store sells: beside the chart, which has the numbers themselves. */
const RATES: (Tile & { icon: IconComponent; tone: TileTone })[] = [
  { key: "averageOrderValue", kind: "money", icon: IconReceipt, tone: "green" },
  { key: "conversionRate", kind: "rate", icon: IconClick, tone: "violet", to: "/analytics/web" },
  { key: "confirmationRate", kind: "rate", icon: IconConfirm, tone: "cyan", to: "/confirmation-queue" },
  { key: "deliveryRate", kind: "rate", icon: IconPacked, tone: "teal" },
];

/** The numbers over the chart: the ones with a value for every day, so each can be drawn. */
const PEAKS: { key: "sales" | "orders" | "visits" | "lost"; kind: Kind; metric: InsightsMetricKey; icon: IconComponent; tone: TileTone; to: string; inverse?: boolean }[] = [
  { key: "sales", kind: "money", metric: "sales", icon: IconCash, tone: "green", to: "/analytics" },
  { key: "orders", kind: "count", metric: "orders", icon: IconOrders, tone: "orange", to: "/orders" },
  { key: "visits", kind: "count", metric: "visits", icon: IconPeople, tone: "cyan", to: "/analytics/web" },
  { key: "lost", kind: "count", metric: "lostOrders", icon: IconLostOrders, tone: "red", to: "/abandoned-carts", inverse: true },
];

const changeOf = (value: number | null, previous: number | null) =>
  value === null || previous === null || previous === 0 ? null : ((value - previous) / Math.abs(previous)) * 100;

/** "2026-12-21" where the merchant is: the orders list and its counts take whole days. */
const localDay = (at: number) => {
  const d = new Date(at);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
};

/** The range the page opens with: delivery takes days, so a week of orders has hardly ended yet. */
export const HOME_RANGE: AnalyticsRange = "30d";

/**
 * The period the page is read over (SPEC §15.1) and what it answered, shared by
 * the chart the page opens with (StoreChart), its tables (HomePanels) and the
 * detail at its foot (StoreDetails): one read for all. Nothing is asked until `enabled`.
 */
export function useStorePeriod(enabled: boolean) {
  const workspaceId = useWorkspaceId();
  const [range, setRange] = useState<AnalyticsRange>(HOME_RANGE);
  const [funnelId, setFunnelId] = useState("");

  const funnels = useAsync(() => (enabled ? funnelsList(apiClient, workspaceId).catch(() => []) : Promise.resolve([])), [workspaceId, enabled]);
  const overview = useAsync<InsightsOverview | null>(
    () =>
      enabled
        ? insightsGetOverview(apiClient, workspaceId, {
            ...rangeWindows(range).current,
            compare: "previous",
            funnelId: funnelId || undefined,
          })
        : Promise.resolve(null),
    [workspaceId, range, funnelId, enabled]
  );
  // The days before, for the chart's second line. The numbers do not wait for it, and stand without it.
  const before = useAsync<InsightsDay[] | null>(
    () =>
      enabled
        ? insightsGetOverview(apiClient, workspaceId, { ...rangeWindows(range).previous, compare: "none", funnelId: funnelId || undefined })
            .then((answer) => answer.series)
            .catch(() => null)
        : Promise.resolve(null),
    [workspaceId, range, funnelId, enabled]
  );
  const { from, to } = rangeWindows(range).current;
  const days = { from: localDay(Date.parse(from)), to: localDay(Date.parse(to)), funnelId };
  return { range, setRange, funnelId, setFunnelId, funnels: funnels.data ?? [], overview, before: before.loading ? null : before.data, days };
}

export type StorePeriod = ReturnType<typeof useStorePeriod>;

/** The days the page speaks of. */
export function windowOf({ overview: { data } }: StorePeriod): string | null {
  return data && formatWindow(data.range.from, data.range.to);
}

/** The period and the store or funnel it is read for, beside the page's title. */
export function PeriodControls({ period }: { period: StorePeriod }) {
  const t = useT(STRINGS);
  const { range, setRange, funnelId, setFunnelId, funnels } = period;
  return (
    <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:flex-nowrap">
      <RangeSwitch value={range} onChange={setRange} compare={false} />
      {funnels.length > 0 && (
        <Select
          aria-label={t.funnelFilter}
          value={funnelId}
          onChange={(e) => setFunnelId(e.target.value)}
          className="h-9 w-auto max-w-[14rem] font-medium max-sm:min-w-0 max-sm:flex-1"
        >
          <option value="">{t.allStore}</option>
          {funnels.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>
      )}
      <ViewLink
        to="/analytics"
        title={t.allReports}
        className="inline-flex h-9 items-center gap-1.5 rounded-[0.5rem] border border-line bg-paper-raised px-3 text-sm font-medium text-ink hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:h-11"
      >
        <IconReports aria-hidden strokeWidth={1.75} className="size-4 text-ink-soft" />
        {/* On a phone the icon alone, so the period and the funnel keep one line. */}
        <span className="max-sm:sr-only">{t.allReports}</span>
      </ViewLink>
    </div>
  );
}

/** What the page opens with: the period's chart under its four numbers, and the rates that say how well they were made. */
export function StoreChart({ period }: { period: StorePeriod }) {
  const { overview, before } = period;
  const data = overview.data;
  return (
    <DataState loading={!data && !overview.error} error={overview.error} onRetry={() => void overview.refresh()}>
      {data && <ChartBody data={data} before={before} busy={overview.loading} />}
    </DataState>
  );
}

const show = (data: InsightsOverview, kind: Kind, v: number | null) =>
  kind === "money" ? (v === null ? "—" : formatMinorMoney(v, data.currency)) : kind === "rate" ? formatPercentValue(percentToRatio(v)) : formatCount(v);

function ChartBody({ data, before, busy }: { data: InsightsOverview; before: InsightsDay[] | null; busy: boolean }) {
  const t = useT(STRINGS);
  const today = localDay(Date.now());
  const peaks: PeakMetric[] = PEAKS.map(({ key, kind, metric, icon, tone, to, inverse }) => ({
    key,
    label: t[metric as "sales" | "orders" | "visits" | "lostOrders"],
    icon,
    tone,
    value: data.metrics[metric].value ?? 0,
    change: changeOf(data.metrics[metric].value, data.metrics[metric].previous),
    inverted: inverse,
    format: (value) => show(data, kind, value),
    formatAxis: kind === "money" ? formatCompactMoney : undefined,
    to,
    points: data.series.map((day, index) => ({
      label: formatAxisDate(day.date),
      value: day[key],
      previous: before?.[index]?.[key] ?? null,
      previousLabel: before?.[index] ? formatAxisDate(before[index].date) : undefined,
      partial: day.date === today,
    })),
  }));

  // A period without a sale or an order: a flat line needs no 300px, and the
  // rates beside it would be dashes. The four numbers still say so.
  const quiet = !data.metrics.sales.value && !data.metrics.orders.value && !data.metrics.sales.previous && !data.metrics.orders.previous;

  return (
    <div className={cn("grid grid-cols-1 gap-4 transition-opacity", !quiet && "xl:grid-cols-[minmax(0,1fr)_19rem]", busy && "opacity-60")}>
      <PeakCard
        tabs
        metrics={peaks}
        currentLabel={formatWindow(data.range.from, data.range.to)}
        previousLabel={data.previousRange ? formatWindow(data.previousRange.from, data.previousRange.to) : ""}
        height={quiet ? 120 : 300}
      />
      {!quiet && <Rates data={data} />}
    </div>
  );
}

function Rates({ data }: { data: InsightsOverview }) {
  const t = useT(STRINGS);
  return (
    <Card data-slot="rates" className="board-card h-full min-w-0 gap-0 p-0">
      <h2 className="border-b border-line px-5 py-4 text-base font-semibold text-ink">{t.rates}</h2>
      <ul className="grid flex-1 grid-cols-1 divide-y divide-line sm:max-xl:grid-cols-2 sm:max-xl:divide-y-0">
        {RATES.map(({ key, kind, icon: Glyph, tone, to }) => {
          const { value, previous } = data.metrics[key];
          const row = (
            <>
              <IconTile tone={tone}>
                <Glyph strokeWidth={1.75} />
              </IconTile>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] leading-5 text-ink-soft">{t[key as "averageOrderValue"]}</span>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <bdi className="text-xl leading-7 font-semibold tracking-tight rtl:tracking-normal text-ink tabular-nums">{show(data, kind, value)}</bdi>
                  <Change pill percent={changeOf(value, previous)} />
                </span>
                {kind === "rate" && (
                  <span aria-hidden className="mt-1.5 block h-1 rounded-full bg-primary/10">
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, value ?? 0))}%` }} />
                  </span>
                )}
              </span>
            </>
          );
          const shape = "flex h-full items-center gap-3.5 px-5 py-3";
          return (
            <li key={key}>
              {to ? (
                <ViewLink to={to} className={cn(shape, "transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none")}>
                  {row}
                </ViewLink>
              ) : (
                <div className={shape}>{row}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
