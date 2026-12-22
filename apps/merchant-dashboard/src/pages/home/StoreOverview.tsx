import { useId, useState } from "react";
import { cn } from "@store-builder/ui";
import {
  funnelsList,
  insightsGetOverview,
  type InsightsDay,
  type InsightsMetricKey,
  type InsightsOverview,
  type OrderPipeline,
  type OrderSearchParams,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { formatMinorMoney, formatPercentValue } from "@/lib/format";
import { formatAxisDate, formatCount, formatWindow, percentToRatio, rangeWindows, type AnalyticsRange } from "@/lib/analytics";
import { formatCompactMoney } from "@/lib/reportRange";
import { BoardCard, PeakCard, RankBars, StatCard, StepsChart, type PeakMetric } from "@/components/board";
import { IconCaretDown } from "@/components/icons";
import { DataState } from "@/components/DataState";
import { RangeSwitch } from "@/components/RangeSwitch";
import { Section } from "@/components/Section";
import { Select } from "@/components/Select";
import { HBarList } from "@/components/charts";
import { ViewLink } from "@/components/ViewLink";
import { OpenNow, OutOfHundred, OutcomeTiles } from "@/pages/home/OrderOutcomes";
import { SiteAnalytics } from "@/pages/home/SiteAnalytics";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { useRowName } from "@/pages/analytics/board/boardWords";
import { useMediumName } from "@/pages/analytics/mediumName";
import { TABLE_HEAD } from "@/components/tableHead";

const STRINGS = {
  en: {
    allStore: "Whole store",
    funnelFilter: "Store or funnel",
    currencyFilter: "Currency",
    allReports: "All reports",
    moreNumbers: "More numbers",
    delivered: "Delivered orders",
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
    funnelTitle: "Conversion funnel",
    stepVisits: "Visits",
    stepCart: "Added to cart",
    stepCheckout: "Started checkout",
    stepPurchase: "Purchased",
    noVisits: "No store visits in this period yet.",
    offersTitle: "Upsells and offers",
    offersDesc: "What your offers added to orders.",
    offerType: "Offer",
    offerOrders: "Orders",
    offerQuantity: "Units",
    offerTotal: "Total",
    bundle: "Bundles and offers",
    bump: "Order bumps",
    upsell: "Upsells",
    sourcesTitle: "Top traffic sources",
    governoratesTitle: "Top governorates",
    devicesTitle: "Devices",
    productsTitle: "Top products",
    funnelsTitle: "Top funnels",
    nothing: "Nothing in this period yet.",
    ordersCaption: "{orders} orders · {sales}",
    unitsCaption: "{n} sold",
    direct: "Direct",
    mobile: "Mobile",
    desktop: "Desktop",
    tablet: "Tablet",
    unknown: "Unknown",
  },
  ar: {
    allStore: "المتجر كله",
    funnelFilter: "المتجر أو مسار البيع",
    currencyFilter: "العملة",
    allReports: "كل التقارير",
    moreNumbers: "أرقام أكثر",
    delivered: "طلبات مسلَّمة",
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
    funnelTitle: "قمع التحويل",
    stepVisits: "الزيارات",
    stepCart: "أضاف للسلة",
    stepCheckout: "بدأ إتمام الطلب",
    stepPurchase: "اشترى",
    noVisits: "لا توجد زيارات للمتجر في هذه الفترة بعد.",
    offersTitle: "العروض والبيع الإضافي",
    offersDesc: "ما أضافته عروضك إلى الطلبات.",
    offerType: "العرض",
    offerOrders: "الطلبات",
    offerQuantity: "القطع",
    offerTotal: "الإجمالي",
    bundle: "الباقات والعروض",
    bump: "إضافات الطلب",
    upsell: "عروض ما بعد الشراء",
    sourcesTitle: "أهم مصادر الزيارات",
    governoratesTitle: "أكثر المحافظات شراءً",
    devicesTitle: "الأجهزة",
    productsTitle: "المنتجات الأكثر مبيعًا",
    funnelsTitle: "أفضل مسارات البيع",
    nothing: "لا يوجد شيء في هذه الفترة بعد.",
    ordersCaption: "{orders} طلب · {sales}",
    unitsCaption: "بيع منه {n}",
    direct: "مباشر",
    mobile: "موبايل",
    desktop: "كمبيوتر",
    tablet: "تابلت",
    unknown: "غير معروف",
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

/**
 * What says how the store is doing whatever it sells, beside the chart. The
 * sales are not among them: the chart opens on them, and the same figure twice
 * side by side reads as a mistake. What makes the sales comes first.
 */
const KEY_TILES: Tile[] = [
  { key: "orders", kind: "count", spark: "orders", to: "/orders" },
  { key: "averageOrderValue", kind: "money" },
  { key: "visits", kind: "count", spark: "visits", to: "/analytics/web" },
  { key: "conversionRate", kind: "rate", to: "/analytics/web" },
  { key: "confirmationRate", kind: "rate", to: "/confirmation-queue" },
  { key: "deliveryRate", kind: "rate" },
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

/** The metrics the large card can draw: the ones with a value for every day. */
const PEAKS: { key: Exclude<keyof InsightsDay, "date">; kind: Kind; metric?: InsightsMetricKey; to?: string; inverse?: boolean }[] = [
  { key: "sales", kind: "money", metric: "sales", to: "/analytics" },
  { key: "orders", kind: "count", metric: "orders", to: "/orders" },
  { key: "delivered", kind: "count" },
  { key: "visits", kind: "count", metric: "visits", to: "/analytics/web" },
  { key: "lost", kind: "count", metric: "lostOrders", to: "/abandoned-carts", inverse: true },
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
 * the chart the page opens with (StoreChart) and the detail at its foot
 * (StoreDetails): one read for both. Nothing is asked until `enabled`.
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
  // How the orders of the period ended, and what is open whatever its day. A role without the orders has neither.
  const stages = (window: OrderSearchParams) => {
    if (!enabled) return Promise.resolve(null);
    const search = { ...window, funnelId: funnelId || undefined };
    return apiClient.getOrderPipeline(workspaceId, search).catch(() => null);
  };
  const ended = useAsync(() => stages(rangeWindows(range).current), [workspaceId, range, funnelId, enabled]);
  const open = useAsync(() => stages({}), [workspaceId, funnelId, enabled]);
  const { from, to } = rangeWindows(range).current;
  const days = { from: localDay(Date.parse(from)), to: localDay(Date.parse(to)), funnelId };
  return { range, setRange, funnelId, setFunnelId, funnels: funnels.data ?? [], overview, before: before.loading ? null : before.data, ended: ended.data, open: open.data, days };
}

export type StorePeriod = ReturnType<typeof useStorePeriod>;

/** What the page opens with: the period's chart, and the numbers that matter most against the period before. */
export function StoreChart({ period }: { period: StorePeriod }) {
  const t = useT(STRINGS);
  const { range, setRange, funnelId, setFunnelId, funnels, overview, before } = period;
  const data = overview.data;

  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <RangeSwitch value={range} onChange={setRange} />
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
          className="ms-auto rounded text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:py-3"
        >
          {t.allReports}
        </ViewLink>
      </div>

      <DataState loading={!data && !overview.error} error={overview.error} onRetry={() => void overview.refresh()}>
        {data && <ChartBody data={data} before={before} busy={overview.loading} />}
      </DataState>
    </div>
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
  const peaks: PeakMetric[] = PEAKS.map(({ key, kind, metric, to, inverse }) => {
    const known = metric && data.metrics[metric];
    const total = (rows: InsightsDay[]) => rows.reduce((sum, day) => sum + day[key], 0);
    return {
      key,
      label: key === "lost" ? t.lostOrders : t[key as "sales" | "orders" | "delivered" | "visits"],
      value: known ? (known.value ?? 0) : total(data.series),
      change: known ? changeOf(known.value, known.previous) : before ? changeOf(total(data.series), total(before)) : null,
      inverted: inverse,
      format: (value) => show(data, kind, value),
      formatAxis: kind === "money" ? formatCompactMoney : undefined,
      to,
      points: data.series.map((day, index) => ({
        label: formatAxisDate(day.date),
        value: day[key],
        previous: before?.[index]?.[key] ?? null,
        previousLabel: before?.[index] ? formatAxisDate(before[index].date) : undefined,
      })),
    };
  });

  return (
    <div className={cn("grid grid-cols-1 gap-4 transition-opacity xl:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]", busy && "opacity-60")}>
      <PeakCard
        metrics={peaks}
        currentLabel={formatWindow(data.range.from, data.range.to)}
        previousLabel={data.previousRange ? formatWindow(data.previousRange.from, data.previousRange.to) : ""}
        height={230}
      />
      <div className="grid grid-cols-2 content-start gap-3">
        <Tiles list={KEY_TILES} data={data} before={before} />
      </div>
    </div>
  );
}

/**
 * The rest of the period, for whoever reads on: how its orders ended, what
 * sells and where buyers come from. The other numbers of the same answer, and
 * the visits' own report, are behind "More numbers": the visits are read from
 * the server only once it is opened.
 */
export function StoreDetails({ period }: { period: StorePeriod }) {
  const { data, loading } = period.overview;
  if (!data) return null;
  return <DetailsBody data={data} before={period.before} ended={period.ended} open={period.open} days={period.days} busy={loading} />;
}

function DetailsBody({
  data,
  before,
  ended,
  open,
  days,
  busy,
}: {
  data: InsightsOverview;
  before: InsightsDay[] | null;
  ended: OrderPipeline | null;
  open: OrderPipeline | null;
  days: { from: string; to: string; funnelId: string };
  busy: boolean;
}) {
  const t = useT(STRINGS);
  const [more, setMore] = useState(false);
  const moreId = useId();
  const rowName = useRowName();
  const mediumName = useMediumName();
  const money = (v: number | null) => (v === null ? "—" : formatMinorMoney(v, data.currency));
  const currentLabel = formatWindow(data.range.from, data.range.to);
  const previousLabel = data.previousRange ? formatWindow(data.previousRange.from, data.previousRange.to) : "";
  const visits = data.metrics.visits.value ?? 0;
  const stepLabel = { visits: t.stepVisits, cart: t.stepCart, checkout: t.stepCheckout, purchase: t.stepPurchase };
  const deviceLabel: Record<string, string> = { mobile: t.mobile, desktop: t.desktop, tablet: t.tablet, unknown: t.unknown };
  const empty = <p className="text-sm text-ink-soft">{t.nothing}</p>;

  const rank = (rows: { key: string; label: string; value: number; display: string; note?: string }[]) => (
    <RankBars rows={rows} empty={t.nothing} currentLabel={currentLabel} previousLabel={previousLabel} />
  );

  return (
    <div className={cn("space-y-5 transition-opacity", busy && "opacity-60")}>
      {ended && <OutcomeTiles pipeline={ended} days={days} />}
      {open && <OpenNow pipeline={open} funnelId={days.funnelId} />}

      {/* What sells and where buyers come from: the two to do more of. */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <BoardCard title={t.productsTitle} to="/catalog">
          {rank(
            data.topProducts.map((p, i) => ({
              key: p.productId ?? `${i}`,
              label: p.name ?? `#${i + 1}`,
              // Ranked by pieces, as the answer is: a dear product with fewer sold must not look out of order.
              value: p.quantity,
              display: fmt(t.unitsCaption, { n: formatCount(p.quantity) }),
              note: money(p.sales),
            }))
          )}
        </BoardCard>
        <BoardCard title={t.sourcesTitle} to="/analytics/attribution">
          {rank(
            data.topSources.map((s) => ({
              key: `${s.source}/${s.medium ?? ""}`,
              label: (s.source === "direct" ? t.direct : rowName("source", { key: s.source })) + (s.medium ? ` / ${mediumName(s.medium)}` : ""),
              value: s.visits,
              display: formatCount(s.visits),
              note: fmt(t.ordersCaption, { orders: formatCount(s.orders), sales: money(s.sales) }),
            }))
          )}
        </BoardCard>
        <BoardCard title={t.funnelTitle} to="/analytics/web">
          {visits === 0 ? (
            <p className="text-sm text-ink-soft">{t.noVisits}</p>
          ) : (
            <StepsChart
              steps={data.funnel.map((step) => ({ key: step.step, label: stepLabel[step.step], sessions: step.sessions, rate: step.rateOfVisits }))}
              formatCount={formatCount}
              formatRate={(value) => formatPercentValue(percentToRatio(value))}
            />
          )}
        </BoardCard>
        <BoardCard title={t.governoratesTitle}>
          {rank(data.topGovernorates.map((g) => ({ key: g.name, label: g.name, value: g.orders, display: formatCount(g.orders), note: money(g.sales) })))}
        </BoardCard>
      </div>

      <div>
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
              {/* The outcome tiles above say the same in counts: the bar waits here for whoever wants it as shares. */}
              {ended && <OutOfHundred pipeline={ended} />}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4"><Tiles list={MORE_TILES} data={data} before={before} /></div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Section title={t.offersTitle} description={t.offersDesc} flush>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className={TABLE_HEAD}>
                        <th className="px-4 py-2 text-start font-medium">{t.offerType}</th>
                        <th className="px-4 py-2 text-end font-medium">{t.offerOrders}</th>
                        <th className="px-4 py-2 text-end font-medium">{t.offerQuantity}</th>
                        <th className="px-4 py-2 text-end font-medium">{t.offerTotal}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.offers.map((row) => (
                        <tr key={row.type} className="border-b border-line last:border-b-0">
                          <td className="px-4 py-2.5 text-ink">{t[row.type]}</td>
                          <td className="tabular-nums px-4 py-2.5 text-end text-ink">{formatCount(row.orders)}</td>
                          <td className="tabular-nums px-4 py-2.5 text-end text-ink">{formatCount(row.quantity)}</td>
                          <td className="tabular-nums px-4 py-2.5 text-end font-medium text-ink">
                            <bdi dir="ltr">{money(row.total)}</bdi>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Section>
                <Section title={t.funnelsTitle}>
                  <HBarList
                    rows={data.topFunnels.map((f) => ({
                      label: f.name,
                      value: f.sales,
                      caption: fmt(t.ordersCaption, { orders: formatCount(f.orders), sales: money(f.sales) }),
                    }))}
                    format={(v) => money(v)}
                    emptyLabel={empty}
                  />
                </Section>
                <Section title={t.devicesTitle}>
                  <HBarList
                    rows={data.devices.map((d) => ({ label: deviceLabel[d.device] ?? rowName("device", { key: d.device }), value: d.visits }))}
                    format={formatCount}
                    emptyLabel={empty}
                  />
                </Section>
              </div>
              <SiteAnalytics />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
