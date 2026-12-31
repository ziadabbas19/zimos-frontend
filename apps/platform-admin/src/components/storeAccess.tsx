import { useState, type FormEvent } from "react";
import { Ban, PlayCircle } from "lucide-react";
import { Alert, Button } from "@store-builder/ui";
import type { AdminStoreAccess } from "@store-builder/api-client";
import { DataState } from "@/components/DataState";
import { DetailRow } from "@/components/Drawer";
import { Modal } from "@/components/Modal";
import { Panel } from "@/components/Panel";
import { Status, StatusBadge } from "@/components/StatusBadge";
import { TextAreaField } from "@/components/forms";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/lib/useAsync";
import { getErrorMessage } from "@/lib/errors";
import * as adminApi from "@/lib/adminApi";
import { billingPhase } from "@/lib/billing";
import { formatDate, formatDateTime, formatRelative } from "@/lib/format";
import { P } from "@/lib/permissions";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    title: "Store access",
    manual: "Manual suspension",
    state: "State",
    suspended: "Suspended",
    notSuspended: "Not suspended",
    since: "Since",
    reason: "Reason",
    billing: "Billing",
    lifecycle: "Lifecycle",
    subscription: "Subscription",
    periodEnds: "Period ends",
    restrictedFrom: "Restricted from",
    ifUnpaid: "{when} if unpaid",
    warnOnly: "Billing restrictions only warn on this server (BILLING_RESTRICTIONS=warn): an unpaid store is never restricted.",
    reactivate: "Reactivate store",
    suspend: "Suspend store",
    didSuspend: "Store suspended. Its storefront is now unavailable.",
    stillRestricted: "Suspension lifted. The store is still restricted by its unpaid subscription.",
    didReactivate: "Store reactivated.",
    serving: "Serving normally: the storefront is up and products and funnels can be created.",
    byHand: "suspended by hand",
    unpaid: "unpaid past its grace day",
    and: " and ",
    restricted: "Restricted — {why}. The storefront shows “currently unavailable” and new products and funnels can’t be created.",
    both: " Both have to be cleared before it serves again.",
    needReason: "A reason is required.",
    cancel: "Cancel",
    saving: "Saving…",
    suspendHelp:
      "The storefront shows “currently unavailable” on every page and the merchant can’t create products or funnels until the store is reactivated. Its subscription and billing are not touched, and paying does not lift a suspension. The merchant is told the store is suspended, not why.",
    reactivateHelp:
      "Lifts the manual suspension only. If the subscription is also unpaid past its grace day, the store stays restricted until it is paid.",
    reasonHint: "Kept in the audit log. Internal, never shown to the merchant.",
  },
  ar: {
    title: "وصول المتجر",
    manual: "الإيقاف اليدوي",
    state: "الحالة",
    suspended: "موقوف",
    notSuspended: "غير موقوف",
    since: "منذ",
    reason: "السبب",
    billing: "الفوترة",
    lifecycle: "المرحلة",
    subscription: "الاشتراك",
    periodEnds: "تنتهي الفترة",
    restrictedFrom: "يُقيَّد من",
    ifUnpaid: "{when} إن لم يُدفع",
    warnOnly: "قيود الفوترة على هذا الخادم تحذّر فقط (BILLING_RESTRICTIONS=warn): لا يُقيَّد متجر لم يدفع أبدًا.",
    reactivate: "إعادة تفعيل المتجر",
    suspend: "إيقاف المتجر",
    didSuspend: "تم إيقاف المتجر. واجهته غير متاحة الآن.",
    stillRestricted: "رُفع الإيقاف. ما زال المتجر مقيّدًا بسبب اشتراكه غير المدفوع.",
    didReactivate: "أُعيد تفعيل المتجر.",
    serving: "يعمل طبيعيًا: واجهة المتجر متاحة ويمكن إنشاء المنتجات ومسارات البيع.",
    byHand: "موقوف يدويًا",
    unpaid: "لم يُدفع بعد يوم السماح",
    and: " و",
    restricted: "مقيّد: {why}. تعرض واجهة المتجر أنه غير متاح حاليًا، ولا يمكن إنشاء منتجات أو مسارات بيع جديدة.",
    both: " يجب إنهاء السببين معًا ليعود المتجر للعمل.",
    needReason: "السبب مطلوب.",
    cancel: "إلغاء",
    saving: "جارٍ الحفظ…",
    suspendHelp:
      "تعرض واجهة المتجر في كل صفحة أنه غير متاح حاليًا، ولا يستطيع التاجر إنشاء منتجات أو مسارات بيع حتى يُعاد تفعيل المتجر. لا يتأثر اشتراكه ولا فوترته، والدفع لا يرفع الإيقاف. يُبلَّغ التاجر بأن المتجر موقوف، لا بالسبب.",
    reactivateHelp: "يرفع الإيقاف اليدوي فقط. إن كان الاشتراك أيضًا غير مدفوع بعد يوم السماح، يبقى المتجر مقيّدًا حتى يُدفع.",
    reasonHint: "يُحفظ في سجل التدقيق. داخلي ولا يظهر للتاجر أبدًا.",
  },
} satisfies Messages;

/**
 * A store's access, on its workspace page: the manual suspension and the
 * billing lifecycle side by side, because they are independent — either one
 * restricts the store (storefront unavailable, no new products or funnels),
 * reactivating lifts only the suspension, and paying lifts only billing.
 */
export function StoreAccessPanel({ workspaceId, onChanged }: { workspaceId: string; onChanged?: () => void }) {
  const tx = useT(STRINGS);
  const toast = useToast();
  const { can } = useAuth();
  const { data, loading, error, refresh, setData } = useAsync(() => adminApi.getStoreAccess(workspaceId), [workspaceId]);
  const [acting, setActing] = useState<"suspend" | "reactivate" | null>(null);

  return (
    <Panel title={tx.title}>
      <DataState loading={loading && !data} error={error} onRetry={() => void refresh()}>
        {data && (
          <div className="space-y-4">
            <Summary access={data} />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-1 text-xs font-semibold text-ink-soft">{tx.manual}</p>
                <dl>
                  <DetailRow label={tx.state}>
                    {data.suspension.suspended ? (
                      <StatusBadge tone="danger" dot>
                        {tx.suspended}
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone="success" dot>
                        {tx.notSuspended}
                      </StatusBadge>
                    )}
                  </DetailRow>
                  {data.suspension.suspended && (
                    <>
                      <DetailRow label={tx.since}>
                        <span title={formatDateTime(data.suspension.suspendedAt)}>{formatRelative(data.suspension.suspendedAt)}</span>
                        {data.suspension.suspendedBy && <span className="text-ink-soft"> · {data.suspension.suspendedBy.fullName}</span>}
                      </DetailRow>
                      <DetailRow label={tx.reason}>{data.suspension.suspensionReason}</DetailRow>
                    </>
                  )}
                </dl>
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold text-ink-soft">{tx.billing}</p>
                <dl>
                  <DetailRow label={tx.lifecycle}>
                    <StatusBadge tone={billingPhase(data.billing.phase).tone} dot>
                      {billingPhase(data.billing.phase).label}
                    </StatusBadge>
                  </DetailRow>
                  <DetailRow label={tx.subscription}>{data.billing.status ? <Status value={data.billing.status} /> : "—"}</DetailRow>
                  <DetailRow label={tx.periodEnds}>{formatDate(data.billing.periodEnd)}</DetailRow>
                  {data.billing.phase !== "ok" && data.billing.restrictsAt && (
                    <DetailRow label={tx.restrictedFrom}>{fmt(tx.ifUnpaid, { when: formatDateTime(data.billing.restrictsAt) })}</DetailRow>
                  )}
                </dl>
                {!data.billing.enforced && (
                  <p className="mt-2 text-xs text-ink-soft">
                    {tx.warnOnly}
                  </p>
                )}
              </div>
            </div>
            {can(P.WORKSPACES_MANAGE) && (
              <div className="flex justify-end">
                {data.suspension.suspended ? (
                  <Button variant="outline" onClick={() => setActing("reactivate")}>
                    <PlayCircle /> {tx.reactivate}
                  </Button>
                ) : (
                  <Button variant="destructive" onClick={() => setActing("suspend")}>
                    <Ban /> {tx.suspend}
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </DataState>

      {acting && (
        <SuspensionModal
          action={acting}
          onClose={() => setActing(null)}
          onDone={(access) => {
            setData(access);
            toast.success(
              acting === "suspend"
                ? tx.didSuspend
                : access.restricted
                  ? tx.stillRestricted
                  : tx.didReactivate
            );
            setActing(null);
            onChanged?.();
          }}
          workspaceId={workspaceId}
        />
      )}
    </Panel>
  );
}

function Summary({ access }: { access: AdminStoreAccess }) {
  const tx = useT(STRINGS);
  if (!access.restricted) {
    return <Alert>{tx.serving}</Alert>;
  }
  const why = access.reasons
    .map((r) => (r === "suspended" ? tx.byHand : tx.unpaid))
    .join(tx.and);
  return (
    <Alert variant="danger">
      {fmt(tx.restricted, { why })}
      {access.reasons.length > 1 && tx.both}
    </Alert>
  );
}

function SuspensionModal({
  action,
  workspaceId,
  onClose,
  onDone,
}: {
  action: "suspend" | "reactivate";
  workspaceId: string;
  onClose: () => void;
  onDone: (access: AdminStoreAccess) => void;
}) {
  const tx = useT(STRINGS);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const suspending = action === "suspend";

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!reason.trim()) {
      setError(tx.needReason);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onDone(
        suspending
          ? await adminApi.suspendWorkspace(workspaceId, reason.trim())
          : await adminApi.reactivateWorkspace(workspaceId, reason.trim())
      );
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={suspending ? tx.suspend : tx.reactivate}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button type="submit" form="suspension-form" variant={suspending ? "destructive" : "default"} disabled={busy || !reason.trim()}>
            {busy ? tx.saving : suspending ? tx.suspend : tx.reactivate}
          </Button>
        </>
      }
    >
      <form id="suspension-form" onSubmit={submit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}
        <Alert>
          {suspending
            ? tx.suspendHelp
            : tx.reactivateHelp}
        </Alert>
        <TextAreaField
          label={tx.reason}
          required
          autoFocus
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={2000}
          rows={3}
          hint={tx.reasonHint}
        />
      </form>
    </Modal>
  );
}
