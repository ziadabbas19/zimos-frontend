import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IconArchive, IconCaretLeft, IconCaretRight, IconExperiment, IconMoreActions, IconPrint } from "@/components/icons";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Button, cn, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@store-builder/ui";
import { ordersInvoicePdf, ordersMeta, ordersNeighbors, ordersUpdateMeta, type Order, type OrderMeta } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { STOREFRONT_URL } from "@/lib/storefrontUrl";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { useToast } from "@/components/Toast";
import { CopyButton } from "@/components/CopyButton";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { usePermission } from "@/lib/usePermission";
import { openPdf } from "../list/orderDocuments";
import { useOrderErrorMessage } from "../orderErrors";
import { lastOrdersListQuery } from "../orderListQuery";
import { KitchenTicketButton, useKitchenTicket } from "./KitchenTicket";

const STRINGS = {
  en: {
    previous: "Previous order",
    next: "Next order",
    copyLink: "Copy customer link",
    invoice: "Invoice",
    invoicePreparing: "Preparing…",
    invoiceNone: "This order has no invoice yet: it is issued once the order is paid or placed as cash on delivery.",
    tools: "Tools",
    archive: "Archive",
    unarchive: "Restore from archive",
    archiveTitle: "Archive this order?",
    archiveDescription:
      "The order leaves the orders list and its counts. Nothing is deleted: you can find it under “Archived” and restore it.",
    archiveConfirm: "Archive order",
    keep: "Keep it",
    working: "Working…",
    archived: "Order archived.",
    unarchived: "Order restored.",
    markTest: "Mark as test",
    unmarkTest: "Not a test",
    testOn: "Marked as a test order. It no longer counts as a sale.",
    testOff: "No longer a test order.",
    badgeTest: "Test order",
    badgePickup: "Pickup from the store",
    badgeArchived: "Archived",
    source: "Source",
    source_store: "Store",
    source_funnel: "Funnel",
    source_manual: "Manual",
    source_api: "API",
    source_import: "Import",
    source_upsell: "Upsell",
    source_pos: "Point of sale",
  },
  ar: {
    previous: "الطلب السابق",
    next: "الطلب التالي",
    copyLink: "نسخ رابط العميل",
    invoice: "الفاتورة",
    invoicePreparing: "جارٍ التجهيز…",
    invoiceNone: "لا توجد فاتورة لهذا الطلب بعد: تصدر عند الدفع أو عند طلبه بالدفع عند الاستلام.",
    tools: "أدوات",
    archive: "أرشفة",
    unarchive: "استرجاع من الأرشيف",
    archiveTitle: "أرشفة هذا الطلب؟",
    archiveDescription:
      "الطلب يختفي من قائمة الطلبات وأعدادها. لا يُحذف شيء: تجده تحت «المؤرشفة» ويمكنك استرجاعه.",
    archiveConfirm: "أرشفة الطلب",
    keep: "إبقاء",
    working: "جارٍ التنفيذ…",
    archived: "تمت أرشفة الطلب.",
    unarchived: "تم استرجاع الطلب.",
    markTest: "تعليم كطلب تجريبي",
    unmarkTest: "ليس تجريبيًا",
    testOn: "تم تعليمه كطلب تجريبي ولن يُحسب ضمن المبيعات.",
    testOff: "لم يعد طلبًا تجريبيًا.",
    badgeTest: "طلب تجريبي",
    badgePickup: "استلام من المتجر",
    badgeArchived: "مؤرشف",
    source: "المصدر",
    source_store: "المتجر",
    source_funnel: "مسار البيع",
    source_manual: "يدوي",
    source_api: "API",
    source_import: "استيراد",
    source_upsell: "عرض إضافي",
    source_pos: "نقطة البيع",
  },
} satisfies Messages;

/**
 * Opening an order marks it seen, once. Failures are silent: it is bookkeeping.
 * Nothing else on the order moves and its timeline has no row for it, so the
 * page takes the answer (`onMarked`) instead of being read again.
 */
export function useMarkSeen(order: Order | null, onMarked: (seen: { id: string } & Pick<OrderMeta, "isSeen" | "seenAt">) => void) {
  const workspaceId = useWorkspaceId();
  const id = order?.id;
  const unseen = order ? !ordersMeta(order).isSeen : false;
  useEffect(() => {
    if (!id || !unseen) return;
    ordersUpdateMeta(apiClient, workspaceId, id, { isSeen: true }).then(({ isSeen, seenAt }) => onMarked({ id, isSeen, seenAt }), () => undefined);
    // Once per order opened; `onMarked` is not part of the trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, id, unseen]);
}

/** Source, test and archived badges for the line under the page title. */
export function OrderMetaBadges({ order }: { order: Order }) {
  const t = useT(STRINGS);
  const meta = ordersMeta(order);
  return (
    <>
      <StatusBadge label={t.source} value={meta.source} tone="neutral" text={t[`source_${meta.source}`]} />
      {meta.isTest && <StatusBadge value="test" tone="warning" text={t.badgeTest} />}
      {order.deliveryMethod === "pickup" && <StatusBadge value="pickup" tone="info" text={t.badgePickup} />}
      {meta.archivedAt && <StatusBadge value="archived" tone="neutral" text={t.badgeArchived} />}
    </>
  );
}

/** Previous / next arrows, following the list the merchant came from. */
export function OrderNeighborArrows({ order }: { order: Order }) {
  const workspaceId = useWorkspaceId();
  const t = useT(STRINGS);
  const neighbors = useAsync(
    () => ordersNeighbors(apiClient, workspaceId, order.id, lastOrdersListQuery()),
    [workspaceId, order.id]
  );
  const arrow =
    "inline-flex size-11 items-center justify-center rounded-md border border-line bg-paper-raised text-ink-soft transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-primary";
  const link = (id: string | null | undefined, label: string, icon: React.ReactNode) =>
    id ? (
      <Link to={`/orders/${id}`} aria-label={label} title={label} className={arrow}>
        {icon}
      </Link>
    ) : (
      <span aria-hidden className={cn(arrow, "opacity-40")}>
        {icon}
      </span>
    );
  return (
    <div className="flex items-center gap-1">
      {link(neighbors.data?.prevId, t.previous, <IconCaretLeft className="size-4 rtl:rotate-180" aria-hidden />)}
      {link(neighbors.data?.nextId, t.next, <IconCaretRight className="size-4 rtl:rotate-180" aria-hidden />)}
    </div>
  );
}

/** A menu line: 36px with a mouse, 44px under a finger; rounded to sit inside the menu's own corners. */
const ITEM = "min-h-9 cursor-pointer gap-2.5 rounded-[0.625rem] px-2.5 pointer-coarse:min-h-11";
const GLYPH = "size-[18px] text-ink-soft";

/**
 * Copy the customer's tracking link and the invoice, in the open; what is done
 * to an order once in a while — the kitchen ticket, mark as test, archive /
 * restore — behind "Tools", as on the orders list.
 */
export function OrderMetaActions({ order, onChanged }: { order: Order; onChanged: () => void }) {
  const workspaceId = useWorkspaceId();
  const t = useT(STRINGS);
  const toast = useToast();
  const errorMessage = useOrderErrorMessage();
  const meta = ordersMeta(order);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [busy, setBusy] = useState(false);
  const { dir } = useLocale();
  const { currentWorkspace } = useWorkspace();
  const canManage = usePermission("orders.manage");
  const kitchen = currentWorkspace?.businessType === "food";
  const ticket = useKitchenTicket(order);

  const trackingLink = `${STOREFRONT_URL}/store/${workspaceId}/track?number=${encodeURIComponent(order.orderNumber)}`;

  async function setArchived(archived: boolean) {
    await ordersUpdateMeta(apiClient, workspaceId, order.id, { archived });
    toast.success(archived ? t.archived : t.unarchived);
    setConfirmArchive(false);
    onChanged();
  }

  const [invoiceBusy, setInvoiceBusy] = useState(false);
  async function openInvoice() {
    setInvoiceBusy(true);
    try {
      await openPdf(() => ordersInvoicePdf(apiClient, workspaceId, order.id));
    } catch (err) {
      const code = err && typeof err === "object" && "code" in err ? String((err as { code?: string }).code) : "";
      toast.error(code === "INVOICE_NOT_ISSUED" ? t.invoiceNone : errorMessage(err));
    } finally {
      setInvoiceBusy(false);
    }
  }

  async function toggleTest() {
    setBusy(true);
    try {
      await ordersUpdateMeta(apiClient, workspaceId, order.id, { isTest: !meta.isTest });
      toast.success(meta.isTest ? t.testOff : t.testOn);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <CopyButton
        value={trackingLink}
        label={t.copyLink}
        className="min-h-11 rounded-md border border-line bg-paper-raised px-3 text-sm"
      />
      <Button variant="outline" size="sm" className="min-h-11" onClick={openInvoice} disabled={invoiceBusy}>
        {invoiceBusy ? t.invoicePreparing : t.invoice}
      </Button>
      {/* A kitchen prints a ticket for every order: there it stays one press away. */}
      {kitchen && <KitchenTicketButton order={order} />}
      {(canManage || !kitchen) && (
        <DirectionProvider direction={dir}>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button type="button" variant="outline" size="sm" className="min-h-11 gap-2" aria-busy={busy || undefined} />}>
              <IconMoreActions className="size-[18px]" aria-hidden />
              {t.tools}
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" align="end" sideOffset={8} className="w-auto min-w-60 rounded-[1.125rem] p-1.5">
              {!kitchen && (
                <DropdownMenuItem onClick={ticket.print} disabled={ticket.disabled} title={ticket.title} className={ITEM}>
                  <IconPrint className={GLYPH} aria-hidden />
                  {ticket.label}
                </DropdownMenuItem>
              )}
              {canManage && (
                <DropdownMenuItem onClick={() => void toggleTest()} disabled={busy} className={ITEM}>
                  <IconExperiment className={GLYPH} aria-hidden />
                  {meta.isTest ? t.unmarkTest : t.markTest}
                </DropdownMenuItem>
              )}
              {!canManage ? null : meta.archivedAt ? (
                <DropdownMenuItem onClick={() => void setArchived(false).catch((err) => toast.error(errorMessage(err)))} className={ITEM}>
                  <IconArchive className={GLYPH} aria-hidden />
                  {t.unarchive}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => setConfirmArchive(true)} className={ITEM}>
                  <IconArchive className={GLYPH} aria-hidden />
                  {t.archive}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </DirectionProvider>
      )}
      <ConfirmDialog
        open={confirmArchive}
        title={t.archiveTitle}
        description={t.archiveDescription}
        confirmLabel={t.archiveConfirm}
        cancelLabel={t.keep}
        busyLabel={t.working}
        onCancel={() => setConfirmArchive(false)}
        onConfirm={async () => {
          try {
            await setArchived(true);
          } catch (err) {
            throw new Error(errorMessage(err));
          }
        }}
      />
    </>
  );
}
