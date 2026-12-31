import { useState } from "react";
import { Link } from "react-router-dom";
import { IconCash, IconCoins, IconLineChart, IconPercent, IconReceipt, IconTicketPercent, IconTrendUp } from "@/components/icons";
import { Alert } from "@store-builder/ui";
import { PageHeader } from "@/components/PageHeader";
import { Section } from "@/components/Section";
import { KpiCard } from "@/components/KpiCard";
import { DataState } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { BarChart } from "@/components/charts";
import { RangeSwitch } from "@/components/RangeSwitch";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { formatMoney, formatPercentValue } from "@/lib/format";
import {
  deltaBasisPoints,
  formatAxisDate,
  formatCount,
  percentToRatio,
  useAnalyticsSummary,
  type AnalyticsPeriod,
} from "@/lib/analytics";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    title: "Profit",
    description:
      "What's left on the orders that actually reached the customer: item revenue, minus discounts, product cost and refunds. Orders still in transit aren't counted.",
    grossProfit: "Gross profit",
    margin: "Gross margin",
    marginHint: "Gross profit ÷ delivered item revenue",
    itemsRevenue: "Delivered item revenue",
    itemsRevenueHint: "What customers paid for the items themselves",
    discounts: "Discounts given",
    productCost: "Product cost",
    productCostHint: "From the cost price stored on each product",
    refunds: "Refunds",
    shippingCharged: "Shipping charged",
    shippingHint: "What customers paid for delivery. The courier's own bill isn't known here",
    coverageWarning:
      "Only {pct} of the delivered units have a cost price, so the product cost and the profit below are incomplete.",
    coverageUnknown:
      "None of the delivered units have a cost price yet, so the profit below is really just revenue minus discounts and refunds.",
    goToCatalog: "Add cost prices",
    breakdownTitle: "How the profit is worked out",
    breakdownDesc: "Every line comes from the delivered orders in this range.",
    dailyTitle: "Orders delivered per day",
    dailyDesc: "Profit is counted on the day an order was placed, so this is the volume behind it.",
    ordersCount: "{n} orders",
    noDelivered: "Nothing delivered in this range yet",
    noDeliveredDesc:
      "Profit is only counted once an order reaches the customer, so this fills in as deliveries land.",
    seeAnalytics: "Revenue, orders and delivery rates are on the Analytics screen.",
    analyticsLink: "Open Analytics",
  },
  ar: {
    title: "الأرباح",
    description:
      "ما يتبقى من الطلبات التي وصلت إلى العميل فعلًا: إيراد المنتجات ناقص الخصومات وتكلفة المنتجات والمبالغ المستردة. لا تُحسب الطلبات التي ما زالت في الطريق.",
    grossProfit: "إجمالي الربح",
    margin: "هامش الربح",
    marginHint: "إجمالي الربح ÷ إيراد المنتجات المسلّمة",
    itemsRevenue: "إيراد المنتجات المسلّمة",
    itemsRevenueHint: "ما دفعه العملاء مقابل المنتجات نفسها",
    discounts: "الخصومات",
    productCost: "تكلفة المنتجات",
    productCostHint: "من سعر التكلفة المسجّل على كل منتج",
    refunds: "المرتجع",
    shippingCharged: "الشحن المحصّل",
    shippingHint: "ما دفعه العملاء مقابل التوصيل. فاتورة شركة الشحن نفسها غير معروفة هنا",
    coverageWarning:
      "{pct} فقط من القطع المسلّمة لها سعر تكلفة، لذلك تكلفة المنتجات والربح أدناه غير مكتملين.",
    coverageUnknown:
      "لا توجد قطعة مسلّمة لها سعر تكلفة بعد، لذلك الربح أدناه هو في الحقيقة الإيراد ناقص الخصومات والمبالغ المستردة فقط.",
    goToCatalog: "أضف أسعار التكلفة",
    breakdownTitle: "طريقة حساب الربح",
    breakdownDesc: "كل سطر محسوب من الطلبات المسلّمة في هذه الفترة.",
    dailyTitle: "الطلبات المسلّمة يوميًا",
    dailyDesc: "يُحسب الربح على يوم تسجيل الطلب، وهذا هو عدد الطلبات وراءه.",
    ordersCount: "{n} طلب",
    noDelivered: "لم يُسلّم شيء في هذه الفترة بعد",
    noDeliveredDesc: "لا يُحسب الربح إلا بعد وصول الطلب إلى العميل، فتظهر الأرقام هنا مع كل تسليم.",
    seeAnalytics: "المبيعات والطلبات ونسب التوصيل موجودة في صفحة التحليلات.",
    analyticsLink: "افتح التحليلات",
  },
} satisfies Messages;

export function ProfitPage() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const [range, setRange] = useState<AnalyticsPeriod>("30d");
  const summary = useAnalyticsSummary(workspaceId, range);

  const current = summary.data?.current ?? null;
  const previous = summary.data?.previous ?? null;
  const currency = current?.currency ?? "EGP";
  const money = (value: number) => <bdi dir="ltr">{formatMoney(value, currency)}</bdi>;

  const profit = current?.profit;
  // Not one delivered unit has a cost: the margin is not known, and 100% would be a claim.
  const margin =
    profit && profit.costCoverage && profit.deliveredItemsRevenue > 0
      ? profit.grossProfit / profit.deliveredItemsRevenue
      : null;
  const hasDelivered = Boolean(current && current.orders.delivered > 0);
  const partialCost = profit && (profit.costCoverage === null || profit.costCoverage < 100);

  return (
    <div className="min-w-0 max-w-6xl">
      <PageHeader
        title={t.title}
        description={t.description}
        actions={<RangeSwitch value={range} onChange={setRange} />}
      />

      <DataState
        loading={summary.loading && !current}
        error={summary.error}
        onRetry={() => summary.refresh()}
      >
        {current && profit && (
          <div className="space-y-6">
            {/* `packages/ui` has no warning variant; amber is the accent token. */}
            {hasDelivered && partialCost && (
              <Alert
                variant="info"
                className="border-accent/40 bg-accent-soft text-sm text-accent-dark dark:text-accent"
              >
                <p>
                  {profit.costCoverage === null || profit.costCoverage === 0
                    ? t.coverageUnknown
                    : fmt(t.coverageWarning, {
                        pct: formatPercentValue(percentToRatio(profit.costCoverage)),
                      })}{" "}
                  <Link to="/catalog" className="font-medium underline">
                    {t.goToCatalog}
                  </Link>
                </p>
              </Alert>
            )}

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              <KpiCard
                label={t.grossProfit}
                value={money(profit.grossProfit)}
                deltaBasisPoints={deltaBasisPoints(
                  profit.grossProfit,
                  previous?.profit.grossProfit
                )}
                icon={<IconTrendUp />}
                tone="green"
              />
              <KpiCard
                label={t.margin}
                value={<bdi dir="ltr">{formatPercentValue(margin)}</bdi>}
                hint={t.marginHint}
                icon={<IconPercent />}
                tone="violet"
              />
              <KpiCard
                label={t.productCost}
                value={money(profit.productCost)}
                hint={t.productCostHint}
                icon={<IconCoins />}
                tone="green"
              />
              <KpiCard
                label={t.itemsRevenue}
                value={money(profit.deliveredItemsRevenue)}
                hint={t.itemsRevenueHint}
                deltaBasisPoints={deltaBasisPoints(
                  profit.deliveredItemsRevenue,
                  previous?.profit.deliveredItemsRevenue
                )}
                icon={<IconCash />}
                tone="green"
              />
              <KpiCard label={t.discounts} value={money(profit.discounts)} icon={<IconTicketPercent />} tone="violet" />
              <KpiCard
                label={t.shippingCharged}
                value={money(current.revenue.shippingCharged)}
                hint={t.shippingHint}
                icon={<IconReceipt />}
                tone="orange"
              />
            </div>

            {hasDelivered ? (
              <div className="grid gap-4 lg:grid-cols-2">
                <Section title={t.breakdownTitle} icon={IconReceipt} tone="green" description={t.breakdownDesc}>
                  <dl className="divide-y divide-line text-sm">
                    {[
                      { label: t.itemsRevenue, value: profit.deliveredItemsRevenue, sign: "" },
                      { label: t.discounts, value: profit.discounts, sign: "−" },
                      { label: t.productCost, value: profit.productCost, sign: "−" },
                      { label: t.refunds, value: profit.refunded, sign: "−" },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between gap-3 py-2">
                        <dt className="text-ink-soft">{row.label}</dt>
                        <dd className="tabular-nums text-ink">
                          <bdi dir="ltr">
                            {row.sign}
                            {formatMoney(row.value, currency)}
                          </bdi>
                        </dd>
                      </div>
                    ))}
                    <div className="flex items-center justify-between gap-3 py-2 font-semibold">
                      <dt className="text-ink">{t.grossProfit}</dt>
                      <dd
                        className={
                          profit.grossProfit < 0
                            ? "tabular-nums text-danger"
                            : "tabular-nums text-success"
                        }
                      >
                        {money(profit.grossProfit)}
                      </dd>
                    </div>
                  </dl>
                </Section>

                <Section title={t.dailyTitle} icon={IconLineChart} tone="blue" description={t.dailyDesc}>
                  <div dir="ltr">
                    <BarChart
                      summary={t.dailyDesc}
                      color="var(--color-success)"
                      points={current.series.map((day) => ({
                        label: formatAxisDate(day.date),
                        value: day.delivered,
                      }))}
                      format={(value) => fmt(t.ordersCount, { n: formatCount(value) })}
                    />
                  </div>
                </Section>
              </div>
            ) : (
              <EmptyState
                icon={<IconTrendUp />}
                title={t.noDelivered}
                description={t.noDeliveredDesc}
              />
            )}

            <p className="text-xs text-ink-soft">
              {t.seeAnalytics}{" "}
              <Link to="/analytics" className="font-medium text-primary hover:underline">
                {t.analyticsLink}
              </Link>
            </p>
          </div>
        )}
      </DataState>
    </div>
  );
}
