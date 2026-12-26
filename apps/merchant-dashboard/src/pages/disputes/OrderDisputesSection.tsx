import { useState } from "react";
import { Alert, Button, Card, CardContent } from "@store-builder/ui";
import { paymentDisputesList, type Order, type PaymentDispute } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useErrorMessage } from "@/lib/errorMessages";
import { isFeatureOff } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions";
import { formatDate, formatMoney } from "@/lib/format";
import { providerName } from "@/lib/providers";
import { fmt, useT } from "@/i18n/LocaleContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useToast } from "@/components/Toast";
import { StatusBadge } from "@/components/StatusBadge";
import { EditDisputeDialog, RecordDisputeDialog } from "./DisputeDialogs";
import { RespondBy } from "./RespondBy";
import { DISPUTE_STRINGS, STATUS_TONE, reasonText, statusText } from "./disputeStrings";

// Paid through a gateway: the payments a bank can take back. Cash, and a transfer
// the merchant checked by hand, are not.
const ONLINE = new Set(["card", "wallet", "valu", "kiosk"]);

/**
 * The order page's disputes (STORE_FEATURES payment_disputes): each one with its
 * status and the deadline to respond, and "Record a dispute" for a role that
 * may (refunds.manage). Only on an order paid online, or one that has a dispute.
 */
export function OrderDisputesSection({ order, onChanged }: { order: Order; onChanged: () => void }) {
  const t = useT(DISPUTE_STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const { currentWorkspace } = useWorkspace();
  const canManage = hasPermission(currentWorkspace?.permissions, "refunds.manage");

  const disputes = useAsync(() => paymentDisputesList(apiClient, workspaceId, { orderId: order.id }), [workspaceId, order.id]);
  const [recording, setRecording] = useState(false);
  const [editing, setEditing] = useState<PaymentDispute | null>(null);

  const rows = disputes.data?.disputes ?? [];
  if (isFeatureOff(disputes.error) || (!ONLINE.has(order.paymentMethod) && rows.length === 0)) return null;

  // A new one goes on top, a saved one stays where it was.
  const replace = (saved: PaymentDispute) =>
    disputes.setData((prev) => {
      const page = prev ?? { disputes: [], nextBefore: null };
      const known = page.disputes.some((d) => d.id === saved.id);
      return { ...page, disputes: known ? page.disputes.map((d) => (d.id === saved.id ? saved : d)) : [saved, ...page.disputes] };
    });

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-ink">{t.sectionTitle}</h2>
          {canManage && (
            <Button variant="outline" className="min-h-11" onClick={() => setRecording(true)}>
              {t.record}
            </Button>
          )}
        </div>
        {disputes.error ? (
          <Alert variant="danger">{errorMessage(disputes.error)}</Alert>
        ) : rows.length === 0 ? (
          <p className="text-sm text-ink-soft">{disputes.loading ? "" : t.sectionEmpty}</p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((d) => (
              <li key={d.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink tabular-nums">{formatMoney(d.amount, d.currency)}</span>
                    <StatusBadge value={d.status} tone={STATUS_TONE[d.status]} text={statusText(t, d.status)} />
                  </div>
                  <p className="text-[13px] text-ink-soft">
                    {[reasonText(t, d.reason), providerName(d.providerCode), formatDate(d.openedAt)].join(" · ")}
                  </p>
                  {(d.status === "lost" || d.status === "accepted") && (
                    <p className="text-[13px] text-danger">{fmt(t.lostMoney, { amount: formatMoney(d.amount, d.currency) })}</p>
                  )}
                  {d.note && <p className="text-[13px] text-ink-soft">{d.note}</p>}
                </div>
                <div className="flex items-start gap-3">
                  <div className="text-sm">
                    <span className="block text-[13px] text-ink-soft">{t.colRespondBy}</span>
                    <RespondBy dispute={d} t={t} />
                  </div>
                  {canManage && (
                    <Button variant="outline" className="min-h-11" onClick={() => setEditing(d)}>
                      {t.status}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      {recording && (
        <RecordDisputeDialog
          order={order}
          onClose={() => setRecording(false)}
          onRecorded={(dispute) => {
            setRecording(false);
            replace(dispute);
            toast.success(t.recorded);
            // The timeline has a new line.
            onChanged();
          }}
        />
      )}
      {editing && (
        <EditDisputeDialog
          dispute={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null);
            replace(saved);
            toast.success(t.saved);
            onChanged();
          }}
        />
      )}
    </Card>
  );
}
