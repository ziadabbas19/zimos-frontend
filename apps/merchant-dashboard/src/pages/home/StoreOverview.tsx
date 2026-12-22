import { useId, useState } from "react";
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
import { Change, PeakCard, StatCard, type PeakMetric } from "@/components/board";
import {
  IconCaretDown,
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
import { SiteAnalytics } from "@/pages/home/SiteAnalytics";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    allStore: "Whole store",
    rates: "Store performance",
    funnelFilter: "Store or funnel",
    currencyFilter: "Currency",
    allReports: "All reports",
    moreNumbers: "More numbers",
    visits: "Visits",
    orders: "Orders",
    sales: "Total sales",
    averageOrderValue: "Average order value",
    addToCart: "Added to cart",
    checkouts: "Checkout starts",
    crossSellAdds: "Cross-sell additions",
    newOrders: "New orders",
    lostOrders: "Lost orders",
    conversionRate: "Conversion rate",
    lostRate: "Lost rate",
    netProfit: "Net profit",
    newCustomers: "New customers",
    returningCustomers: "Returning customers",
    leads: "Leads",
    confirmationRate: "Confirmation rate",
    deliveryRate: "Delivery rate",
  },
  ar: {
    allStore: "المتجر كله",
    rates: "أداء المتجر",
    funnelFilter: "المتجر أو مسار البيع",
    currencyFilter: "العملة",
    allReports: "كل التقارير",
    moreNumbers: "أرقام أكثر",
    visits: "الزيارات",
    orders: "الطلبات",
    sales: "إجمالي المبيعات",
    averageOrderValue: "متوسط قيمة الطلب",
    addToCart: "إضافات للسلة",
    checkouts: "بدء إتمام الطلب",
    crossSellAdds: "إضافات البيع المتقاطع",
    newOrders: "طلبات جديدة",
    lostOrders: "طلبات ضائعة",
    conversionRate: "معدل التحويل",
    lostRate: "نسبة الضياع",
    netProfit: "صافي الربح",
    newCustomers: "عملاء جدد",
    returningCustomers: "عملاء عائدون",
    leads: "عملاء محتملون",
    confirmationRate: "نسبة التأكيد",
    deliveryRate: "نسبة التسليم",
  },
} satisfies Messages;

type Kind = "count" | "money" | "rate";

interface Tile {
  key: InsightsMetricKey;
  kind: Kind;
  spark?: keyof Omit<InsightsDay, "date">;
  to?: string;
  /** Lower is better: a rise is shown in red. */
  inverse?: boolean;
}

/** How well the period's numbers were made, whatever the store sells: beside the chart, which has the numbers themselves. */
const RATES: (Tile & { icon: IconComponent; tone: TileTone })[] = [
  { key: "averageOrderValue", kind: "money", icon: IconReceipt, tone: "green" },
  { key: "conversionRate", kind: "rate", icon: IconClick, tone: "violet", to: "/analytics/web" },
  { key: "confirmationRate", kind: "rate", icon: IconConfirm, tone: "cyan", to: "/confirmation-queue" },
  { key: "deliveryRate", kind: "rate", icon: IconPacked, tone: "teal" },
];

/** The rest, one press away. */
const MORE_TILES: Tile[] = [
  { key: "netProfit", kind: "money", to: "/profit" },
  { key: "addToCart", kind: "count", spark: "addToCart" },
  { key: "checkouts", kind: "count", spark: "checkouts" },
  { key: "lostOrders", kind: "count", spark: "lost", to: "/abandoned-carts", inverse: true },
  { key: "lostRate", kind: "rate", inverse: true },
  { key: "newOrders", kind: "count", to: "/orders" },
  { key: "crossSellAdds", kind: "count", spark: "crossSell" },
  { key: "newCustomers", kind: "count", to: "/customers" },
  { key: "returningCustomers", kind: "count", to: "/customers" },
  { key: "leads", kind: "count", spark: "leads" },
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
    <div className="flex flex-wrap items-center gap-2">
      <RangeSwitch value={range} onChange={setRange} compare={false} />
      {funnels.length > 0 && (
        <Select
          aria-label={t.funnelFilter}
          value={funnelId}
          onChange={(e) => setFunnelId(e.target.value)}
          className="h-9 w-auto max-w-[14rem] font-medium"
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
        className="inline-flex h-9 items-center gap-1.5 rounded-[0.5rem] border border-line bg-paper-raised px-3 text-sm font-medium text-ink hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:h-11"
      >
        <IconReports aria-hidden strokeWidth={1.75} className="size-4 text-ink-soft" />
        {t.allReports}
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

function Tiles({ list, data, before }: { list: Tile[]; data: InsightsOverview; before: InsightsDay[] | null }) {
  const t = useT(STRINGS);
  return list.map((tile) => {
    const metric = data.metrics[tile.key];
    return (
      <StatCard
        key={tile.key}
        label={t[tile.key]}
        value={show(data, tile.kind, metric.value)}
        change={changeOf(metric.value, metric.previous)}
        inverted={tile.inverse}
        spark={tile.spark ? data.series.map((day) => day[tile.spark!]) : undefined}
        sparkPrevious={tile.spark && before ? before.map((day) => day[tile.spark!]) : null}
        to={tile.to}
      />
    );
  });
}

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

  return (
    <div className={cn("grid grid-cols-1 gap-4 transition-opacity xl:grid-cols-[minmax(0,1fr)_19rem]", busy && "opacity-60")}>
      <PeakCard
        tabs
        metrics={peaks}
        currentLabel={formatWindow(data.range.from, data.range.to)}
        previousLabel={data.previousRange ? formatWindow(data.previousRange.from, data.previousRange.to) : ""}
        height={300}
      />
      <Rates data={data} />
    </div>
  );
}

function Rates({ data }: { data: InsightsOverview }) {
  const t = useT(STRINGS);
  return (
    <Card data-slot="rates" className="board-card h-full min-w-0 gap-0 p-0">
      <h2 className="border-b border-line px-4 py-3 text-[15px] leading-6 font-bold text-ink">{t.rates}</h2>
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
                  <bdi className="text-lg leading-7 font-semibold tracking-tight text-ink tabular-nums">{show(data, kind, value)}</bdi>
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
          const shape = "flex h-full items-center gap-3 px-4 py-3";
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

/**
 * The other numbers of the same answer, and the visits' own report, one press
 * away: the visits are read from the server only once it is opened.
 */
export function StoreDetails({ period }: { period: StorePeriod }) {
  const t = useT(STRINGS);
  const [more, setMore] = useState(false);
  const moreId = useId();
  const { data, loading } = period.overview;
  if (!data) return null;
  return (
    <div className={cn("transition-opacity", loading && "opacity-60")}>
      <button
        type="button"
        aria-expanded={more}
        aria-controls={moreId}
        onClick={() => setMore((shown) => !shown)}
        className="flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg text-sm font-semibold text-ink hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11"
      >
        {t.moreNumbers}
        <IconCaretDown className={cn("size-4 transition-transform motion-reduce:transition-none", more && "rotate-180")} aria-hidden />
      </button>
      <div id={moreId} hidden={!more} className="mt-3 space-y-4">
        {more && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
              <Tiles list={MORE_TILES} data={data} before={period.before} />
            </div>
            <SiteAnalytics />
          </>
        )}
      </div>
    </div>
  );
}
