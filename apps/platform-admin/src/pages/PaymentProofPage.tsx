import { useState } from "react";
import { useParams } from "react-router-dom";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Alert, Button, cn } from "@store-builder/ui";
import type { AdminPaymentProofReview } from "@store-builder/api-client";
import { CanLink } from "@/components/Can";
import { PageHeader } from "@/components/PageHeader";
import { P } from "@/lib/permissions";
import { DataState } from "@/components/DataState";
import { Panel, Mono } from "@/components/Panel";
import { Status } from "@/components/StatusBadge";
import { TextAreaField, TextField } from "@/components/forms";
import { useToast } from "@/components/Toast";
import { useAsync } from "@/lib/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { formatDate, formatDateTime, formatMinorMoneyExact, minorUnitDigits } from "@/lib/format";
import * as adminApi from "@/lib/adminApi";
import { proofStatusLabel } from "@/lib/paymentProofs";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { getActiveLocale } from "@/i18n/activeLocale";

const STRINGS = {
  en: {
    blockPaid: "This invoice is already paid some other way. Reject this proof with a note; if the money arrived, refund it by hand.",
    blockRepriced: "The invoice was re-priced after this proof was sent. Reject it with a note.",
    title: "Transfer proof",
    list: "Transfer proofs",
    whatItPays: "What it pays",
    store: "Store",
    deletedStore: "Deleted store",
    for: "For",
    invoiceOf: "Subscription invoice",
    topup: "Balance top-up",
    balanceNow: "Balance now",
    invoice: "Invoice",
    due: "Due",
    paid: "Paid",
    failed: "Failed",
    asked: "Amount asked",
    method: "Method",
    sentTo: "Sent to",
    sentFrom: "Sent from",
    sentAt: "Sent at",
    by: "By",
    status: "Status",
    review: "Review",
    received: "Amount received",
    noteTo: "Note to the merchant",
    at: "At",
    screenshot: "Screenshot",
    linkUntil: "The link works until {time}.",
    newLink: "New link",
    imageAlt: "Transfer screenshot sent by {store}",
    theStore: "the store",
    approvedTopup: "Approved. The store's balance is credited.",
    approvedInvoice: "Approved. The invoice is paid.",
    rejected: "Rejected. The merchant sees your note.",
    decide: "Decide",
    checkFirst: "Before approving, open your {method} app and check that {amount} arrived from",
    proves: ". A screenshot alone proves nothing.",
    receivedIn: "Amount received ({currency})",
    sawArrive: "What you saw arrive, not what the merchant says.",
    askedShort: "Asked",
    receivedShort: "Received",
    exact: "An invoice is settled only by exactly its amount. Reject this proof with a note instead.",
    onlyReceived: "This is not what the merchant asked for. The balance goes up by the amount received only, {amount}.",
    approving: "Approving…",
    yes: "Yes, {amount} arrived — approve",
    back: "Back",
    approve: "Approve…",
    reasonLabel: "Reason for rejecting (the merchant reads it)",
    rejecting: "Rejecting…",
    reject: "Reject",
  },
  ar: {
    blockPaid: "هذه الفاتورة مدفوعة بطريقة أخرى. ارفض هذا الإثبات مع ملاحظة؛ وإن وصل المبلغ فأعده يدويًا.",
    blockRepriced: "تغيّر سعر الفاتورة بعد إرسال هذا الإثبات. ارفضه مع ملاحظة.",
    title: "إثبات تحويل",
    list: "إثباتات التحويل",
    whatItPays: "ما الذي يدفعه",
    store: "المتجر",
    deletedStore: "متجر محذوف",
    for: "لأجل",
    invoiceOf: "فاتورة اشتراك",
    topup: "شحن رصيد",
    balanceNow: "الرصيد الآن",
    invoice: "الفاتورة",
    due: "مستحقة",
    paid: "مدفوعة",
    failed: "فشلت",
    asked: "المبلغ المطلوب",
    method: "الطريقة",
    sentTo: "أُرسل إلى",
    sentFrom: "أُرسل من",
    sentAt: "وقت الإرسال",
    by: "بواسطة",
    status: "الحالة",
    review: "المراجعة",
    received: "المبلغ المستلم",
    noteTo: "ملاحظة للتاجر",
    at: "في",
    screenshot: "صورة التحويل",
    linkUntil: "يعمل الرابط حتى {time}.",
    newLink: "رابط جديد",
    imageAlt: "صورة التحويل المرسلة من {store}",
    theStore: "المتجر",
    approvedTopup: "تمت الموافقة. أُضيف المبلغ إلى رصيد المتجر.",
    approvedInvoice: "تمت الموافقة. الفاتورة مدفوعة.",
    rejected: "تم الرفض. يرى التاجر ملاحظتك.",
    decide: "القرار",
    checkFirst: "قبل الموافقة، افتح تطبيق {method} وتأكد من وصول {amount} من",
    proves: ". الصورة وحدها لا تثبت شيئًا.",
    receivedIn: "المبلغ المستلم ({currency})",
    sawArrive: "ما رأيته يصل، لا ما يقوله التاجر.",
    askedShort: "المطلوب",
    receivedShort: "المستلم",
    exact: "لا تُسدَّد الفاتورة إلا بمبلغها بالضبط. ارفض هذا الإثبات مع ملاحظة.",
    onlyReceived: "هذا ليس ما طلبه التاجر. يزيد الرصيد بالمبلغ المستلم فقط، {amount}.",
    approving: "جارٍ الموافقة…",
    yes: "نعم، وصل {amount}، وافق",
    back: "رجوع",
    approve: "موافقة…",
    reasonLabel: "سبب الرفض (يقرؤه التاجر)",
    rejecting: "جارٍ الرفض…",
    reject: "رفض",
  },
} satisfies Messages;

const BLOCKER_TEXT: Record<string, "blockPaid" | "blockRepriced"> = {
  CHARGE_ALREADY_PAID: "blockPaid",
  CHARGE_REPRICED: "blockRepriced",
};

/**
 * One transfer proof: the store, what it pays, where the money was sent and
 * from which number, and the screenshot behind a five-minute signed link.
 * Approving takes the amount that arrived; an invoice is settled only by
 * exactly its amount. Rejecting needs a note, which the merchant reads.
 */
export function PaymentProofPage() {
  const tx = useT(STRINGS);
  const { id = "" } = useParams();
  const { data, loading, error, refresh, setData } = useAsync(() => adminApi.getPaymentProof(id), [id]);

  return (
    <div>
      <PageHeader title={tx.title} back={{ to: "/payment-proofs", label: tx.list }} />
      <DataState loading={loading && !data} error={error} onRetry={() => void refresh()}>
        {data && <Review review={data} onChange={setData} onReloadImage={() => void refresh({ silent: true })} />}
      </DataState>
    </div>
  );
}

function Review({
  review,
  onChange,
  onReloadImage,
}: {
  review: AdminPaymentProofReview;
  onChange: (next: AdminPaymentProofReview) => void;
  onReloadImage: () => void;
}) {
  const tx = useT(STRINGS);
  const { proof, invoice, image, approvalBlockers } = review;
  const pending = proof.status === "pending";
  const methodName = (getActiveLocale() === "ar" ? proof.method.labelAr : null) ?? proof.method.labelEn ?? proof.method.code;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Panel title={tx.whatItPays}>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <Item label={tx.store}>
              <CanLink permission={P.WORKSPACES_VIEW} to={`/workspaces/${proof.workspace.id}`} className="font-medium text-ink hover:text-primary">
                {proof.workspace.name ?? tx.deletedStore}
              </CanLink>
            </Item>
            <Item label={tx.for}>{proof.purpose === "invoice" ? tx.invoiceOf : tx.topup}</Item>
            {review.wallet && <Item label={tx.balanceNow}>{formatMinorMoneyExact(review.wallet.balance, review.wallet.currency)}</Item>}
            {invoice && (
              <Item label={tx.invoice}>
                {formatMinorMoneyExact(invoice.amountDue, invoice.currency)} · {formatDate(invoice.periodStart)} – {formatDate(invoice.periodEnd)}
                <span className="block">
                  <Status value={invoice.status === "paid" ? "active" : invoice.status} label={invoice.status === "pending" ? tx.due : invoice.status === "paid" ? tx.paid : tx.failed} />
                </span>
              </Item>
            )}
            <Item label={tx.asked}>
              <span className="tabular text-base font-semibold text-ink">{formatMinorMoneyExact(proof.requestedAmount, proof.currency)}</span>
            </Item>
            <Item label={tx.method}>{methodName}</Item>
            <Item label={tx.sentTo}>
              <Mono>
                <span dir="ltr">{proof.receivingNumber}</span>
              </Mono>
            </Item>
            <Item label={tx.sentFrom}>
              <Mono>
                <span dir="ltr">{proof.senderPhone}</span>
              </Mono>
            </Item>
            <Item label={tx.sentAt}>{formatDateTime(proof.createdAt)}</Item>
            {proof.submittedBy && (
              <Item label={tx.by}>
                {proof.submittedBy.fullName} <span className="text-ink-soft">({proof.submittedBy.email})</span>
              </Item>
            )}
            <Item label={tx.status}>
              <Status value={proof.status === "approved" ? "active" : proof.status === "rejected" ? "failed" : "pending"} label={proofStatusLabel(proof.status)} />
            </Item>
          </dl>
        </Panel>

        {pending ? (
          <Decide review={review} onChange={onChange} blockers={approvalBlockers} methodName={methodName} />
        ) : (
          <Panel title={tx.review}>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {proof.receivedAmount != null && <Item label={tx.received}>{formatMinorMoneyExact(proof.receivedAmount, proof.currency)}</Item>}
              {proof.reviewNote && <Item label={tx.noteTo}>{proof.reviewNote}</Item>}
              <Item label={tx.by}>{proof.reviewedBy?.fullName ?? "—"}</Item>
              <Item label={tx.at}>{formatDateTime(proof.reviewedAt)}</Item>
            </dl>
          </Panel>
        )}
      </div>

      <Panel
        title={tx.screenshot}
        description={fmt(tx.linkUntil, { time: formatDateTime(image.expiresAt) })}
        actions={
          <Button size="sm" variant="outline" onClick={onReloadImage}>
            <RefreshCw /> {tx.newLink}
          </Button>
        }
      >
        <a href={image.url} target="_blank" rel="noreferrer noopener" className="block">
          <img src={image.url} alt={fmt(tx.imageAlt, { store: proof.workspace.name ?? tx.theStore })} className="max-h-[70vh] w-full rounded-md border border-line object-contain" />
        </a>
      </Panel>
    </div>
  );
}

function Decide({
  review,
  onChange,
  blockers,
  methodName,
}: {
  review: AdminPaymentProofReview;
  onChange: (next: AdminPaymentProofReview) => void;
  blockers: string[];
  methodName: string;
}) {
  const tx = useT(STRINGS);
  const { proof } = review;
  const toast = useToast();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const digits = minorUnitDigits(proof.currency);
  const parsed = Number(amount);
  const received = amount.trim() && Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 10 ** digits) : null;
  const differs = received != null && received !== proof.requestedAmount;
  // An invoice is settled only by exactly its amount.
  const approvable =
    received != null && (proof.purpose === "topup" ? received > 0 : true) && blockers.length === 0 && !(differs && proof.purpose === "invoice");

  async function approve() {
    if (received == null) return;
    setBusy("approve");
    setError(null);
    try {
      onChange(await adminApi.approvePaymentProof(proof.id, received));
      toast.success(proof.purpose === "topup" ? tx.approvedTopup : tx.approvedInvoice);
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(null);
    }
  }

  async function reject() {
    setBusy("reject");
    setError(null);
    try {
      onChange(await adminApi.rejectPaymentProof(proof.id, note.trim()));
      toast.success(tx.rejected);
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(null);
    }
  }

  return (
    <Panel title={tx.decide}>
      <div className="space-y-4">
        <div role="alert" className="flex gap-2 rounded-md border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          <span>
            {fmt(tx.checkFirst, { method: methodName, amount: formatMinorMoneyExact(proof.requestedAmount, proof.currency) })}{" "}
            <span dir="ltr" className="font-mono">
              {proof.senderPhone}
            </span>
            {tx.proves}
          </span>
        </div>
        {blockers.map((code) => (
          <Alert key={code} variant="danger">
            {BLOCKER_TEXT[code] ? tx[BLOCKER_TEXT[code]] : code}
          </Alert>
        ))}

        <div className="space-y-2">
          <TextField
            label={fmt(tx.receivedIn, { currency: proof.currency })}
            inputMode="decimal"
            dir="ltr"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setChecking(false);
            }}
            hint={tx.sawArrive}
          />
          {received != null && (
            <div className={cn("grid grid-cols-2 gap-2 rounded-md border px-3 py-2 text-sm", differs ? "border-danger/40 bg-danger-soft" : "border-line")}>
              <div>
                <p className="text-xs text-ink-soft">{tx.askedShort}</p>
                <p className="tabular font-semibold text-ink">{formatMinorMoneyExact(proof.requestedAmount, proof.currency)}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">{tx.receivedShort}</p>
                <p className="tabular font-semibold text-ink">{formatMinorMoneyExact(received, proof.currency)}</p>
              </div>
              {differs && proof.purpose === "invoice" && (
                <p className="col-span-2 text-xs font-medium text-danger">
                  {tx.exact}
                </p>
              )}
              {differs && proof.purpose === "topup" && (
                <p className="col-span-2 text-xs font-medium text-danger">
                  {fmt(tx.onlyReceived, { amount: formatMinorMoneyExact(received ?? 0, proof.currency) })}
                </p>
              )}
            </div>
          )}
          {checking ? (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void approve()} disabled={!approvable || busy !== null}>
                {busy === "approve" ? tx.approving : fmt(tx.yes, { amount: formatMinorMoneyExact(received ?? 0, proof.currency) })}
              </Button>
              <Button variant="outline" onClick={() => setChecking(false)} disabled={busy !== null}>
                {tx.back}
              </Button>
            </div>
          ) : (
            <Button onClick={() => setChecking(true)} disabled={!approvable || busy !== null}>
              {tx.approve}
            </Button>
          )}
        </div>

        <div className="space-y-2 border-t border-line pt-4">
          <TextAreaField
            label={tx.reasonLabel}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={1000}
            rows={3}
          />
          <Button variant="destructive" onClick={() => void reject()} disabled={note.trim().length < 3 || busy !== null}>
            {busy === "reject" ? tx.rejecting : tx.reject}
          </Button>
        </div>
        {error && <Alert variant="danger">{error}</Alert>}
      </div>
    </Panel>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-ink-soft">{label}</dt>
      <dd className="mt-0.5 text-ink">{children}</dd>
    </div>
  );
}
