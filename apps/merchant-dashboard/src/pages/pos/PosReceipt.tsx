import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@store-builder/ui";
import { ordersInvoicePdf, type PosSale } from "@store-builder/api-client";
import { IconPrint, IconReceipt } from "@/components/icons";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { formatDateTime, formatMinorMoney, formatOptions } from "@/lib/format";
import { formatCount } from "@/lib/analytics";
import { useErrorMessage } from "@/lib/errorMessages";
import { fmt, useT } from "@/i18n/LocaleContext";
import { useToast } from "@/components/Toast";
import { POS_STRINGS } from "./posStrings";

// Printing shows the receipt alone, on a till roll's width: the dashboard around it is hidden.
const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #pos-receipt, #pos-receipt * { visibility: visible !important; }
  #pos-receipt { position: absolute; inset-inline-start: 0; top: 0; width: 80mm; border: 0 !important; box-shadow: none !important; padding: 0 !important; }
}`;

/** The receipt of a sale just rung up: print it, open its invoice or its order, or start the next sale. */
export function PosReceipt({ sale, onNewSale }: { sale: PosSale; onNewSale: () => void }) {
  const t = useT(POS_STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  const money = (minor: number) => formatMinorMoney(minor, sale.currency);

  async function openInvoice() {
    setInvoiceBusy(true);
    try {
      const blob = await ordersInvoicePdf(apiClient, workspaceId, sale.orderId);
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setInvoiceBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <style>{PRINT_CSS}</style>
      <article id="pos-receipt" aria-label={t.receipt} className="rounded-[var(--radius-card)] border border-line bg-paper p-5 text-sm text-ink">
        <header className="mb-3 space-y-0.5 text-center">
          <p className="text-base font-semibold">{fmt(t.order, { number: sale.orderNumber })}</p>
          <p className="text-ink-soft">{formatDateTime(sale.createdAt)}</p>
          <p className="text-ink-soft">{fmt(t.soldAt, { name: sale.location.name })}</p>
          {sale.cashier && <p className="text-ink-soft">{fmt(t.cashier, { name: sale.cashier.name })}</p>}
          <p className="text-ink-soft">{sale.customer.phone ? `${sale.customer.name} · ${sale.customer.phone}` : sale.customer.name || t.walkIn}</p>
        </header>
        <ul className="divide-y divide-dashed divide-line border-y border-dashed border-line">
          {sale.items.map((line) => (
            <li key={line.variantId} className="flex items-start gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p>{line.name}</p>
                <p className="text-xs text-ink-soft">
                  {[formatOptions(line.options) || line.sku, `${formatCount(line.quantity)} × ${money(line.unitPriceAmount)}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className="tabular-nums">{money(line.lineTotalAmount)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1">
          <Line label={t.subtotal} value={money(sale.subtotalAmount)} />
          {sale.discountAmount > 0 && <Line label={t.discount} value={`−${money(sale.discountAmount)}`} />}
          {sale.taxAmount > 0 && <Line label={t.tax} value={money(sale.taxAmount)} />}
          <div className="flex justify-between border-t border-line pt-1.5 text-base font-semibold">
            <dt>{t.total}</dt>
            <dd className="tabular-nums">{money(sale.totalAmount)}</dd>
          </div>
          <Line label={t.paidBy} value={sale.paymentMethod === "cash" ? t.cash : t.card} />
          {sale.paymentMethod === "cash" && sale.cashReceivedAmount !== null && (
            <>
              <Line label={t.received} value={money(sale.cashReceivedAmount)} />
              <Line label={t.change} value={money(sale.changeAmount ?? 0)} strong />
            </>
          )}
        </dl>
      </article>

      <div className="grid gap-2 sm:grid-cols-2 print:hidden">
        <Button type="button" className="min-h-12 text-base" onClick={onNewSale}>
          {t.newSale}
        </Button>
        <Button type="button" variant="outline" className="min-h-12" onClick={() => window.print()}>
          <IconPrint className="size-4" aria-hidden />
          {t.print}
        </Button>
        <Button type="button" variant="outline" className="min-h-12" disabled={invoiceBusy} onClick={() => void openInvoice()}>
          <IconReceipt className="size-4" aria-hidden />
          {t.invoice}
        </Button>
        <Button asChild variant="outline" className="min-h-12">
          <Link to={`/orders/${sale.orderId}`}>{t.openOrder}</Link>
        </Button>
      </div>
    </div>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={strong ? "flex justify-between font-semibold" : "flex justify-between text-ink-soft"}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
