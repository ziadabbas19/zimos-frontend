import type { WalletRefundStatus } from "@store-builder/api-client";
import { getActiveLocale } from "../i18n/activeLocale.ts";

/** What the console may do with a refund request in each status (the API refuses the rest). */
export function refundActions(status: WalletRefundStatus): { approve: boolean; reject: boolean; markPaid: boolean } {
  return {
    approve: status === "requested",
    reject: status === "requested" || status === "approved",
    markPaid: status === "approved",
  };
}

/** How a status reads, and the badge it borrows (StatusBadge values, no new colours). */
export const REFUND_STATUS: Record<WalletRefundStatus, { label: string; badge: string }> = {
  requested: { label: "Waiting for review", badge: "pending" },
  approved: { label: "Approved: send it, then mark paid", badge: "trialing" },
  rejected: { label: "Rejected", badge: "rejected" },
  cancelled: { label: "Cancelled by the store", badge: "canceled" },
  paid: { label: "Paid out", badge: "active" },
};

const REFUND_STATUS_AR: Record<WalletRefundStatus, string> = {
  requested: "بانتظار المراجعة",
  approved: "تمت الموافقة: حوّل المبلغ ثم سجّل الدفع",
  rejected: "مرفوض",
  cancelled: "ألغاه المتجر",
  paid: "تم الدفع",
};

export const refundStatusLabel = (status: WalletRefundStatus) => (getActiveLocale() === "ar" ? REFUND_STATUS_AR : null)?.[status] ?? REFUND_STATUS[status].label;
