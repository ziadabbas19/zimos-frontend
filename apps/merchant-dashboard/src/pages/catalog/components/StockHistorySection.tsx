import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, cn, ZLoader } from "@store-builder/ui";
import { getStockHistory, type StockMovement, type StockMovementType } from "@store-builder/api-client";
import { IconClock, IconLock } from "@/components/icons";
import { TABLE_HEAD } from "@/components/tableHead";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { isFeatureOff, isPermissionError } from "@/lib/errors";
import { useErrorMessage } from "@/lib/errorMessages";
import { formatDateTime, formatOptions } from "@/lib/format";
import { formatCount } from "@/lib/analytics";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { useToast } from "@/components/Toast";
import { ProductPageCard } from "./ProductPageCard";

const STRINGS = {
  en: {
    title: "Stock history",
    description: "Every change to this product's stock, newest first: what came in, what orders took, and who counted it.",
    empty: "No change to the stock yet.",
    when: "When",
    variant: "Variant",
    change: "Stock",
    held: "Held",
    why: "Why",
    order: "Order",
    by: "By",
    more: "Show more",
    system: "Automatic",
    none: "—",
    type_restock: "Restocked",
    type_adjustment: "Counted",
    type_reserve: "Held for an order",
    type_release: "Let go",
    type_commit: "Shipped",
    type_return_restock: "Came back",
  },
  ar: {
    title: "سجل المخزون",
    description: "كل تغيير في مخزون هذا المنتج، الأحدث أولًا: ما دخل، وما أخذته الطلبات، ومن عدّه.",
    empty: "لا يوجد أي تغيير في المخزون بعد.",
    when: "الوقت",
    variant: "النوع",
    change: "المخزون",
    held: "المحجوز",
    why: "السبب",
    order: "الطلب",
    by: "بواسطة",
    more: "عرض المزيد",
    system: "تلقائي",
    none: "—",
    type_restock: "إضافة مخزون",
    type_adjustment: "جرد",
    type_reserve: "حُجز لطلب",
    type_release: "فُك الحجز",
    type_commit: "خرج مع الشحن",
    type_return_restock: "رجع للمخزون",
  },
} satisfies Messages;

/** The words for each kind of movement. */
const TYPE_KEYS: Record<StockMovementType, `type_${StockMovementType}`> = {
  restock: "type_restock",
  adjustment: "type_adjustment",
  reserve: "type_reserve",
  release: "type_release",
  commit: "type_commit",
  return_restock: "type_return_restock",
};

/** "+10", "−2", or nothing for no change: the sign carries the direction, the colour only repeats it. */
export function signed(n: number): string {
  if (n === 0) return "";
  return `${n > 0 ? "+" : "−"}${formatCount(Math.abs(n))}`;
}

/**
 * "Stock history" on a product (STOCK_HISTORY_ENABLED): every movement of its
 * variants, newest first, as the Sharks panel's stock history — the change to
 * the stock on hand and to what is held for orders, why (the movement's kind,
 * and the reason a person gave), the order it was for and who did it. Fifty at
 * a time; "Show more" adds the next fifty. `stockKey` changes when the
 * variants' stock does, so the list is read again after an edit.
 */
export function StockHistorySection({ productId, stockKey }: { productId: string; stockKey: string }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const toast = useToast();
  const first = useAsync(() => getStockHistory(apiClient, workspaceId, productId), [workspaceId, productId, stockKey]);
  const [more, setMore] = useState<{ key: string; rows: StockMovement[]; next: number | null } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // Pages after the first belong to the first page they followed: a reload starts over.
  const key = `${productId}:${stockKey}`;
  const extra = more && more.key === key ? more : null;
  const rows = first.data ? [...first.data.movements, ...(extra?.rows ?? [])] : [];
  const next = extra ? extra.next : (first.data?.nextOffset ?? null);

  const showMore = async () => {
    if (next === null) return;
    setLoadingMore(true);
    try {
      const page = await getStockHistory(apiClient, workspaceId, productId, next);
      setMore({ key, rows: [...(extra?.rows ?? []), ...page.movements], next: page.nextOffset });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  };

  if (isFeatureOff(first.error)) return null;
  return (
    <ProductPageCard title={t.title} description={t.description} icon={IconClock}>
      {first.loading && !first.data ? (
        <div className="flex min-h-11 items-center">
          <ZLoader label={t.title} />
        </div>
      ) : !first.data ? (
        <p className="flex items-center gap-2 text-sm text-ink-soft">
          {isPermissionError(first.error) && <IconLock className="size-4 shrink-0" aria-hidden />}
          {errorMessage(first.error)}
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-ink-soft">{t.empty}</p>
      ) : (
        <div className="space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={TABLE_HEAD}>
                  <th scope="col" className="pe-3 text-start">{t.when}</th>
                  <th scope="col" className="px-3 text-start">{t.variant}</th>
                  <th scope="col" className="px-3 text-end">{t.change}</th>
                  <th scope="col" className="px-3 text-end">{t.held}</th>
                  <th scope="col" className="px-3 text-start">{t.why}</th>
                  <th scope="col" className="px-3 text-start">{t.order}</th>
                  <th scope="col" className="ps-3 text-start">{t.by}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2 pe-3 whitespace-nowrap text-ink-soft tabular-nums">
                      <time dateTime={m.createdAt}>{formatDateTime(m.createdAt)}</time>
                    </td>
                    <td className="px-3 py-2 text-ink">
                      <bdi>{formatOptions(m.optionValues ?? {}) || m.sku || t.none}</bdi>
                    </td>
                    <td
                      dir="ltr"
                      className={cn("px-3 py-2 text-end font-semibold tabular-nums", m.quantityDelta > 0 ? "text-success" : m.quantityDelta < 0 ? "text-danger" : "text-ink-soft")}
                    >
                      {signed(m.quantityDelta) || t.none}
                    </td>
                    <td dir="ltr" className="px-3 py-2 text-end text-ink-soft tabular-nums">
                      {signed(m.reservedDelta) || t.none}
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-ink">{TYPE_KEYS[m.type] ? t[TYPE_KEYS[m.type]] : m.type}</span>
                      {m.reason && (
                        <bdi className="block max-w-64 truncate text-xs text-ink-soft" title={m.reason}>
                          {m.reason}
                        </bdi>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {m.orderId && m.orderNumber ? (
                        <Link to={`/orders/${m.orderId}`} className="font-medium text-ink hover:text-primary hover:underline">
                          <bdi dir="ltr">{m.orderNumber}</bdi>
                        </Link>
                      ) : (
                        <span className="text-ink-soft">{t.none}</span>
                      )}
                    </td>
                    <td className="ps-3 py-2 whitespace-nowrap text-ink-soft">
                      <bdi>{m.actorName ?? t.system}</bdi>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {next !== null && (
            <Button type="button" size="sm" variant="outline" className="min-h-11" disabled={loadingMore} onClick={() => void showMore()}>
              {t.more}
            </Button>
          )}
        </div>
      )}
    </ProductPageCard>
  );
}
