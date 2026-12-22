import type { PaymentDispute } from "@store-builder/api-client";
import { formatDate } from "@/lib/format";
import { dayOf, deadlineText, type DisputeStrings } from "./disputeStrings";

/** The deadline as it stays on the page: the day, and how far it is while the dispute is open. */
export function RespondBy({ dispute, t }: { dispute: PaymentDispute; t: DisputeStrings }) {
  if (!dispute.respondBy) return <span className="text-ink-soft">{t.noDeadline}</span>;
  const left = deadlineText(t, dispute);
  const late = left === t.overdue || left === t.dueToday;
  return (
    <span className="flex flex-col">
      <span className="tabular-nums">{formatDate(dayOf(dispute.respondBy).toISOString())}</span>
      {left && <span className={late ? "text-[13px] font-medium text-danger" : "text-[13px] text-ink-soft"}>{left}</span>}
    </span>
  );
}
