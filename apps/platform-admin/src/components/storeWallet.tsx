import { useState, type FormEvent } from "react";
import { Alert, Button, TableBody, TableHeader, TableRow, cn } from "@store-builder/ui";
import type { WalletConsoleEntryResult, WalletLedgerEntry, WalletRefundBreakdown } from "@store-builder/api-client";
import { Panel, Table, Td, Th } from "@/components/Panel";
import { DataState } from "@/components/DataState";
import { Status } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import { TextField } from "@/components/forms";
import { useToast } from "@/components/Toast";
import { CanLink } from "@/components/Can";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/lib/useAsync";
import * as adminApi from "@/lib/adminApi";
import { getErrorMessage } from "@/lib/errors";
import { requestIdFor, settleRequest } from "@/lib/requestId";
import { P } from "@/lib/permissions";
import { formatDateTime, formatMinorMoneyExact } from "@/lib/format";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { getActiveLocale } from "@/i18n/activeLocale";

const STRINGS = {
  en: {
    topup: "Top-up",
    orderFee: "Order fee",
    feeBack: "Fee given back",
    feeAgain: "Fee charged again",
    freeGranted: "Free orders granted",
    byHand: "Correction by hand",
    gift: "Gift (not refundable)",
    refundHold: "Refund requested (held)",
    refundRelease: "Refund released",
    refundPaid: "Refund paid out",
    lateMove: "Late payment of a void plan move (not refundable)",
    freeOrder: "Free order",
    freeOrderBack: "Free order given back",
    ok: "OK",
    low: "Low",
    inOverdraft: "In overdraft",
    exhausted: "Exhausted: not selling",
    title: "Prepaid balance",
    off: "WALLET_ENABLED is off: no fee is charged and no top-up is taken.",
    help: "Pay per order: fees come from this balance.",
    grantFree: "Grant free orders",
    addCredit: "Add credit or correct",
    balance: "Balance",
    fee: "Fee per order",
    notOnFee: "Not on pay per order",
    ordersLeft: "Orders left",
    ordersLeftValue: "{n} ({before} before overdraft)",
    state: "State",
    freeOrders: "Free orders",
    freeOrdersValue: "{left} left · {used} used of {allowance} + {granted} granted",
    owed: "Owed",
    limit: " (limit {amount})",
    toppedUp: "Topped up in total",
    thisMonth: "This month (Cairo)",
    monthValue: "{fees} · orders: {n}",
    noMoves: "No movements yet.",
    when: "When",
    what: "What",
    orderProof: "Order / proof",
    amount: "Amount",
    after: "Balance after",
    proof: "Transfer proof",
    nFree: "{n} free",
    pageOf: "Page {page} of {pages}",
    previous: "Previous",
    next: "Next",
    paidTopups: "Paid top-ups (lifetime)",
    refundable: "Still refundable ({share} of each)",
    refundedSoFar: "Refunded so far",
    refundPending: "Refund pending",
    ceiling: "Ceiling ({share})",
    refunded: "Refunded",
    held: "Held",
    remaining: "Remaining",
    card: "Card",
    transfer: "Transfer",
    adjustTitle: "Add credit or correct the balance",
    grantHelp: "Used before the balance, after the plan's own free orders. Audited with the reason.",
    adjustHelp:
      "A gift only adds; a correction adds or takes (a minus sign takes). Neither is a top-up, so neither can be refunded. Audited with the reason.",
    already:
      "This was already written on {date}, with the reason “{reason}”. Nothing was added twice. If you meant another one, enter it again.",
    needReason: "Write the reason (at least 3 characters).",
    needCount: "Enter a whole number of orders, 1 to 1,000.",
    granted: "Free orders granted: {n}.",
    needGift: "Enter the gift in {currency}, more than 0, at most 20,000.",
    needAmount: "Enter an amount in {currency}, not 0, at most 20,000 either way.",
    giftAdded: "The gift was added.",
    corrected: "The balance was corrected.",
    whatIsIt: "What is it?",
    giftOption: "Gift: adds credit, never refundable",
    correctionOption: "Correction: adds or takes, never refundable",
    amountIn: "Amount ({currency})",
    reason: "Reason",
    tell: "Tell the store in its notifications",
    cancel: "Cancel",
    saving: "Saving…",
    grant: "Grant",
    save: "Save",
  },
  ar: {
    topup: "شحن رصيد",
    orderFee: "رسوم طلب",
    feeBack: "رسوم أُعيدت",
    feeAgain: "رسوم خُصمت مرة أخرى",
    freeGranted: "طلبات مجانية ممنوحة",
    byHand: "تصحيح يدوي",
    gift: "هدية (غير قابلة للاسترداد)",
    refundHold: "طلب استرداد (محجوز)",
    refundRelease: "أُلغي حجز الاسترداد",
    refundPaid: "تم دفع الاسترداد",
    lateMove: "دفعة متأخرة لتغيير خطة لاغٍ (غير قابلة للاسترداد)",
    freeOrder: "طلب مجاني",
    freeOrderBack: "طلب مجاني أُعيد",
    ok: "جيد",
    low: "منخفض",
    inOverdraft: "على المكشوف",
    exhausted: "نفد: المتجر لا يبيع",
    title: "الرصيد المدفوع مسبقًا",
    off: "المفتاح WALLET_ENABLED مغلق: لا تُخصم رسوم ولا يُستقبل شحن.",
    help: "الدفع لكل طلب: تُخصم الرسوم من هذا الرصيد.",
    grantFree: "منح طلبات مجانية",
    addCredit: "إضافة رصيد أو تصحيحه",
    balance: "الرصيد",
    fee: "الرسوم لكل طلب",
    notOnFee: "ليس على الدفع لكل طلب",
    ordersLeft: "الطلبات المتبقية",
    ordersLeftValue: "{n} ({before} قبل السحب على المكشوف)",
    state: "الحالة",
    freeOrders: "الطلبات المجانية",
    freeOrdersValue: "المتبقي {left} · استُخدم {used} من {allowance} + {granted} ممنوحة",
    owed: "المستحق",
    limit: " (الحد {amount})",
    toppedUp: "إجمالي الشحن",
    thisMonth: "هذا الشهر (بتوقيت القاهرة)",
    monthValue: "{fees} · عدد الطلبات: {n}",
    noMoves: "لا توجد حركات بعد.",
    when: "الوقت",
    what: "النوع",
    orderProof: "الطلب / الإثبات",
    amount: "المبلغ",
    after: "الرصيد بعدها",
    proof: "إثبات تحويل",
    nFree: "{n} مجاني",
    pageOf: "صفحة {page} من {pages}",
    previous: "السابق",
    next: "التالي",
    paidTopups: "الشحنات المدفوعة (منذ البداية)",
    refundable: "القابل للاسترداد ({share} من كل شحنة)",
    refundedSoFar: "المُسترد حتى الآن",
    refundPending: "استرداد قيد الانتظار",
    ceiling: "الحد الأقصى ({share})",
    refunded: "المُسترد",
    held: "المحجوز",
    remaining: "المتبقي",
    card: "بطاقة",
    transfer: "تحويل",
    adjustTitle: "إضافة رصيد أو تصحيح الرصيد",
    grantHelp: "تُستخدم قبل الرصيد وبعد الطلبات المجانية في الخطة نفسها. تُسجَّل مع السبب في سجل التدقيق.",
    adjustHelp:
      "الهدية تضيف فقط؛ والتصحيح يضيف أو يخصم (علامة الناقص تخصم). كلاهما ليس شحنًا، فلا يُسترد. يُسجَّل مع السبب في سجل التدقيق.",
    already: "سُجِّل هذا من قبل في {date} بالسبب \"{reason}\"، فلم يُضف شيء مرتين. إن كنت تقصد إضافة أخرى فأدخلها من جديد.",
    needReason: "اكتب السبب (3 أحرف على الأقل).",
    needCount: "أدخل عددًا صحيحًا من الطلبات، من 1 إلى 1,000.",
    granted: "تم منح طلبات مجانية: {n}.",
    needGift: "أدخل قيمة الهدية بعملة {currency}، أكثر من 0 وبحد أقصى 20,000.",
    needAmount: "أدخل مبلغًا بعملة {currency}، غير 0 وبحد أقصى 20,000 زيادة أو نقصًا.",
    giftAdded: "أُضيفت الهدية.",
    corrected: "تم تصحيح الرصيد.",
    whatIsIt: "ما نوعه؟",
    giftOption: "هدية: تضيف رصيدًا ولا تُسترد أبدًا",
    correctionOption: "تصحيح: يضيف أو يخصم ولا يُسترد أبدًا",
    amountIn: "المبلغ ({currency})",
    reason: "السبب",
    tell: "أبلغ المتجر في إشعاراته",
    cancel: "إلغاء",
    saving: "جارٍ الحفظ…",
    grant: "منح",
    save: "حفظ",
  },
} satisfies Messages;

const PAGE_SIZE = 10;

function typeLabels(): Record<string, string> {
  const tx = STRINGS[getActiveLocale()];
  return {
    topup: tx.topup,
    order_fee: tx.orderFee,
    order_fee_reversal: tx.feeBack,
    order_fee_recharge: tx.feeAgain,
    free_orders_grant: tx.freeGranted,
    adjustment: tx.byHand,
    gift: tx.gift,
    refund_hold: tx.refundHold,
    refund_release: tx.refundRelease,
    refund_paid: tx.refundPaid,
    move_payment_credit: tx.lateMove,
    order_confirm_fee: tx.orderFee,
  };
}

function entryLabel(e: WalletLedgerEntry): string {
  const tx = STRINGS[getActiveLocale()];
  const free = e.freeOrders ?? 0;
  if (free < 0 && e.type !== "free_orders_grant") return tx.freeOrder;
  if (free > 0 && e.type === "order_fee_reversal") return tx.freeOrderBack;
  return typeLabels()[e.type] ?? e.type;
}

function phases(): Record<string, { value: string; label: string }> {
  const tx = STRINGS[getActiveLocale()];
  return {
    ok: { value: "active", label: tx.ok },
    low: { value: "pending", label: tx.low },
    overdraft: { value: "past_due", label: tx.inOverdraft },
    exhausted: { value: "failed", label: tx.exhausted },
  };
}

/**
 * A store's prepaid balance (pay-per-order) and its ledger. The balance moves
 * through orders, approved top-ups (Transfer proofs) and, with a reason, the
 * console: free orders granted (subscriptions.manage) and a correction by
 * hand (payments.record), each written once however often it is sent.
 */
export function StoreWalletPanel({ workspaceId, onChanged }: { workspaceId: string; onChanged?: () => void }) {
  const tx = useT(STRINGS);
  const { can } = useAuth();
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<"grant" | "adjust" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { data, loading, error, refresh } = useAsync(() => adminApi.getWorkspaceWallet(workspaceId, { page, pageSize: PAGE_SIZE }), [workspaceId, page]);
  const w = data?.wallet;
  const entries = data?.ledger.entries ?? [];
  const pages = data ? Math.max(1, Math.ceil(data.ledger.total / PAGE_SIZE)) : 1;

  return (
    <Panel
      title={tx.title}
      description={w && !w.enabled ? tx.off : tx.help}
      className="mt-4"
      flush
      actions={
        w && w.enabled ? (
          <div className="flex flex-wrap gap-2">
            {can(P.SUBSCRIPTIONS_MANAGE) && (
              <Button size="sm" variant="outline" onClick={() => setDialog("grant")}>
                {tx.grantFree}
              </Button>
            )}
            {can(P.PAYMENTS_RECORD) && (
              <Button size="sm" variant="outline" onClick={() => setDialog("adjust")}>
                {tx.addCredit}
              </Button>
            )}
          </div>
        ) : undefined
      }
    >
      {notice && (
        <Alert role="status" className="mx-4 mb-3">
          {notice}
        </Alert>
      )}
      <DataState loading={loading && !data} error={error} onRetry={() => void refresh()}>
        {w && (
          <>
            <dl className="grid gap-4 px-4 py-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-ink-soft">{tx.balance}</dt>
                <dd className={cn("tabular text-lg font-semibold", w.balance < 0 ? "text-danger" : "text-ink")}>{formatMinorMoneyExact(w.balance, w.currency)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-soft">{tx.fee}</dt>
                <dd className="tabular text-ink">{w.onFeePlan && w.fee !== null ? formatMinorMoneyExact(w.fee, w.currency) : tx.notOnFee}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-soft">{tx.ordersLeft}</dt>
                <dd className="tabular text-ink">{w.onFeePlan ? fmt(tx.ordersLeftValue, { n: w.ordersLeft ?? 0, before: w.ordersBeforeOverdraft ?? 0 }) : "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-soft">{tx.state}</dt>
                <dd>{w.onFeePlan ? <Status value={phases()[w.phase].value} label={phases()[w.phase].label} /> : "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-soft">{tx.freeOrders}</dt>
                <dd className="tabular text-ink">
                  {w.freeOrders
                    ? fmt(tx.freeOrdersValue, { left: w.freeOrders.left, used: w.freeOrders.used, allowance: w.freeOrders.allowance, granted: w.freeOrders.granted })
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-soft">{tx.owed}</dt>
                <dd className={cn("tabular", (w.debt ?? 0) > 0 ? "text-danger" : "text-ink")}>
                  {formatMinorMoneyExact(w.debt ?? Math.max(0, -w.balance), w.currency)}
                  {w.policy === "debt_limit" ? fmt(tx.limit, { amount: formatMinorMoneyExact(w.overdraft, w.currency) }) : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-soft">{tx.toppedUp}</dt>
                <dd className="tabular text-ink">{formatMinorMoneyExact(w.totalToppedUp, w.currency)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-soft">{tx.thisMonth}</dt>
                <dd className="tabular text-ink">
                  {fmt(tx.monthValue, { fees: formatMinorMoneyExact(w.month.fees, w.currency), n: w.month.orders })}
                </dd>
              </div>
            </dl>
            {data?.refunds && <RefundRoom refunds={data.refunds} currency={w.currency} />}
            {entries.length === 0 ? (
              <p className="border-t border-line px-4 py-4 text-sm text-ink-soft">{tx.noMoves}</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <Th>{tx.when}</Th>
                    <Th>{tx.what}</Th>
                    <Th>{tx.orderProof}</Th>
                    <Th className="text-end">{tx.amount}</Th>
                    <Th className="text-end">{tx.after}</Th>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((e) => (
                    <TableRow key={e.id}>
                      <Td className="whitespace-nowrap text-sm">{formatDateTime(e.createdAt)}</Td>
                      <Td className="text-sm">
                        {entryLabel(e)}
                        {e.note && ["adjustment", "free_orders_grant", "gift", "refund_paid"].includes(e.type) && (
                          <span className="block text-xs text-ink-soft">{e.note}</span>
                        )}
                      </Td>
                      <Td className="text-sm">
                        {e.orderNumber ? (
                          <span className="font-mono">{e.orderNumber}</span>
                        ) : e.paymentProofId ? (
                          <CanLink permission={P.PAYMENTS_RECORD} to={`/payment-proofs/${e.paymentProofId}`} className="hover:text-primary">
                            {tx.proof}
                          </CanLink>
                        ) : (
                          "—"
                        )}
                      </Td>
                      <Td className={cn("tabular text-end text-sm", e.amount > 0 ? "text-success" : "text-ink")}>
                        {e.amount === 0 && (e.freeOrders ?? 0) !== 0 ? (
                          <span dir="ltr">
                            {fmt(tx.nFree, { n: `${(e.freeOrders ?? 0) > 0 ? "+" : ""}${e.freeOrders}` })}
                          </span>
                        ) : (
                          <span dir="ltr">
                            {e.amount > 0 ? "+" : ""}
                            {formatMinorMoneyExact(e.amount, e.currency)}
                          </span>
                        )}
                      </Td>
                      <Td className="tabular text-end text-sm">{formatMinorMoneyExact(e.balanceAfter, e.currency)}</Td>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {pages > 1 && (
              <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm text-ink-soft">
                <span>
                  {fmt(tx.pageOf, { page, pages })}
                </span>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    {tx.previous}
                  </Button>
                  <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                    {tx.next}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </DataState>
      <WalletEntryDialog
        kind={dialog}
        workspaceId={workspaceId}
        currency={w?.currency ?? "EGP"}
        onClose={() => setDialog(null)}
        onDone={(said) => {
          setDialog(null);
          setNotice(said);
          void refresh();
          onChanged?.();
        }}
      />
    </Panel>
  );
}

/**
 * What can still come back as a refund: each paid top-up with its ceiling
 * (75% by default), what was refunded or is held, and what is left; and the
 * store's totals. Gifts and corrections are not top-ups, so not here.
 */
function RefundRoom({ refunds, currency }: { refunds: WalletRefundBreakdown; currency: string }) {
  const tx = useT(STRINGS);
  const money = (minor: number) => formatMinorMoneyExact(minor, currency);
  const share = `${refunds.ceilingBp / 100}%`;
  return (
    <div className="border-t border-line">
      <dl className="grid gap-4 px-4 py-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-ink-soft">{tx.paidTopups}</dt>
          <dd className="tabular text-ink">{money(refunds.lifetimeToppedUp)}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-soft">{fmt(tx.refundable, { share })}</dt>
          <dd className="tabular text-ink">{money(refunds.refundable)}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-soft">{tx.refundedSoFar}</dt>
          <dd className="tabular text-ink">{money(refunds.refunded)}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-soft">{tx.refundPending}</dt>
          <dd className="tabular text-ink">{money(refunds.pending)}</dd>
        </div>
      </dl>
      {refunds.topups.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <Th>{tx.topup}</Th>
              <Th className="text-end">{tx.amount}</Th>
              <Th className="text-end">{fmt(tx.ceiling, { share })}</Th>
              <Th className="text-end">{tx.refunded}</Th>
              <Th className="text-end">{tx.held}</Th>
              <Th className="text-end">{tx.remaining}</Th>
            </TableRow>
          </TableHeader>
          <TableBody>
            {refunds.topups.map((t) => (
              <TableRow key={t.entryId}>
                <Td className="whitespace-nowrap text-sm">
                  {formatDateTime(t.createdAt)}
                  <span className="block text-xs text-ink-soft">{t.source === "card" ? tx.card : tx.transfer}</span>
                </Td>
                <Td className="tabular text-end text-sm">{money(t.amount)}</Td>
                <Td className="tabular text-end text-sm">{money(t.ceiling)}</Td>
                <Td className="tabular text-end text-sm">{money(t.refunded)}</Td>
                <Td className="tabular text-end text-sm">{money(t.held)}</Td>
                <Td className="tabular text-end text-sm font-medium">{money(t.remaining)}</Td>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

/** EGP as typed (pounds, a minus sign allowed) → piastres, or null. */
function toMinorSigned(text: string): number | null {
  const t = text.trim().replace(/,/g, "");
  if (!/^-?\d+(\.\d{1,2})?$/.test(t)) return null;
  const negative = t.startsWith("-");
  const [whole, fraction = ""] = t.replace("-", "").split(".");
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return negative ? -minor : minor;
}

/**
 * Grant free orders, or correct the balance, with a reason. A credit keeps its
 * requestId until its answer arrives (lib/requestId), so a double click or a
 * retry after a slow answer writes nothing twice, in this window or the next
 * one. The window stays open while it is saving.
 */
function WalletEntryDialog({
  kind,
  workspaceId,
  currency,
  onClose,
  onDone,
}: {
  kind: "grant" | "adjust" | null;
  workspaceId: string;
  currency: string;
  onClose: () => void;
  /** With what to say when an earlier send had already written it. */
  onDone: (notice: string | null) => void;
}) {
  const tx = useT(STRINGS);
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      open={kind !== null}
      onClose={() => !busy && onClose()}
      title={kind === "grant" ? tx.grantFree : tx.adjustTitle}
      description={
        kind === "grant"
          ? tx.grantHelp
          : tx.adjustHelp
      }
    >
      {kind && <WalletEntryForm key={kind} kind={kind} workspaceId={workspaceId} currency={currency} busy={busy} setBusy={setBusy} onClose={onClose} onDone={onDone} />}
    </Modal>
  );
}

function WalletEntryForm({
  kind,
  workspaceId,
  currency,
  busy,
  setBusy,
  onClose,
  onDone,
}: {
  kind: "grant" | "adjust";
  workspaceId: string;
  currency: string;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onClose: () => void;
  /** With what to say when an earlier send had already written it. */
  onDone: (notice: string | null) => void;
}) {
  const tx = useT(STRINGS);
  const toast = useToast();
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [creditKind, setCreditKind] = useState<"gift" | "correction">("gift");
  const [notify, setNotify] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Sends one credit under its own id. The reason is not part of the id: a retry typed again may word it differently. */
  async function send(credit: string, write: (requestId: string) => Promise<WalletConsoleEntryResult>, message: string) {
    const request = `wallet:${workspaceId}:${credit}`;
    const { entry, replayed } = await write(requestIdFor(request));
    settleRequest(request);
    if (!replayed) toast.success(message);
    onDone(
      replayed
        ? fmt(tx.already, { date: formatDateTime(entry.createdAt), reason: entry.note ?? "" })
        : null
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (reason.trim().length < 3) {
      setError(tx.needReason);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (kind === "grant") {
        const count = /^\d+$/.test(value.trim()) ? Number(value.trim()) : 0;
        if (count < 1 || count > 1000) {
          setError(tx.needCount);
          return;
        }
        await send(
          `grant:${count}`,
          (requestId) => adminApi.grantWalletFreeOrders(workspaceId, { count, reason: reason.trim(), requestId }),
          fmt(tx.granted, { n: count })
        );
      } else {
        const amount = toMinorSigned(value);
        if (amount === null || amount === 0 || Math.abs(amount) > 2000000 || (creditKind === "gift" && amount < 0)) {
          setError(
            creditKind === "gift"
              ? fmt(tx.needGift, { currency })
              : fmt(tx.needAmount, { currency })
          );
          return;
        }
        await send(
          `${creditKind}:${amount}`,
          (requestId) => adminApi.adjustWallet(workspaceId, { amount, reason: reason.trim(), requestId, kind: creditKind, notifyMerchant: notify }),
          creditKind === "gift" ? tx.giftAdded : tx.corrected
        );
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}
      {kind === "adjust" && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-ink">{tx.whatIsIt}</legend>
          {(["gift", "correction"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2 text-sm text-ink">
              <input type="radio" name="credit-kind" value={k} checked={creditKind === k} onChange={() => setCreditKind(k)} />
              {k === "gift" ? tx.giftOption : tx.correctionOption}
            </label>
          ))}
        </fieldset>
      )}
      <TextField
        label={kind === "grant" ? tx.freeOrders : fmt(tx.amountIn, { currency })}
        inputMode={kind === "grant" ? "numeric" : "decimal"}
        dir="ltr"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        required
      />
      <TextField label={tx.reason} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} required />
      {kind === "adjust" && (
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          {tx.tell}
        </label>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
          {tx.cancel}
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? tx.saving : kind === "grant" ? tx.grant : tx.save}
        </Button>
      </div>
    </form>
  );
}
