import type { ReactNode } from "react";
import type { ReportsBoard, ReportsBoardDimension, ReportsKpiKey, ReportsSales } from "@store-builder/api-client";
import { BoardCard, BoardEmpty, Change, CohortTable, PeakCard, RankBars, StatCard, StepsChart, TrendChart } from "@/components/board";
import { DataTable } from "@/components/DataTable";
import { ViewLink } from "@/components/ViewLink";
import { formatCount } from "@/lib/analytics";
import { formatMoney } from "@/lib/format";
import { fmt, useLocale, useT, textIn, type Messages } from "@/i18n/LocaleContext";
import { OrdersHeatmap, SplitBar, changePercent, formatRate } from "../reports/parts";
import { changeOf, exploreLink, formatMetric, formatMetricAxis, isInverted, numberOf, seriesPoints, type BoardMetric } from "./boardMetrics";
import { useMediumName } from "../mediumName";
import { BOARD_WORDS, useRowName } from "./boardWords";
import type { BoardCardDef } from "./cardCatalog";
import { withMarks, type TimelineEntry } from "./timeline";
import { dateFormat } from "@/lib/dates";

const STRINGS = {
  en: {
    empty: "No data for these dates.",
    noStock: "No product with counted stock sold in these dates.",
    left: "{n} left",
    step_sessions: "Sessions",
    step_product: "Viewed a product",
    step_cart: "Added to cart",
    step_checkout: "Reached checkout",
    step_purchase: "Ordered",
    cohort: "First order",
    customers: "Customers",
    month: "Month",
    all: "All",
    noCohorts: "Shown once customers have had a month to order again.",
    cell: "{rate} of the customers of {row} ordered again in month {n}",
    channel: "Channel",
    abandonedValue: "Value left behind",
    recovered: "Recovered",
    recoveryRate: "Recovery rate",
    openDisputes: "Open disputes",
    openDisputedAmount: "Still disputed",
    disputedAmount: "Disputed in these dates",
    disputeRate: "Dispute rate",
    posOrders: "Sales at the till",
    posUnits: "Pieces sold",
    posAverage: "Average sale",
    days: "Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday",
  },
  ar: {
    empty: "لا توجد بيانات في هذه الفترة.",
    noStock: "لم يُبع في هذه الفترة منتج له مخزون محسوب.",
    left: "متبقٍ {n}",
    step_sessions: "الزيارات",
    step_product: "شاهدوا منتجًا",
    step_cart: "أضافوا للسلة",
    step_checkout: "وصلوا لإتمام الطلب",
    step_purchase: "طلبوا",
    cohort: "أول طلب",
    customers: "العملاء",
    month: "شهر",
    all: "الكل",
    noCohorts: "تظهر بعد مرور شهر على أول طلبات العملاء.",
    cell: "{rate} من عملاء {row} طلبوا مرة أخرى في الشهر {n}",
    channel: "القناة",
    abandonedValue: "قيمة ما تُرك",
    recovered: "تم استرجاعها",
    recoveryRate: "معدل الاسترجاع",
    openDisputes: "النزاعات المفتوحة",
    openDisputedAmount: "ما زال متنازعًا عليه",
    disputedAmount: "المتنازع عليه في هذه الفترة",
    disputeRate: "نسبة النزاعات",
    posOrders: "البيعات في نقطة البيع",
    posUnits: "القطع المبيعة",
    posAverage: "متوسط البيعة",
    days: "الأحد,الإثنين,الثلاثاء,الأربعاء,الخميس,الجمعة,السبت",
  },
} satisfies Messages;

/** The numbers on top: the KPI each reads and, where the series has it, the line beside it. */
const NUMBERS: Record<string, { kpi: ReportsKpiKey; spark?: BoardMetric }> = {
  kpi_gross_sales: { kpi: "grossSales", spark: "grossSales" },
  kpi_returning_rate: { kpi: "returningCustomerRate", spark: "returningCustomerRate" },
  kpi_orders_fulfilled: { kpi: "ordersFulfilled", spark: "ordersFulfilled" },
  kpi_orders: { kpi: "orders", spark: "orders" },
  kpi_delivered_sales: { kpi: "deliveredSales", spark: "deliveredSales" },
  kpi_confirmation_rate: { kpi: "confirmationRate" },
  kpi_delivery_rate: { kpi: "deliveryRate" },
  kpi_return_rate: { kpi: "returnRate" },
  kpi_total_sales: { kpi: "totalSales", spark: "totalSales" },
  kpi_net_sales: { kpi: "netSales" },
  kpi_average_order_value: { kpi: "averageOrderValue", spark: "averageOrderValue" },
  kpi_sessions: { kpi: "sessions", spark: "sessions" },
  kpi_conversion_rate: { kpi: "conversionRate", spark: "conversionRate" },
  kpi_units_sold: { kpi: "unitsSold" },
  kpi_new_customers: { kpi: "newCustomers" },
  kpi_abandoned_checkouts: { kpi: "abandonedCheckouts" },
};

/** Cards that are one number over its line. */
const TRENDS: Record<string, BoardMetric & ReportsKpiKey> = {
  average_order_value_over_time: "averageOrderValue",
  sessions_over_time: "sessions",
  conversion_over_time: "conversionRate",
};

/** Cards that are the first rows of one list. */
const RANKS: Record<string, { by: ReportsBoardDimension; metric: BoardMetric }> = {
  sales_by_channel: { by: "channel", metric: "totalSales" },
  sales_by_product: { by: "product", metric: "totalSales" },
  sales_by_governorate: { by: "governorate", metric: "totalSales" },
  sessions_by_device: { by: "device", metric: "sessions" },
  sessions_by_location: { by: "location", metric: "sessions" },
  sessions_by_landing: { by: "landing", metric: "sessions" },
  sessions_by_social: { by: "social", metric: "sessions" },
  sessions_by_referrer: { by: "referrer", metric: "sessions" },
  sales_by_social: { by: "social", metric: "totalSales" },
  sales_by_referrer: { by: "referrer", metric: "totalSales" },
};

const PEAK: Array<BoardMetric & ReportsKpiKey> = ["totalSales", "orders", "averageOrderValue", "sessions", "conversionRate", "deliveredSales"];
// Shades of one colour, the largest part the deepest: amber and green would read as a warning and as good news.
const TONES = ["bg-primary", "bg-primary/55", "bg-primary/30", "bg-ink-soft/55", "bg-ink-soft/30"];
export const ROWS = 5;
// A year of first orders, as Shopify shows and the server sends; the table scrolls sideways
// with the month column held in place.
const COHORTS = 12;

type AnyRow = { key: string | null; name?: string; previous: object | null };

export interface BoardCardProps {
  def: BoardCardDef;
  sales: ReportsSales;
  board: ReportsBoard;
  currentLabel: string;
  previousLabel: string;
  /** Keeps the dates in a card's link. */
  link: (to: string) => string;
  /** What stands on the days of the charts over time. */
  notes?: TimelineEntry[];
}

/** A number of the period over time, with what happened on its days. */
export const markedPoints = (sales: ReportsSales, metric: BoardMetric, notes?: TimelineEntry[]) =>
  withMarks(seriesPoints(sales, metric), sales.series.map((row) => row.bucket), sales.unit, notes);

export const kpiChange = (sales: ReportsSales, key: ReportsKpiKey) =>
  sales.compare === "none" ? undefined : changePercent(sales.kpis[key].value, sales.kpis[key].previous);

export function BoardNumber({ def, sales, link }: Pick<BoardCardProps, "def" | "sales" | "link">) {
  const { locale } = useLocale();
  const number = NUMBERS[def.id];
  if (!number) return null;
  const line = number.spark ? seriesPoints(sales, number.spark) : null;
  return (
    <StatCard
      label={textIn(def.title, locale)}
      value={formatMetric(number.kpi, sales.kpis[number.kpi].value, sales.currency)}
      change={kpiChange(sales, number.kpi)}
      inverted={isInverted(number.kpi)}
      spark={line?.map((p) => p.value)}
      sparkPrevious={sales.previousSeries ? line?.map((p) => p.previous ?? 0) : null}
      to={def.to && link(def.to)}
    />
  );
}

type Line = "grossSales" | "discounts" | "shipping" | "taxes" | "otherCharges" | "totalSales" | "cancelledSales" | "returnedSales" | "refunds" | "netSales";

/** The report behind a line, for the lines that have one. */
const LINE_REPORTS: Partial<Record<Line, string>> = {
  grossSales: exploreLink("grossSales", "time"),
  discounts: exploreLink("discounts", "product"),
  totalSales: exploreLink("totalSales", "time"),
  netSales: exploreLink("netSales", "time"),
};
const LESS: ReadonlySet<Line> = new Set(["discounts", "cancelledSales", "returnedSales", "refunds"]);

/** How total sales is built up: the lines over it add up to it, and those under it are what is taken off it to leave net sales. */
function Breakdown({ sales, link }: Pick<BoardCardProps, "sales" | "link">) {
  const t = useT(BOARD_WORDS);
  const lines: Line[] = ["grossSales", "discounts", "shipping", "taxes", "otherCharges", "totalSales", "cancelledSales", "returnedSales", "refunds", "netSales"];
  return (
    <dl className="divide-y divide-line text-[13px]">
      {lines
        .filter((key) => key !== "otherCharges" || sales.kpis.otherCharges.value)
        .map((key) => {
          const value = sales.kpis[key].value ?? 0;
          const change = kpiChange(sales, key);
          const less = LESS.has(key) && value > 0;
          const report = LINE_REPORTS[key];
          const strong = key === "totalSales" || key === "netSales";
          return (
            <div key={key} className="flex items-center justify-between gap-3 py-2.5">
              <dt className={strong ? "min-w-0 font-semibold text-ink" : "min-w-0 text-ink-soft"}>
                {report ? (
                  <ViewLink to={link(report)} className="underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">
                    {t[key]}
                  </ViewLink>
                ) : (
                  t[key]
                )}
              </dt>
              <dd className="flex shrink-0 items-center gap-2 text-ink tabular-nums">
                <bdi className={strong ? "font-semibold" : undefined}>
                  {less ? "−" : ""}
                  {formatMoney(value, sales.currency)}
                </bdi>
                {change !== undefined && <Change percent={change} inverted={isInverted(key)} className="min-w-14 justify-end text-end" />}
              </dd>
            </div>
          );
        })}
    </dl>
  );
}

function monthName(month: string): string {
  const [year, index] = month.split("-").map(Number);
  return dateFormat({ month: "short", year: "numeric" }).format(new Date(year, index - 1, 1));
}

/** One card of the board by its id. */
export function BoardCardOf({ def, sales, board, currentLabel, previousLabel, link, notes }: BoardCardProps) {
  const t = useT(STRINGS);
  const words = useT(BOARD_WORDS);
  const rowName = useRowName();
  const mediumName = useMediumName();
  const { locale } = useLocale();
  const title = textIn(def.title, locale);
  const to = def.to && link(def.to);
  const money = (value: number | null) => formatMoney(value ?? 0, sales.currency);
  const frame = (children: ReactNode) => (
    <BoardCard title={title} to={to}>
      {children}
    </BoardCard>
  );
  const empty = <BoardEmpty>{t.empty}</BoardEmpty>;

  const trend = TRENDS[def.id];
  if (trend) {
    return (
      <BoardCard title={title} to={to} value={formatMetric(trend, sales.kpis[trend].value, sales.currency)} change={kpiChange(sales, trend)}>
        <TrendChart
          points={markedPoints(sales, trend, notes)}
          format={(value) => formatMetric(trend, value, sales.currency)}
          formatAxis={(value) => formatMetricAxis(trend, value)}
          summary={title}
          currentLabel={currentLabel}
          previousLabel={previousLabel}
        />
      </BoardCard>
    );
  }

  const rank = RANKS[def.id];
  if (rank) {
    const { by, metric } = rank;
    const lists = { ...board.visits, ...board.orders } as Partial<Record<ReportsBoardDimension, AnyRow[]>>;
    const value = (row: AnyRow) => numberOf(row, metric) ?? 0;
    const rows = [...(lists[by] ?? [])]
      .filter((row) => value(row) > 0)
      .sort((a, b) => value(b) - value(a))
      .slice(0, ROWS);
    return frame(
      <RankBars
        empty={t.empty}
        currentLabel={currentLabel}
        previousLabel={previousLabel}
        rows={rows.map((row) => {
          const previous = board.compare === "none" ? null : (numberOf(row.previous, metric) ?? 0);
          return {
            key: row.key ?? "-",
            label: rowName(by, row),
            value: value(row),
            previous,
            display: formatMetric(metric, value(row), board.currency),
            displayPrevious: previous === null ? undefined : formatMetric(metric, previous, board.currency),
            change: previous === null ? undefined : changeOf(row, metric),
            to: by === "product" && row.key ? `/catalog/${row.key}` : undefined,
          };
        })}
      />
    );
  }

  switch (def.id) {
    case "sales_over_time":
      return (
        <PeakCard
          currentLabel={currentLabel}
          previousLabel={previousLabel}
          metrics={PEAK.map((metric) => ({
            key: metric,
            label: words[metric],
            value: sales.kpis[metric].value ?? 0,
            change: kpiChange(sales, metric),
            format: (value) => formatMetric(metric, value, sales.currency),
            formatAxis: (value) => formatMetricAxis(metric, value),
            points: markedPoints(sales, metric, notes),
          }))}
        />
      );
    case "sales_breakdown":
      return frame(<Breakdown sales={sales} link={link} />);
    case "conversion_breakdown":
      return (
        <BoardCard title={title} value={formatRate(sales.kpis.conversionRate.value)} change={kpiChange(sales, "conversionRate")}>
          <StepsChart
            formatCount={formatCount}
            formatRate={formatRate}
            steps={sales.funnel.map((step) => ({
              key: step.step,
              label: t[`step_${step.step}`],
              sessions: step.sessions,
              rate: step.rateOfSessions,
              change: sales.compare === "none" ? undefined : changePercent(step.sessions, step.previous),
            }))}
          />
        </BoardCard>
      );
    case "customer_cohorts":
      return frame(
        <CohortTable
          rows={board.cohorts.cohorts.slice(-COHORTS).map((row) => ({ ...row, label: monthName(row.cohort) }))}
          all={board.cohorts.all}
          labels={{ caption: title, cohort: t.cohort, customers: t.customers, month: t.month, all: t.all, empty: t.noCohorts }}
          describe={(row, n, rate) => fmt(t.cell, { row, n, rate })}
          formatCount={formatCount}
          formatRate={formatRate}
        />
      );
    case "marketing_channels":
      return frame(
        sales.channels.length === 0 ? (
          empty
        ) : (
          <DataTable
            phoneCards={false}
            minWidth="34rem"
            rows={sales.channels.slice(0, 7)}
            rowKey={(row) => `${row.source}/${row.medium ?? ""}`}
            columns={[
              {
                key: "channel",
                header: t.channel,
                cell: (row) => (
                  <span className="font-medium text-ink">
                    <bdi>{rowName("source", { key: row.source })}</bdi>
                    {row.medium && <span className="ms-1.5 text-xs font-normal text-ink-soft">{mediumName(row.medium)}</span>}
                  </span>
                ),
              },
              { key: "sessions", header: words.sessions, align: "end", cell: (row) => formatCount(row.sessions) },
              { key: "sales", header: words.totalSales, align: "end", cell: (row) => <span className="font-medium text-ink">{money(row.sales)}</span> },
              { key: "orders", header: words.orders, align: "end", cell: (row) => formatCount(row.orders) },
              { key: "conversion", header: words.conversionRate, align: "end", cell: (row) => formatRate(row.conversionRate) },
            ]}
          />
        )
      );
    case "sell_through":
      return frame(
        <RankBars
          empty={t.noStock}
          max={100}
          currentLabel={currentLabel}
          previousLabel={previousLabel}
          rows={board.sellThrough.slice(0, ROWS).map((row) => ({
            key: row.productId,
            label: row.name,
            value: row.rate ?? 0,
            display: formatRate(row.rate),
            note: fmt(t.left, { n: formatCount(row.available) }),
            to: `/catalog/${row.productId}`,
          }))}
        />
      );
    case "sales_by_payment":
      return frame(
        sales.paymentMethods.length === 0 ? (
          empty
        ) : (
          <SplitBar
            parts={sales.paymentMethods.map((row, i) => ({
              label: rowName("payment", { key: row.method }),
              value: row.sales,
              display: money(row.sales),
              className: TONES[i % TONES.length],
            }))}
          />
        )
      );
    case "new_and_returning": {
      const fresh = sales.kpis.newCustomerSales.value ?? 0;
      const back = sales.kpis.returningCustomerSales.value ?? 0;
      return frame(
        fresh + back === 0 ? (
          empty
        ) : (
          <SplitBar
            parts={[
              { label: words.newCustomers, value: fresh, display: money(fresh), className: TONES[0] },
              { label: words.returningCustomers, value: back, display: money(back), className: TONES[1] },
            ]}
          />
        )
      );
    }
    case "orders_heatmap":
      return frame(sales.heatmap.length === 0 ? empty : <OrdersHeatmap cells={sales.heatmap} dayLabels={t.days.split(",")} summary={title} />);
    case "lost_orders":
      return frame(
        <dl className="divide-y divide-line text-[13px]">
          {(
            [
              [words.abandonedCheckouts, formatCount(sales.kpis.abandonedCheckouts.value)],
              [t.abandonedValue, money(sales.kpis.abandonedValue.value)],
              [t.recovered, formatCount(sales.kpis.recoveredCheckouts.value)],
              [t.recoveryRate, formatRate(sales.kpis.recoveryRate.value)],
            ] as const
          ).map(([name, value]) => (
            <div key={name} className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-ink-soft">{name}</dt>
              <dd className="font-medium text-ink tabular-nums">
                <bdi>{value}</bdi>
              </dd>
            </div>
          ))}
        </dl>
      );
    case "payment_disputes": {
      // Open today, whatever the dates; the rate is the disputed amount of the dates ÷ what was paid online in them.
      const disputes = board.disputes;
      if (!disputes) return frame(empty);
      return (
        <BoardCard
          title={title}
          to={to}
          value={formatRate(disputes.disputeRate)}
          change={disputes.previous ? changePercent(disputes.disputeRate, disputes.previous.disputeRate) : undefined}
          inverted
        >
          <dl className="divide-y divide-line text-[13px]">
            {(
              [
                [t.openDisputes, formatCount(disputes.open)],
                [t.openDisputedAmount, money(disputes.openAmount)],
                [t.disputedAmount, money(disputes.disputedAmount)],
              ] as const
            ).map(([name, value]) => (
              <div key={name} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-ink-soft">{name}</dt>
                <dd className="font-medium text-ink tabular-nums">
                  <bdi>{value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
        </BoardCard>
      );
    }
    case "pos_sales": {
      // Sales rung up at the till in the dates, against the comparison period.
      const pos = board.pos;
      if (!pos) return frame(empty);
      return (
        <BoardCard title={title} to={to} value={money(pos.sales)} change={pos.previous ? changePercent(pos.sales, pos.previous.sales) : undefined}>
          <dl className="divide-y divide-line text-[13px]">
            {(
              [
                [t.posOrders, formatCount(pos.orders), pos.previous ? changePercent(pos.orders, pos.previous.orders) : undefined],
                [t.posUnits, formatCount(pos.units), pos.previous ? changePercent(pos.units, pos.previous.units) : undefined],
                [t.posAverage, pos.averageSale === null ? "—" : money(pos.averageSale), undefined],
              ] as const
            ).map(([name, value, change]) => (
              <div key={name} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-ink-soft">{name}</dt>
                <dd className="flex items-center gap-2 font-medium text-ink tabular-nums">
                  <bdi>{value}</bdi>
                  {change !== undefined && <Change percent={change} />}
                </dd>
              </div>
            ))}
          </dl>
        </BoardCard>
      );
    }
    default:
      return null;
  }
}
