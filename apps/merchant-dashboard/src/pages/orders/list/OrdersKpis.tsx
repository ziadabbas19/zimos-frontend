import { IconBag, IconConfirm, IconCourier, IconReturns } from "@/components/icons";
import type { OrderPipeline } from "@store-builder/api-client";
import { KpiCard } from "@/components/KpiCard";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { formatPercentValue } from "@/lib/format";

const STRINGS = {
  en: {
    orders: "Orders",
    toCall: "Waiting for a call",
    deliveryRate: "Delivery rate",
    returned: "Returned",
    open: "{n} still open",
    confirmed: "{pct} confirmed",
    deliveredOf: "{n} of {total} closed",
    returnedShare: "{pct} of closed",
  },
  ar: {
    orders: "الطلبات",
    toCall: "بانتظار مكالمة",
    deliveryRate: "نسبة التسليم",
    returned: "مرتجعة",
    open: "{n} ما زالت مفتوحة",
    confirmed: "نسبة التأكيد {pct}",
    deliveredOf: "{n} من {total} مغلقة",
    returnedShare: "{pct} من المغلقة",
  },
} satisfies Messages;

/** The parcels that ended, as the reports count them: arrived, came back, or could not be delivered. */
const ENDED_STAGES = ["delivered", "returned", "delivery_failed"] as const;

/** Delivered out of the parcels that ended; null while there is none. */
export function deliveryRate(pipeline: OrderPipeline): number | null {
  const delivered = pipeline.stages.delivered ?? 0;
  const ended = sum(pipeline, ENDED_STAGES);
  return ended > 0 ? delivered / ended : null;
}

const OPEN_STAGES = ["awaiting_payment", "pending_confirmation", "needs_follow_up", "ready_to_ship", "shipped", "out_for_delivery"] as const;
const CONFIRMED_STAGES = ["ready_to_ship", "shipped", "out_for_delivery", "delivery_failed", "delivered", "returned"] as const;
const sum = (pipeline: OrderPipeline, stages: readonly (keyof OrderPipeline["stages"])[]) => stages.reduce((n, s) => n + (pipeline.stages[s] ?? 0), 0);

/**
 * The lines under the four numbers, as the Sharks panel has them: what is
 * still open, how many calls ended in a confirmation (confirmed out of
 * confirmed and cancelled), and the closed orders behind the two rates.
 */
export function kpiLines(pipeline: OrderPipeline) {
  const delivered = pipeline.stages.delivered ?? 0;
  const ended = sum(pipeline, ENDED_STAGES);
  const confirmed = sum(pipeline, CONFIRMED_STAGES);
  const decided = confirmed + (pipeline.stages.cancelled ?? 0);
  return {
    open: sum(pipeline, OPEN_STAGES),
    confirmRate: decided > 0 ? confirmed / decided : null,
    delivered,
    ended,
    returnedShare: ended > 0 ? (pipeline.stages.returned ?? 0) / ended : null,
  };
}

/**
 * The four numbers over the orders list, read from the stage counts the list
 * already asks for, so they follow the search and the filters in effect and
 * cost no request of their own.
 */
export function OrdersKpis({ pipeline, loading }: { pipeline: OrderPipeline | null; loading: boolean }) {
  const t = useT(STRINGS);
  const stages = pipeline?.stages;
  const rate = pipeline ? deliveryRate(pipeline) : null;
  const lines = pipeline ? kpiLines(pipeline) : null;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard loading={loading} label={t.orders} value={formatCount(pipeline?.total ?? null)} icon={<IconBag aria-hidden />} tone="orange" hint={lines ? fmt(t.open, { n: formatCount(lines.open) }) : undefined} />
      <KpiCard
        loading={loading}
        label={t.toCall}
        value={formatCount(stages ? (stages.pending_confirmation ?? 0) + (stages.needs_follow_up ?? 0) : null)}
        icon={<IconConfirm aria-hidden />}
        tone="amber"
        hint={lines && lines.confirmRate !== null ? fmt(t.confirmed, { pct: formatPercentValue(lines.confirmRate) }) : undefined}
      />
      <KpiCard
        loading={loading}
        label={t.deliveryRate}
        value={formatPercentValue(rate)}
        icon={<IconCourier aria-hidden />}
        tone="teal"
        hint={lines && lines.ended > 0 ? fmt(t.deliveredOf, { n: formatCount(lines.delivered), total: formatCount(lines.ended) }) : undefined}
      />
      <KpiCard
        loading={loading}
        label={t.returned}
        value={formatCount(stages ? (stages.returned ?? 0) : null)}
        icon={<IconReturns aria-hidden />}
        tone="red"
        hint={lines && lines.returnedShare !== null ? fmt(t.returnedShare, { pct: formatPercentValue(lines.returnedShare) }) : undefined}
      />
    </div>
  );
}
