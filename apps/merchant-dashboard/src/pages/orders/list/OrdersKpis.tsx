import { PhoneCall, ShoppingBag, Truck, Undo2 } from "lucide-react";
import type { OrderPipeline } from "@store-builder/api-client";
import { KpiCard } from "@/components/KpiCard";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { formatPercentValue } from "@/lib/format";

const STRINGS = {
  en: {
    orders: "Orders",
    toCall: "Waiting for a call",
    deliveryRate: "Delivery rate",
    returned: "Returned",
  },
  ar: {
    orders: "الطلبات",
    toCall: "بانتظار مكالمة",
    deliveryRate: "نسبة التسليم",
    returned: "مرتجعة",
  },
} satisfies Messages;

/** Delivered out of delivered and returned; null while there is neither. */
export function deliveryRate(pipeline: OrderPipeline): number | null {
  const delivered = pipeline.stages.delivered ?? 0;
  const ended = delivered + (pipeline.stages.returned ?? 0);
  return ended > 0 ? delivered / ended : null;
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
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard loading={loading} label={t.orders} value={formatCount(pipeline?.total ?? null)} icon={<ShoppingBag aria-hidden />} tone="orange" />
      <KpiCard
        loading={loading}
        label={t.toCall}
        value={formatCount(stages ? (stages.pending_confirmation ?? 0) + (stages.needs_follow_up ?? 0) : null)}
        icon={<PhoneCall aria-hidden />}
        tone="amber"
      />
      <KpiCard loading={loading} label={t.deliveryRate} value={formatPercentValue(rate)} icon={<Truck aria-hidden />} tone="teal" />
      <KpiCard loading={loading} label={t.returned} value={formatCount(stages ? (stages.returned ?? 0) : null)} icon={<Undo2 aria-hidden />} tone="red" />
    </div>
  );
}
