import { useState, type FormEvent } from "react";
import { Alert, Button, Input, ZLoader } from "@store-builder/ui";
import {
  PAYMENT_DISPUTE_REASONS,
  PAYMENT_DISPUTE_STATUSES,
  ApiError,
  paymentDisputeCreate,
  paymentDisputeUpdate,
  type Order,
  type Payment,
  type PaymentDispute,
  type PaymentDisputeReason,
  type PaymentDisputeStatus,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useErrorMessage } from "@/lib/errorMessages";
import { formatMoney, majorToMinor, minorToMajorInput } from "@/lib/format";
import { providerName } from "@/lib/providers";
import { fmt, useCommon, useT } from "@/i18n/LocaleContext";
import { Modal } from "@/components/Modal";
import { MoneyInput } from "@/components/MoneyInput";
import { Field } from "@/components/Field";
import { Select } from "@/components/Select";
import { Textarea } from "@/components/Textarea";
import { DISPUTE_STRINGS, reasonText, statusText } from "./disputeStrings";

// A payment that took money, as the server counts one it may record a dispute on.
const TOOK_MONEY = new Set(["captured", "refunded", "partially_refunded"]);
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

/**
 * Recording a dispute from the order page: the order's online payment it is
 * about (the last one that took money, or one picked from several), how much
 * the bank took back, why, and the gateway's deadline. An order with no online
 * payment recorded names its provider instead. The server checks the same
 * ceiling and refuses a second open dispute on the order.
 */
export function RecordDisputeDialog({ order, onClose, onRecorded }: { order: Order; onClose: () => void; onRecorded: (dispute: PaymentDispute) => void }) {
  const t = useT(DISPUTE_STRINGS);
  const common = useCommon();
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const money = (n: number | string) => formatMoney(n, order.currency);

  const timeline = useAsync(() => apiClient.getPaymentTimeline(workspaceId, order.id), [workspaceId, order.id]);
  const paid: Payment[] = (timeline.data?.attempts ?? []).filter((p) => p.method && TOOK_MONEY.has(p.status)).reverse();
  const [picked, setPicked] = useState<string | null>(null);
  const payment = paid.find((p) => p.id === picked) ?? paid[0];
  const max = payment ? Number(payment.amount) : Number(order.totalAmount);

  const [amount, setAmount] = useState<string | null>(null);
  const [reason, setReason] = useState<PaymentDisputeReason>("fraudulent");
  const [provider, setProvider] = useState("");
  const [openedAt, setOpenedAt] = useState(today());
  const [respondBy, setRespondBy] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Until it is typed, the amount is the whole payment.
  const typed = amount ?? minorToMajorInput(max);
  const minor = majorToMinor(typed);
  const valid = Number.isFinite(minor) && minor >= 1 && minor <= max && (Boolean(payment) || provider.trim() !== "");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!Number.isFinite(minor) || minor < 1 || minor > max) {
      setError(fmt(t.amountInvalid, { max: money(max) }));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const dispute = await paymentDisputeCreate(apiClient, workspaceId, {
        orderId: order.id,
        amount: minor,
        reason,
        ...(payment ? { paymentId: payment.id } : { providerCode: provider.trim() }),
        // The day it was opened, at the store's midnight is not known here: noon keeps it on that day everywhere.
        ...(openedAt && openedAt !== today() ? { openedAt: new Date(`${openedAt}T12:00:00`).toISOString() } : {}),
        ...(respondBy ? { respondBy } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      onRecorded(dispute);
    } catch (err) {
      setError(err instanceof ApiError && err.code === "DISPUTE_ALREADY_OPEN" ? t.alreadyOpen : errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={t.recordTitle} description={fmt(t.recordFor, { order: order.orderNumber })}>
      {timeline.loading && !timeline.data ? (
        <div className="flex min-h-24 items-center justify-center p-5">
          <ZLoader label={common.loading} />
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4 p-5">
          {paid.length > 1 && (
            <Field label={t.colProvider}>
              {({ id }) => (
                <Select id={id} value={payment?.id ?? ""} onChange={(e) => setPicked(e.target.value)} className="h-11">
                  {paid.map((p) => (
                    <option key={p.id} value={p.id}>
                      {`${providerName(p.providerCode)} · ${money(p.amount)}`}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
          {!payment && (
            <Field label={t.provider} hint={t.providerHint} required>
              {({ id, ...aria }) => <Input id={id} {...aria} value={provider} maxLength={50} onChange={(e) => setProvider(e.target.value)} className="h-11" />}
            </Field>
          )}
          <MoneyInput label={t.amount} value={typed} onChange={setAmount} currency={order.currency} hint={fmt(t.amountHint, { max: money(max) })} required />
          <Field label={t.reason} required>
            {({ id }) => (
              <Select id={id} value={reason} onChange={(e) => setReason(e.target.value as PaymentDisputeReason)} className="h-11">
                {PAYMENT_DISPUTE_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {reasonText(t, r)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.openedAt}>
              {({ id, ...aria }) => <Input id={id} {...aria} type="date" max={today()} value={openedAt} onChange={(e) => setOpenedAt(e.target.value)} className="h-11" />}
            </Field>
            <Field label={t.respondBy} hint={t.respondByHint}>
              {({ id, ...aria }) => <Input id={id} {...aria} type="date" value={respondBy} onChange={(e) => setRespondBy(e.target.value)} className="h-11" />}
            </Field>
          </div>
          <Field label={t.note}>
            {({ id }) => <Textarea id={id} value={note} maxLength={2000} placeholder={t.notePlaceholder} onChange={(e) => setNote(e.target.value)} />}
          </Field>
          {error && <Alert variant="danger">{error}</Alert>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" className="min-h-11" disabled={busy} onClick={onClose}>
              {common.cancel}
            </Button>
            <Button type="submit" className="min-h-11" disabled={busy || !valid}>
              {busy ? t.recording : t.record}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/** A dispute's status, deadline and note. Won, lost or accepted closes it; the server keeps every status it had. */
export function EditDisputeDialog({ dispute, onClose, onSaved }: { dispute: PaymentDispute; onClose: () => void; onSaved: (dispute: PaymentDispute) => void }) {
  const t = useT(DISPUTE_STRINGS);
  const common = useCommon();
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const [status, setStatus] = useState<PaymentDisputeStatus>(dispute.status);
  const [respondBy, setRespondBy] = useState(dispute.respondBy ?? "");
  const [note, setNote] = useState(dispute.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const body = {
      ...(status !== dispute.status ? { status } : {}),
      ...(respondBy !== (dispute.respondBy ?? "") ? { respondBy: respondBy || null } : {}),
      ...(note.trim() !== (dispute.note ?? "") ? { note: note.trim() || null } : {}),
    };
    if (Object.keys(body).length === 0) {
      onClose();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onSaved(await paymentDisputeUpdate(apiClient, workspaceId, dispute.id, body));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={fmt(t.editTitle, { order: dispute.orderNumber ?? "" })} description={`${formatMoney(dispute.amount, dispute.currency)} · ${reasonText(t, dispute.reason)}`}>
      <form onSubmit={submit} className="space-y-4 p-5">
        <Field label={t.status}>
          {({ id }) => (
            <Select id={id} value={status} onChange={(e) => setStatus(e.target.value as PaymentDisputeStatus)} className="h-11">
              {PAYMENT_DISPUTE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusText(t, s)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t.respondBy} hint={t.respondByHint}>
          {({ id, ...aria }) => <Input id={id} {...aria} type="date" value={respondBy} onChange={(e) => setRespondBy(e.target.value)} className="h-11" />}
        </Field>
        <Field label={t.note}>
          {({ id }) => <Textarea id={id} value={note} maxLength={2000} placeholder={t.notePlaceholder} onChange={(e) => setNote(e.target.value)} />}
        </Field>
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" className="min-h-11" disabled={busy} onClick={onClose}>
            {common.cancel}
          </Button>
          <Button type="submit" className="min-h-11" disabled={busy}>
            {busy ? t.saving : t.save}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
