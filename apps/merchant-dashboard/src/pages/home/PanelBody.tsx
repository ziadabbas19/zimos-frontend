import { lostOrdersList, type InsightsOverview, type Order, type OrderSearchParams, type OrderStage } from "@store-builder/api-client";
import { StepsChart } from "@/components/board";
import { DataState } from "@/components/DataState";
import { IconUser } from "@/components/icons";
import { ProductImage } from "@/components/ProductImage";
import { SourceMark } from "@/components/SourceMark";
import { StatusBadge } from "@/components/StatusBadge";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount, percentToRatio, rangeWindows } from "@/lib/analytics";
import { apiClient } from "@/lib/apiClient";
import { formatDateTime, formatMinorMoney, formatMoney, formatPercentValue } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useRowName } from "@/pages/analytics/board/boardWords";
import { useMediumName } from "@/pages/analytics/mediumName";
import { STAGE_TONE, useOrderLabels } from "@/pages/orders/orderLabels";
import { OPEN_STAGES, OUTCOMES, outOfHundred, outcomesOf } from "./outcomes";
import type { PanelId } from "./panelCatalog";
import { PanelTable, type PanelRow } from "./PanelTable";
import type { StorePeriod } from "./StoreOverview";

const STRINGS = {
  en: {
    nothing: "Nothing in this period yet.",
    noOrders: "No orders yet. The first one shows up here the moment it comes in.",
    noOpen: "No order is waiting for anything.",
    noLost: "No lost orders.",
    noVisits: "No visits to the store in this period yet.",
    order: "Order",
    status: "Status",
    total: "Total",
    stage: "Stage",
    orders: "Orders",
    share: "Of 100",
    customer: "Customer",
    value: "Value",
    product: "Product",
    sold: "Sold",
    sales: "Sales",
    source: "Source",
    visits: "Visits",
    governorate: "Governorate",
    offer: "Offer",
    quantity: "Items",
    funnel: "Funnel",
    device: "Device",
    delivered: "Delivered",
    returned: "Returned",
    cancelled: "Cancelled",
    open: "Still open",
    direct: "Direct",
    mobile: "Mobile",
    desktop: "Desktop",
    tablet: "Tablet",
    unknown: "Unknown",
    bundle: "Bundles and offers",
    bump: "Order bumps",
    upsell: "Post-purchase upsells",
    stepVisits: "Visits",
    stepCart: "Added to cart",
    stepCheckout: "Started checkout",
    stepPurchase: "Purchased",
    items: "{n} items",
  },
  ar: {
    nothing: "لا يوجد شيء في هذه الفترة بعد.",
    noOrders: "لا توجد طلبات بعد. سيظهر أول طلب هنا لحظة وصوله.",
    noOpen: "لا يوجد طلب ينتظر شيئًا.",
    noLost: "لا توجد طلبات ضائعة.",
    noVisits: "لا توجد زيارات للمتجر في هذه الفترة بعد.",
    order: "الطلب",
    status: "الحالة",
    total: "الإجمالي",
    stage: "المرحلة",
    orders: "الطلبات",
    share: "من 100",
    customer: "العميل",
    value: "القيمة",
    product: "المنتج",
    sold: "القطع",
    sales: "المبيعات",
    source: "المصدر",
    visits: "الزيارات",
    governorate: "المحافظة",
    offer: "العرض",
    quantity: "القطع",
    funnel: "مسار البيع",
    device: "الجهاز",
    delivered: "تم التسليم",
    returned: "مرتجع",
    cancelled: "ملغي",
    open: "ما زال مفتوحًا",
    direct: "مباشر",
    mobile: "موبايل",
    desktop: "كمبيوتر",
    tablet: "تابلت",
    unknown: "غير معروف",
    bundle: "الباقات والعروض",
    bump: "إضافات الطلب",
    upsell: "عروض ما بعد الشراء",
    stepVisits: "الزيارات",
    stepCart: "أضاف للسلة",
    stepCheckout: "بدأ إتمام الطلب",
    stepPurchase: "اشترى",
    items: "{n} قطع",
  },
} satisfies Messages;

/** How many rows a table shows: the page has the rest. */
export const PANEL_ROWS = 6;

export interface PanelBodyProps {
  title: string;
  period: StorePeriod;
  /** Read by the page with its first requests; undefined while on its way, null when it could not be read. */
  recent: Order[] | null | undefined;
}

/** What one table holds. The ones the overview does not answer read their own, only while they are on the page. */
export function PanelBody({ id, ...props }: PanelBodyProps & { id: PanelId }) {
  switch (id) {
    case "recent_orders":
      return <RecentOrders {...props} />;
    case "open_orders":
      return <OpenOrders {...props} />;
    case "order_outcomes":
      return <OrdersEnded {...props} />;
    case "lost_orders":
      return <LostOrders {...props} />;
    default: {
      const { overview } = props.period;
      return (
        <DataState loading={!overview.data && !overview.error} error={overview.error} onRetry={() => void overview.refresh()}>
          {overview.data && <PeriodPanel id={id} title={props.title} data={overview.data} />}
        </DataState>
      );
    }
  }
}

/** The tables drawn from the period's one answer. */
function PeriodPanel({ id, title, data }: { id: PanelId; title: string; data: InsightsOverview }) {
  const t = useT(STRINGS);
  const rowName = useRowName();
  const mediumName = useMediumName();
  const money = (value: number | null) => <bdi>{value === null ? "—" : formatMinorMoney(value, data.currency)}</bdi>;

  if (id === "conversion") {
    const step = { visits: t.stepVisits, cart: t.stepCart, checkout: t.stepCheckout, purchase: t.stepPurchase };
    return (
      <div className="h-full p-4">
        {(data.metrics.visits.value ?? 0) === 0 ? (
          <p className="text-sm text-ink-soft">{t.noVisits}</p>
        ) : (
          <StepsChart
            steps={data.funnel.map((row) => ({ key: row.step, label: step[row.step], sessions: row.sessions, rate: row.rateOfVisits }))}
            formatCount={formatCount}
            formatRate={(value) => formatPercentValue(percentToRatio(value))}
          />
        )}
      </div>
    );
  }

  /** The rows beside the figure they are ranked by. */
  const ranked = (rows: (Omit<PanelRow, "share"> & { by: number })[]): PanelRow[] => {
    const top = Math.max(0, ...rows.map((row) => row.by));
    return rows.slice(0, PANEL_ROWS).map(({ by, ...row }) => ({ ...row, share: top > 0 ? by / top : 0 }));
  };
  const table = (head: string[], rows: PanelRow[]) => <PanelTable caption={title} head={head} rows={rows} empty={t.nothing} />;

  switch (id) {
    case "top_products":
      return table(
        [t.product, t.sold, t.sales],
        // Ranked by pieces, as the answer is: a dear product with fewer sold must not look out of order.
        ranked(
          data.topProducts.map((row, i) => ({
            key: row.productId ?? `${i}`,
            lead: <ProductPicture url={row.imageUrl} />,
            label: <bdi>{row.name ?? `#${i + 1}`}</bdi>,
            cells: [formatCount(row.quantity), money(row.sales)],
            by: row.quantity,
            to: row.productId ? `/catalog/${row.productId}` : undefined,
          }))
        )
      );
    case "sources":
      return table(
        [t.source, t.visits, t.orders, t.sales],
        ranked(
          data.topSources.map((row) => ({
            key: `${row.source}/${row.medium ?? ""}`,
            lead: <SourceMark source={row.source} />,
            label: <bdi>{row.source === "direct" ? t.direct : rowName("source", { key: row.source })}</bdi>,
            note: row.medium ? mediumName(row.medium) : undefined,
            cells: [formatCount(row.visits), formatCount(row.orders), money(row.sales)],
            by: row.visits,
          }))
        )
      );
    case "governorates":
      return table(
        [t.governorate, t.orders, t.sales],
        ranked(data.topGovernorates.map((row) => ({ key: row.name, label: <bdi>{row.name}</bdi>, cells: [formatCount(row.orders), money(row.sales)], by: row.orders })))
      );
    case "offers":
      return table(
        [t.offer, t.orders, t.quantity, t.total],
        ranked(data.offers.filter((row) => row.orders > 0).map((row) => ({ key: row.type, label: t[row.type], cells: [formatCount(row.orders), formatCount(row.quantity), money(row.total)], by: row.total })))
      );
    case "funnels":
      return table(
        [t.funnel, t.orders, t.sales],
        ranked(data.topFunnels.map((row) => ({ key: row.funnelId, label: <bdi>{row.name}</bdi>, cells: [formatCount(row.orders), money(row.sales)], by: row.sales })))
      );
    default: {
      const names: Record<string, string> = { mobile: t.mobile, desktop: t.desktop, tablet: t.tablet, unknown: t.unknown };
      return table(
        [t.device, t.visits],
        ranked(data.devices.map((row) => ({ key: row.device, label: names[row.device] ?? rowName("device", { key: row.device }), cells: [formatCount(row.visits)], by: row.visits })))
      );
    }
  }
}

/** The product's first picture; its name is beside it, so it says nothing of its own. */
function ProductPicture({ url }: { url?: string | null }) {
  return (
    <span aria-hidden>
      <ProductImage media={url ? { url } : null} alt="" size={40} className="size-10" iconClassName="size-4.5" />
    </span>
  );
}

/** The first letter of the customer's name; a person where there is none. */
function Initial({ name }: { name?: string | null }) {
  const letter = Array.from(name?.trim() ?? "")[0];
  return (
    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-[13px] font-semibold text-primary">
      {letter ? letter.toUpperCase() : <IconUser strokeWidth={1.75} className="size-4" />}
    </span>
  );
}

function RecentOrders({ title, recent }: PanelBodyProps) {
  const t = useT(STRINGS);
  const labels = useOrderLabels();
  return (
    <DataState loading={recent === undefined} error={null}>
      <PanelTable
        caption={title}
        head={[t.order, t.status, t.total]}
        empty={t.noOrders}
        rows={(recent ?? []).map((order) => ({
          key: order.id,
          lead: <Initial name={order.contactSnapshot?.fullName} />,
          label: <bdi dir="ltr">{order.orderNumber}</bdi>,
          note: (
            <>
              <bdi>{order.contactSnapshot?.fullName || "—"}</bdi> · {formatDateTime(order.createdAt)}
            </>
          ),
          cells: [
            // Where the order stands now, as the Orders page says it: a delivered one is not still "confirmed".
            order.stage ? (
              <StatusBadge key="status" value={order.stage} tone={STAGE_TONE[order.stage]} text={labels.stage(order.stage)} />
            ) : (
              <StatusBadge key="status" value={order.confirmationState} text={labels.confirmation(order.confirmationState)} />
            ),
            <bdi key="total">{formatMoney(order.totalAmount, order.currency)}</bdi>,
          ],
          to: `/orders/${order.id}`,
        }))}
      />
    </DataState>
  );
}

/** The orders behind a number, in the list's own filters. */
function linkTo(stage: OrderStage, filters: Record<string, string>): string {
  const chosen = Object.entries(filters).filter(([, value]) => value);
  return `/orders?${new URLSearchParams([["stage", stage], ...chosen])}`;
}

function usePipeline(window: OrderSearchParams, key: string, funnelId: string) {
  const workspaceId = useWorkspaceId();
  const search = { ...window, funnelId: funnelId || undefined };
  return useAsync(() => apiClient.getOrderPipeline(workspaceId, search), [workspaceId, key, funnelId]);
}

/** Every order still being worked on, whenever it came in. */
function OpenOrders({ title, period }: PanelBodyProps) {
  const t = useT(STRINGS);
  const labels = useOrderLabels();
  const { funnelId } = period;
  const open = usePipeline({}, "open", funnelId);
  const stages = OPEN_STAGES.filter((stage) => (open.data?.stages[stage] ?? 0) > 0);
  const top = Math.max(0, ...stages.map((stage) => open.data!.stages[stage]));
  return (
    <DataState loading={!open.data && !open.error} error={open.error} onRetry={() => void open.refresh()}>
      <PanelTable
        caption={title}
        head={[t.stage, t.orders]}
        empty={t.noOpen}
        rows={stages.map((stage) => ({
          key: stage,
          label: labels.stage(stage),
          cells: [formatCount(open.data!.stages[stage])],
          share: open.data!.stages[stage] / top,
          to: linkTo(stage, { funnelId }),
        }))}
      />
    </DataState>
  );
}

/** How the orders of the period ended: the counts, and whole shares that add up to a hundred. */
function OrdersEnded({ title, period }: PanelBodyProps) {
  const t = useT(STRINGS);
  const { range, funnelId, days } = period;
  const ended = usePipeline(rangeWindows(range).current, range, funnelId);
  const counts = ended.data ? outcomesOf(ended.data) : null;
  const shares = counts ? outOfHundred(OUTCOMES.map((key) => counts[key])) : [];
  return (
    <DataState loading={!ended.data && !ended.error} error={ended.error} onRetry={() => void ended.refresh()}>
      <PanelTable
        caption={title}
        head={[t.status, t.orders, t.share]}
        empty={t.nothing}
        rows={
          counts && shares.some((share) => share > 0)
            ? OUTCOMES.map((key, i) => ({
                key,
                label: t[key],
                cells: [formatCount(counts[key]), formatCount(shares[i])],
                share: shares[i] / 100,
                // "Still open" is several stages: no one list to open.
                to: key === "open" ? undefined : linkTo(key, days),
              }))
            : []
        }
      />
    </DataState>
  );
}

function LostOrders({ title }: PanelBodyProps) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const lost = useAsync(() => lostOrdersList(apiClient, workspaceId, { tab: "under_review", limit: PANEL_ROWS }), [workspaceId]);
  return (
    <DataState loading={!lost.data && !lost.error} error={lost.error} onRetry={() => void lost.refresh()}>
      <PanelTable
        caption={title}
        head={[t.customer, t.value]}
        empty={t.noLost}
        rows={(lost.data?.sessions ?? []).map((row) => ({
          key: row.id,
          lead: <Initial name={row.customerName} />,
          label: <bdi>{row.customerName || row.phone}</bdi>,
          note: `${fmt(t.items, { n: formatCount(row.items.reduce((sum, line) => sum + line.quantity, 0)) })} · ${formatDateTime(row.lastActivityAt)}`,
          cells: [<bdi key="value">{formatMinorMoney(row.subtotalAmount, row.currency)}</bdi>],
        }))}
      />
    </DataState>
  );
}
