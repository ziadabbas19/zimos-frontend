import { useState, type FormEvent } from "react";
import { Alert, Button } from "@store-builder/ui";
import {
  ApiError,
  ordersChangeStatus,
  ordersNextStages,
  type Order,
  type OrderStage,
  type OrderStatusChangePayload,
} from "@store-builder/api-client";
import { couriersList } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { useToast } from "@/components/Toast";
import { Modal } from "@/components/Modal";
import { Field, TextField } from "@/components/Field";
import { Select } from "@/components/Select";
import { Textarea } from "@/components/Textarea";
import { useManualCancelPrompt } from "@/pages/shipping/useManualCancelPrompt";
import { usePermission } from "@/lib/usePermission";
import { useOrderLabels } from "../orderLabels";
import { useOrderErrorMessage } from "../orderErrors";
import { canCancelOrder } from "./OrderActions";

const STRINGS = {
  en: {
    button: "Change status",
    title: "Change the status of {number}",
    current: "Now: {stage}",
    moveTo: "Move to",
    reopen: "Reopen the order",
    reopenTitle: "Reopen {number}",
    reason: "Reason",
    reasonOptional: "Reason (optional)",
    reasonRequired: "Enter a reason for the cancellation.",
    reasonHint: "Saved in the order's status history.",
    followUp: "What happened?",
    followUp_unreachable: "No answer",
    followUp_postponed: "Customer asked to postpone",
    courier: "Courier name",
    courierHint: "This order has no shipment yet, so one is recorded for it.",
    courierPlaceholder: "Own delivery",
    courierPick: "Courier",
    courierNone: "— Choose a courier —",
    waybill: "Tracking number (optional)",
    note_cancelled: "Releases the reserved stock. Refunding a paid order is a separate step.",
    note_reopen: "Takes the stock again and, for cash on delivery, puts the order back in the confirmation queue.",
    note_stock_again: "Takes the order's stock again.",
    note_ready_to_ship: "Marks the order as confirmed with the customer.",
    note_parcel_back: "The shipment recorded for this order is cancelled, and the order stands as not shipped.",
    note_delivered: "Marks the parcel as delivered to the customer.",
    note_returned: "Marks the parcel as returned. Stock comes back only when you restock the return.",
    cancel: "Cancel",
    save: "Change status",
    saving: "Saving…",
    done: "Status changed to “{stage}”.",
  },
  ar: {
    button: "تغيير الحالة",
    title: "تغيير حالة {number}",
    current: "الحالة الآن: {stage}",
    moveTo: "انقل إلى",
    reopen: "إعادة فتح الطلب",
    reopenTitle: "إعادة فتح {number}",
    reason: "السبب",
    reasonOptional: "السبب (اختياري)",
    reasonRequired: "اكتب سبب الإلغاء.",
    reasonHint: "يُحفظ في سجل حالات الطلب.",
    followUp: "ماذا حدث؟",
    followUp_unreachable: "لم يرد",
    followUp_postponed: "العميل طلب التأجيل",
    courier: "اسم شركة الشحن أو المندوب",
    courierHint: "هذا الطلب ليس له شحنة بعد، وسيتم تسجيل شحنة له.",
    courierPlaceholder: "توصيل خاص",
    courierPick: "المندوب",
    courierNone: "— اختر المندوب —",
    waybill: "رقم التتبع (اختياري)",
    note_cancelled: "يحرر المخزون المحجوز. استرداد قيمة طلب مدفوع خطوة منفصلة.",
    note_reopen: "يحجز المخزون من جديد، وطلب الدفع عند الاستلام يرجع لقائمة التأكيد.",
    note_stock_again: "يحجز مخزون الطلب من جديد.",
    note_ready_to_ship: "يسجّل أن الطلب تم تأكيده مع العميل.",
    note_parcel_back: "الشحنة المسجّلة لهذا الطلب تُلغى، ويرجع الطلب كأنه لم يُشحن.",
    note_delivered: "يسجّل أن الطرد تم تسليمه للعميل.",
    note_returned: "يسجّل أن الطرد رجع. المخزون لا يرجع إلا عند إعادة تخزين المرتجع.",
    cancel: "إلغاء",
    save: "تغيير الحالة",
    saving: "جارٍ الحفظ…",
    done: "تم تغيير الحالة إلى «{stage}».",
  },
} satisfies Messages;

const SHIPPING_STAGES: OrderStage[] = ["shipped", "out_for_delivery", "delivered"];
/** The stages an order has with a parcel out or back. */
const PARCEL_STAGES: OrderStage[] = [...SHIPPING_STAGES, "delivery_failed", "returned"];

interface Props {
  order: Order;
  onChanged: () => void;
}

/**
 * The order page's status button: opens only the moves the server allows from
 * the order's current stage (`nextStages`), asks for what that move needs —
 * a reason, the follow-up kind, a courier name — and sends it.
 */
export function StatusChanger({ order, onChanged }: Props) {
  const t = useT(STRINGS);
  const [open, setOpen] = useState(false);
  const canManage = usePermission("orders.manage");
  // Cancelling has its own button on this page, which also refunds and tells the customer.
  const next = ordersNextStages(order).filter((stage) => stage !== "cancelled" || !canCancelOrder(order));
  if (!canManage || !order.stage || next.length === 0) return null;
  const reopenOnly = order.stage === "cancelled" && next.length === 1;

  return (
    <>
      <Button variant="outline" size="sm" className="min-h-11" onClick={() => setOpen(true)}>
        {reopenOnly ? t.reopen : t.button}
      </Button>
      {open && (
        <StatusDialog
          order={order}
          next={next}
          onClose={() => setOpen(false)}
          onDone={() => {
            setOpen(false);
            onChanged();
          }}
        />
      )}
    </>
  );
}

const LOADER_STRINGS = {
  en: {
    loading: "Loading the order…",
    loadFailed: "Couldn't load this order. Try again.",
    noMoves: "This order's status can't be changed by hand from where it is now ({stage}).",
    close: "Close",
  },
  ar: {
    loading: "جارٍ تحميل الطلب…",
    loadFailed: "تعذّر تحميل الطلب. حاول مرة أخرى.",
    noMoves: "لا يمكن تغيير حالة هذا الطلب يدويًا من حالته الحالية ({stage}).",
    close: "إغلاق",
  },
} satisfies Messages;

/**
 * "Change status" for one order from the orders list (its row or card menu).
 * The list's rows carry no `nextStages`, so the order is read first and the
 * order page's own dialog opens with only the moves the server allows from
 * its current stage — the bulk dialog offers every stage and most of them
 * were refused (409 INVALID_STATUS_TRANSITION).
 */
export function OrderStatusDialog({
  orderId,
  orderNumber,
  onClose,
  onChanged,
}: {
  orderId: string;
  orderNumber: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const workspaceId = useWorkspaceId();
  const t = useT(LOADER_STRINGS);
  const st = useT(STRINGS);
  const labels = useOrderLabels();
  const order = useAsync(() => apiClient.getOrder(workspaceId, orderId), [workspaceId, orderId]);
  const next = order.data ? ordersNextStages(order.data) : [];

  if (order.data && order.data.stage && next.length > 0) {
    return (
      <StatusDialog
        order={order.data}
        next={next}
        onClose={onClose}
        onDone={() => {
          onClose();
          onChanged();
        }}
      />
    );
  }

  const message = order.loading
    ? t.loading
    : order.error || !order.data
      ? t.loadFailed
      : fmt(t.noMoves, { stage: order.data.stage ? labels.stage(order.data.stage) : "—" });

  return (
    <Modal open onClose={onClose} title={fmt(st.title, { number: orderNumber })}>
      <div className="space-y-4">
        {!order.loading && (order.error || !order.data) ? (
          <Alert variant="danger" role="alert">
            {message}
          </Alert>
        ) : (
          <p className="text-sm text-ink-soft" role="status">
            {message}
          </p>
        )}
        <div className="flex justify-end">
          <Button type="button" variant="outline" className="min-h-11" onClick={onClose}>
            {t.close}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function StatusDialog({
  order,
  next,
  onClose,
  onDone,
}: {
  order: Order;
  next: OrderStage[];
  onClose: () => void;
  onDone: () => void;
}) {
  const workspaceId = useWorkspaceId();
  const t = useT(STRINGS);
  const labels = useOrderLabels();
  const toast = useToast();
  const errorMessage = useOrderErrorMessage();
  const manualCancelPrompt = useManualCancelPrompt();

  const [target, setTarget] = useState<OrderStage>(next[0]);
  const [reason, setReason] = useState("");
  const [followUp, setFollowUp] = useState<"unreachable" | "postponed">("unreachable");
  const [courier, setCourier] = useState("");
  // The store's own couriers (Shipping → Your couriers): picked from a list when there are any.
  const couriers = useAsync(() => couriersList(apiClient, workspaceId), [workspaceId]);
  const activeCouriers = (couriers.data ?? []).filter((c) => c.active);
  const [courierId, setCourierId] = useState("");
  const [waybill, setWaybill] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancelled = order.stage === "cancelled";
  // One way back: the dialog is "Reopen the order". An order no shipping company holds may go to any status.
  const reopening = cancelled && next.length === 1;
  const takesParcelBack = PARCEL_STAGES.includes(order.stage as OrderStage) && !PARCEL_STAGES.includes(target);
  const hasLiveShipment = (order.shipments ?? []).some((s) => s.status !== "cancelled" && s.status !== "returned");
  const isPickup = order.deliveryMethod === "pickup";
  const needsCourier = SHIPPING_STAGES.includes(target) && !hasLiveShipment && !isPickup;
  // A store courier can also take over a live own-delivery parcel when it goes out.
  const offersCourierList = activeCouriers.length > 0 && !isPickup && (needsCourier || target === "out_for_delivery");
  const reasonRequired = target === "cancelled";

  const note = cancelled
    ? reopening || target === "pending_confirmation"
      ? t.note_reopen
      : t.note_stock_again
    : target === "cancelled"
      ? t.note_cancelled
      : takesParcelBack
        ? t.note_parcel_back
        : target === "ready_to_ship"
          ? t.note_ready_to_ship
          : target === "delivered"
            ? t.note_delivered
            : target === "returned"
              ? t.note_returned
              : null;

  function payload(acknowledgeManualCancel: boolean): OrderStatusChangePayload {
    return {
      status: target,
      reason: reason.trim() || undefined,
      ...(target === "needs_follow_up" ? { followUp } : {}),
      ...(offersCourierList && courierId ? { courierId } : needsCourier && courier.trim() ? { carrierCode: courier.trim() } : {}),
      ...(needsCourier && waybill.trim() ? { waybillNumber: waybill.trim() } : {}),
      ...(acknowledgeManualCancel ? { acknowledgeManualCancel: true } : {}),
    };
  }

  async function send(acknowledgeManualCancel: boolean) {
    const updated = await ordersChangeStatus(apiClient, workspaceId, order.id, payload(acknowledgeManualCancel));
    toast.success(fmt(t.done, { stage: labels.stage(updated.stage ?? target) }));
    onDone();
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (reasonRequired && !reason.trim()) {
      setError(t.reasonRequired);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await send(false);
    } catch (err) {
      // A courier without a cancel API: the merchant cancels the booking in
      // the courier's dashboard, confirms, and the same change is sent again.
      const offered = manualCancelPrompt.offer(err, async () => {
        try {
          await send(true);
        } catch (retryErr) {
          throw retryErr instanceof ApiError ? new Error(errorMessage(retryErr)) : retryErr;
        }
      });
      if (!offered) setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Modal
        open={!manualCancelPrompt.isOpen}
        onClose={saving ? () => undefined : onClose}
        title={fmt(reopening ? t.reopenTitle : t.title, { number: order.orderNumber })}
        description={order.stage ? fmt(t.current, { stage: labels.stage(order.stage) }) : undefined}
      >
        <form onSubmit={submit} className="space-y-4" noValidate>
          {error && (
            <Alert variant="danger" role="alert">
              {error}
            </Alert>
          )}

          {next.length === 1 ? (
            !reopening && (
              <p className="text-sm text-ink-soft">
                {t.moveTo} <span className="font-semibold text-ink">{labels.stage(next[0])}</span>
              </p>
            )
          ) : (
            <Field label={t.moveTo}>
              {({ id }) => (
                <Select id={id} value={target} onChange={(e) => setTarget(e.target.value as OrderStage)} className="h-11">
                  {next.map((stage) => (
                    <option key={stage} value={stage}>
                      {reopening ? t.reopen : labels.stage(stage)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}

          {target === "needs_follow_up" && (
            <Field label={t.followUp}>
              {({ id }) => (
                <Select
                  id={id}
                  value={followUp}
                  onChange={(e) => setFollowUp(e.target.value as "unreachable" | "postponed")}
                  className="h-11"
                >
                  <option value="unreachable">{t.followUp_unreachable}</option>
                  <option value="postponed">{t.followUp_postponed}</option>
                </Select>
              )}
            </Field>
          )}

          {offersCourierList && !needsCourier && (
            <Field label={t.courierPick}>
              {({ id }) => (
                <Select id={id} value={courierId} onChange={(e) => setCourierId(e.target.value)} className="h-11">
                  <option value="">{t.courierNone}</option>
                  {activeCouriers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}

          {needsCourier && (
            <div className="grid gap-4 sm:grid-cols-2">
              {offersCourierList ? (
                <Field label={t.courierPick} hint={t.courierHint}>
                  {({ id }) => (
                    <Select id={id} value={courierId} onChange={(e) => setCourierId(e.target.value)} className="h-11">
                      <option value="">{t.courierNone}</option>
                      {activeCouriers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
              ) : (
                <TextField
                  label={t.courier}
                  hint={t.courierHint}
                  value={courier}
                  maxLength={100}
                  placeholder={t.courierPlaceholder}
                  onChange={(e) => setCourier(e.target.value)}
                />
              )}
              <TextField
                label={t.waybill}
                value={waybill}
                maxLength={100}
                dir="ltr"
                onChange={(e) => setWaybill(e.target.value)}
              />
            </div>
          )}

          <Field label={reasonRequired ? t.reason : t.reasonOptional} required={reasonRequired} hint={t.reasonHint}>
            {({ id }) => (
              <Textarea id={id} rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
            )}
          </Field>

          {note && <p className="text-sm text-ink-soft">{note}</p>}

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" className="min-h-11" onClick={onClose} disabled={saving}>
              {t.cancel}
            </Button>
            <Button
              type="submit"
              variant={target === "cancelled" ? "danger" : "default"}
              className="min-h-11"
              disabled={saving}
            >
              {saving ? t.saving : reopening ? t.reopen : t.save}
            </Button>
          </div>
        </form>
      </Modal>
      {manualCancelPrompt.dialog}
    </>
  );
}
