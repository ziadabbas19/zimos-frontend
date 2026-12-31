import { useState, type FormEvent } from "react";
import { Ban, Banknote, Check, Gift, Receipt, Undo2 } from "lucide-react";
import { Alert, Button, TableBody, TableHeader, TableRow } from "@store-builder/ui";
import type { AdminCharge, AdminOnlinePayment, AdminWorkspaceCharges } from "@store-builder/api-client";
import { DataState, EmptyBlock } from "@/components/DataState";
import { Modal } from "@/components/Modal";
import { Mono, Panel, Table, Td, Th } from "@/components/Panel";
import { TextAreaField, TextField } from "@/components/forms";
import { Status, StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { CanLink } from "@/components/Can";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/lib/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { requestIdFor, settleRequest } from "@/lib/requestId";
import * as adminApi from "@/lib/adminApi";
import { formatDate, formatDateTime, formatMinorMoneyExact, minorUnitDigits } from "@/lib/format";
import { P } from "@/lib/permissions";
import { describeDiscount } from "@/lib/referrals";
import { planMoveLabel, voidLabel } from "@/lib/planMove";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { getActiveLocale } from "@/i18n/activeLocale";

const STRINGS = {
  en: {
    progressHelp:
      "The merchant has an online payment in progress for this charge. Recording a payment here closes it in Zimos, but Fawaterak's payment link can't be cancelled: if they pay it anyway, that payment settles nothing and shows as \"Paid twice\", to refund in Fawaterak.",
    switchedAnnual: "Switched to annual billing from the next charge.",
    switchedMonthly: "Switched to monthly billing from the next charge.",
    nextCreated: "Next charge created. Record the payment once it arrives.",
    alreadyOpen: "A charge is already open.",
    charges: "Charges",
    creating: "Creating…",
    createNext: "Create next charge",
    none: "No charges yet. A charge is created here, or when the merchant pays online.",
    commissionSuggested: "Commission of {amount} suggested.",
    recorded: "Payment recorded; the charge is paid.",
    stillVoid: "Payment recorded. The charge stays void; its note says where the money went.",
    codeLapsed: "Payment recorded. The referral code is no longer active, so no discount or commission applied.",
    monthsGranted: "Free months granted: {n}. The period now ends {date}.",
    priceGranted: "Special price granted. Next charges it covers: {n}.",
    alreadySaved: "An earlier try had already saved this, so nothing was done twice.",
    voided: "Charge voided. Nothing is owed for it.",
    reversed: "Payment reversed; the charge is pending again.",
    nowPastDue: "The subscription is past due.",
    commissionVoidedPaid: "Its commission was voided. It had already been paid to the agent.",
    commissionVoided: "Its commission was voided.",
    cycle: "Billing cycle",
    current: "Current",
    monthly: "Monthly",
    annual: "Annual",
    tenMonths: " (10 × monthly)",
    settleFirst: "A charge is open: settle it before switching.",
    fromNext: "Applies from the next charge; the current period is not changed.",
    noPlan: "No plan.",
    referral: "Referral code",
    inactive: "Inactive",
    agent: "Agent:",
    entered: "Entered {date}",
    noCode: "None: the merchant hasn’t entered an agent’s code.",
    next: "Next charge",
    lessDiscount: "{gross} plan price, less {discount} referral discount",
    codeAgain: "The code is checked again when the payment is recorded.",
    recordBelow: "A charge is open. Record its payment below.",
    nothing: "Nothing to charge: the plan is free, or there is no plan.",
    terms: "Special terms",
    noTerms: "None — normal plan pricing.",
    active: "Active",
    usedUp: "Used up",
    termMonths: "Free months: {n}, {from} – {to}",
    termPrice: "{price} per charge · charges: {n}, left: {left}",
    termsHelp:
      "Active terms replace normal pricing: comped months are never charged, and a special price is used for its charges instead of the plan price (a referral discount still comes off it).",
    grantTerms: "Grant special terms",
    needNote: "A note is required: what was agreed and why.",
    needMonths: "Free months is a whole number from 1 to 36.",
    needPrice: "Enter the special price, zero or more.",
    needCharges: "The number of charges is a whole number from 1 to 36.",
    cancel: "Cancel",
    granting: "Granting…",
    grant: "Grant",
    freeMonths: "Free months",
    specialPrice: "Special price",
    months: "Months",
    monthsHint:
      "Added after the period already paid or comped (from today if that has lapsed). No charge is created for them, and an open charge moves past them.",
    pricePer: "Price per charge ({currency})",
    priceHint: "Replaces the plan price; a referral discount still comes off it.",
    howMany: "For how many charges",
    howManyHint: "An open charge is re-priced now and counts as the first.",
    note: "Note",
    notePlaceholder: "e.g. Launch promo agreed with the merchant on the phone",
    noteHint: "What was agreed and why. Shown here and kept in the audit log.",
    paidOn: "Paid {date}",
    recordedWord: "recorded",
    byName: "by {name}",
    online: " · online",
    starting: "Starting",
    awaiting: "Awaiting payment",
    paidTwice: "Paid twice",
    mismatch: "Amount mismatch",
    replaced: "Replaced",
    notStarted: "Not started",
    twiceNote: "Paid on a charge that was already paid, so it settled nothing. Refund it in Fawaterak.",
    mismatchNote: "Fawaterak reports it paid, but {why}. It settled nothing: check in Fawaterak, then record or refund by hand.",
    notExpected: "not as expected",
    onlineTitle: "Online payments",
    started: "Started",
    charge: "Charge",
    amount: "Amount",
    status: "Status",
    fawaterak: "Fawaterak",
    paidAmount: "Paid {amount}",
    refundReported: "Refund of {amount} reported {date} — nothing was changed in Zimos.",
    refWord: "Ref",
    transaction: "Transaction",
    period: "Period",
    due: "Due",
    received: "Received",
    commission: "Commission",
    actions: "Actions",
    off: "{amount} off",
    codeGone: "Code no longer active, full price",
    inProgress: "Online payment in progress",
    reasonIs: "Reason: {reason}",
    paidToAgent: "Paid to agent",
    pendingPayout: "Pending payout",
    recordLate: "Record late payment",
    record: "Record payment",
    reverse: "Reverse payment",
    void: "Void",
    needAmount: "Enter the amount received, zero or more.",
    needPast: "The payment date can't be in the future.",
    voidFor: "Void charge for {period}. Nothing is owed for it.",
    dueFor: "{amount} due for {period}.",
    recording: "Recording…",
    voidHelp:
      "This charge is void, so recording money for it does not start or renew the subscription. The amount goes to the store's prepaid balance.",
    voidHelpMove:
      "This charge is void, so recording money for it does not start or renew the subscription. The amount goes to the store's prepaid balance, unless the plan change it was for can still be made: then the store moves to that plan now.",
    recordHelp:
      "This marks the charge paid exactly as an online payment would: the subscription becomes active for this period, the referral code is checked again now, and any agent commission is worked out on the amount you enter. Zimos moves no money. A mistake can be undone with Reverse payment.",
    lapsedHelp:
      "This charge was priced with a referral code that is no longer active, so the full price is due and no commission will be recorded.",
    receivedIn: "Amount received ({currency})",
    receivedHint: "What actually arrived, if it differs from the amount due.",
    payDate: "Payment date",
    payDateHint: "When the money arrived. Leave blank for today.",
    payNotePlaceholder: "e.g. Bank transfer, ref 1234",
    payNoteHint: "Optional. Kept on the charge and in the audit log.",
    needVoidReason: "Enter why this charge is voided.",
    voidTitle: "Void charge",
    voiding: "Voiding…",
    voidExplain:
      "The charge stops asking for money: it is marked void, with your reason kept on it and in the audit log, and nothing is owed for it. The subscription itself does not change.",
    voidMove: " The plan change it was for is dropped: the store keeps its plan.",
    voidTerm: " The special-terms charge it used is given back.",
    voidProgress:
      "The merchant has an online payment in progress for this charge. Voiding closes it in Zimos, but Fawaterak’s payment link can’t be cancelled: if they pay it anyway, the money is applied or credited to their balance, never lost.",
    reason: "Reason",
    voidPlaceholder: "e.g. Agreed with the merchant by phone",
    voidHint: "Required. Kept on the charge and in the audit log.",
    recordedFor: "{amount} recorded for {period}.",
    reversing: "Reversing…",
    reverseHelp:
      "The charge goes back to pending, as if this payment had never been recorded, and its amount, date and note are cleared. If this payment is what made the subscription active, it goes back to past due until the charge is paid again.",
    reverseCommission: " Its agent commission is voided: kept on record, but no longer counted.",
    reversePaidOut:
      "The agent has already been paid this charge’s commission. The ledger row stays on record as voided, showing money to recover.",
    reversePlaceholder: "e.g. The transfer bounced",
    reverseHint: "Optional. Kept in the audit log, and on the voided commission.",
  },
  ar: {
    progressHelp:
      "لدى التاجر دفع إلكتروني جارٍ لهذه المطالبة. تسجيل دفعة هنا يغلقه في زيموس، لكن رابط الدفع في فواتيرك لا يمكن إلغاؤه: إن دفعه التاجر رغم ذلك فلن يُسدِّد شيئًا وسيظهر \"مدفوع مرتين\" لتعيد مبلغه من فواتيرك.",
    switchedAnnual: "تم التحويل إلى الفوترة السنوية من المطالبة التالية.",
    switchedMonthly: "تم التحويل إلى الفوترة الشهرية من المطالبة التالية.",
    nextCreated: "أُنشئت المطالبة التالية. سجّل الدفعة عند وصولها.",
    alreadyOpen: "توجد مطالبة مفتوحة بالفعل.",
    charges: "المطالبات",
    creating: "جارٍ الإنشاء…",
    createNext: "إنشاء المطالبة التالية",
    none: "لا توجد مطالبات بعد. تُنشأ المطالبة من هنا أو عندما يدفع التاجر إلكترونيًا.",
    commissionSuggested: "العمولة المقترحة {amount}.",
    recorded: "تم تسجيل الدفعة؛ المطالبة مدفوعة.",
    stillVoid: "تم تسجيل الدفعة. تبقى المطالبة لاغية، وملاحظتها توضّح أين ذهب المبلغ.",
    codeLapsed: "تم تسجيل الدفعة. كود الإحالة لم يعد مفعّلًا، فلم يُطبَّق خصم ولا عمولة.",
    monthsGranted: "تم منح أشهر مجانية: {n}. تنتهي الفترة الآن في {date}.",
    priceGranted: "تم منح السعر الخاص. عدد المطالبات القادمة التي يشملها: {n}.",
    alreadySaved: "كانت محاولة سابقة قد حفظت هذا، فلم يُنفَّذ شيء مرتين.",
    voided: "تم إلغاء المطالبة. لا يُستحق عنها شيء.",
    reversed: "تم التراجع عن الدفعة؛ عادت المطالبة إلى الانتظار.",
    nowPastDue: "الاشتراك متأخر السداد.",
    commissionVoidedPaid: "أُلغيت عمولتها، وكانت قد دُفعت للوكيل بالفعل.",
    commissionVoided: "أُلغيت عمولتها.",
    cycle: "دورة الفوترة",
    current: "الحالية",
    monthly: "شهرية",
    annual: "سنوية",
    tenMonths: " (10 × الشهري)",
    settleFirst: "توجد مطالبة مفتوحة: أنهِها قبل التحويل.",
    fromNext: "يسري من المطالبة التالية؛ لا تتغير الفترة الحالية.",
    noPlan: "لا توجد خطة.",
    referral: "كود الإحالة",
    inactive: "غير مفعّل",
    agent: "الوكيل:",
    entered: "أُدخل في {date}",
    noCode: "لا يوجد: لم يُدخل التاجر كود وكيل.",
    next: "المطالبة التالية",
    lessDiscount: "سعر الخطة {gross}، ناقص خصم إحالة {discount}",
    codeAgain: "يُراجَع الكود من جديد عند تسجيل الدفعة.",
    recordBelow: "توجد مطالبة مفتوحة. سجّل دفعتها أدناه.",
    nothing: "لا شيء للمطالبة به: الخطة مجانية أو لا توجد خطة.",
    terms: "شروط خاصة",
    noTerms: "لا يوجد، تسعير الخطة العادي.",
    active: "سارية",
    usedUp: "مستنفدة",
    termMonths: "أشهر مجانية: {n}، {from} – {to}",
    termPrice: "{price} لكل مطالبة · عدد المطالبات: {n}، المتبقي: {left}",
    termsHelp:
      "الشروط السارية تحل محل التسعير العادي: الأشهر المجانية لا يُطالَب بها أبدًا، والسعر الخاص يُستخدم لمطالباته بدلًا من سعر الخطة (ويُخصم منه خصم الإحالة).",
    grantTerms: "منح شروط خاصة",
    needNote: "الملاحظة مطلوبة: ما اتُّفق عليه ولماذا.",
    needMonths: "عدد الأشهر المجانية رقم صحيح من 1 إلى 36.",
    needPrice: "أدخل السعر الخاص، صفر أو أكثر.",
    needCharges: "عدد المطالبات رقم صحيح من 1 إلى 36.",
    cancel: "إلغاء",
    granting: "جارٍ المنح…",
    grant: "منح",
    freeMonths: "أشهر مجانية",
    specialPrice: "سعر خاص",
    months: "الأشهر",
    monthsHint:
      "تُضاف بعد الفترة المدفوعة أو الممنوحة (من اليوم إن كانت قد انتهت). لا تُنشأ لها مطالبة، والمطالبة المفتوحة تنتقل إلى ما بعدها.",
    pricePer: "السعر لكل مطالبة ({currency})",
    priceHint: "يحل محل سعر الخطة؛ ويُخصم منه خصم الإحالة.",
    howMany: "لعدد كم مطالبة",
    howManyHint: "المطالبة المفتوحة يُعاد تسعيرها الآن وتُحسب أولى.",
    note: "ملاحظة",
    notePlaceholder: "مثل: عرض إطلاق اتُّفق عليه مع التاجر هاتفيًا",
    noteHint: "ما اتُّفق عليه ولماذا. تظهر هنا وتُحفظ في سجل التدقيق.",
    paidOn: "دُفعت في {date}",
    recordedWord: "سُجِّلت",
    byName: "بواسطة {name}",
    online: " · إلكترونيًا",
    starting: "يبدأ",
    awaiting: "بانتظار الدفع",
    paidTwice: "مدفوع مرتين",
    mismatch: "المبلغ غير مطابق",
    replaced: "حلّ محله غيره",
    notStarted: "لم يبدأ",
    twiceNote: "دُفع لمطالبة مدفوعة من قبل، فلم يُسدِّد شيئًا. أعد المبلغ من فواتيرك.",
    mismatchNote: "تقول فواتيرك إنه مدفوع، لكن {why}. لم يُسدِّد شيئًا: راجعه في فواتيرك ثم سجّله أو أعده يدويًا.",
    notExpected: "ليس كما هو متوقع",
    onlineTitle: "المدفوعات الإلكترونية",
    started: "بدأ",
    charge: "المطالبة",
    amount: "المبلغ",
    status: "الحالة",
    fawaterak: "فواتيرك",
    paidAmount: "المدفوع {amount}",
    refundReported: "أُبلغ عن استرداد {amount} في {date}، ولم يتغير شيء في زيموس.",
    refWord: "المرجع",
    transaction: "المعاملة",
    period: "الفترة",
    due: "المستحق",
    received: "المستلم",
    commission: "العمولة",
    actions: "الإجراءات",
    off: "خصم {amount}",
    codeGone: "الكود لم يعد مفعّلًا، السعر كامل",
    inProgress: "دفع إلكتروني جارٍ",
    reasonIs: "السبب: {reason}",
    paidToAgent: "دُفعت للوكيل",
    pendingPayout: "بانتظار الدفع للوكيل",
    recordLate: "تسجيل دفعة متأخرة",
    record: "تسجيل دفعة",
    reverse: "التراجع عن الدفعة",
    void: "إلغاء المطالبة",
    needAmount: "أدخل المبلغ المستلم، صفر أو أكثر.",
    needPast: "لا يمكن أن يكون تاريخ الدفع في المستقبل.",
    voidFor: "مطالبة لاغية عن {period}. لا يُستحق عنها شيء.",
    dueFor: "{amount} مستحق عن {period}.",
    recording: "جارٍ التسجيل…",
    voidHelp: "هذه المطالبة لاغية، فتسجيل مبلغ لها لا يبدأ الاشتراك ولا يجدده. يذهب المبلغ إلى الرصيد المدفوع مسبقًا للمتجر.",
    voidHelpMove:
      "هذه المطالبة لاغية، فتسجيل مبلغ لها لا يبدأ الاشتراك ولا يجدده. يذهب المبلغ إلى الرصيد المدفوع مسبقًا للمتجر، إلا إذا كان تغيير الخطة الذي أُنشئت له ما زال ممكنًا: عندها ينتقل المتجر إلى تلك الخطة الآن.",
    recordHelp:
      "يجعل هذا المطالبة مدفوعة تمامًا كما يفعل الدفع الإلكتروني: يصبح الاشتراك نشطًا لهذه الفترة، ويُراجَع كود الإحالة الآن، وتُحسب عمولة الوكيل على المبلغ الذي تدخله. لا ينقل زيموس أي مال. يمكن إصلاح الخطأ بالتراجع عن الدفعة.",
    lapsedHelp: "سُعِّرت هذه المطالبة بكود إحالة لم يعد مفعّلًا، لذا يُستحق السعر كاملًا ولن تُسجَّل عمولة.",
    receivedIn: "المبلغ المستلم ({currency})",
    receivedHint: "ما وصل فعلًا، إن اختلف عن المبلغ المستحق.",
    payDate: "تاريخ الدفع",
    payDateHint: "متى وصل المبلغ. اتركه فارغًا لليوم.",
    payNotePlaceholder: "مثل: تحويل بنكي، مرجع 1234",
    payNoteHint: "اختيارية. تُحفظ مع المطالبة وفي سجل التدقيق.",
    needVoidReason: "اكتب سبب إلغاء هذه المطالبة.",
    voidTitle: "إلغاء المطالبة",
    voiding: "جارٍ الإلغاء…",
    voidExplain:
      "تتوقف المطالبة عن طلب المال: تُعلَّم لاغية ويُحفظ سببك معها وفي سجل التدقيق، ولا يُستحق عنها شيء. الاشتراك نفسه لا يتغير.",
    voidMove: " يُلغى تغيير الخطة الذي أُنشئت له: يبقى المتجر على خطته.",
    voidTerm: " تعود مطالبة الشروط الخاصة التي استخدمتها.",
    voidProgress:
      "لدى التاجر دفع إلكتروني جارٍ لهذه المطالبة. الإلغاء يغلقه في زيموس، لكن رابط الدفع في فواتيرك لا يمكن إلغاؤه: إن دفعه التاجر رغم ذلك يُطبَّق المبلغ أو يُضاف إلى رصيده، ولا يضيع أبدًا.",
    reason: "السبب",
    voidPlaceholder: "مثل: اتُّفق مع التاجر هاتفيًا",
    voidHint: "مطلوب. يُحفظ مع المطالبة وفي سجل التدقيق.",
    recordedFor: "{amount} مسجّلة عن {period}.",
    reversing: "جارٍ التراجع…",
    reverseHelp:
      "تعود المطالبة إلى الانتظار كأن هذه الدفعة لم تُسجَّل، ويُمسح مبلغها وتاريخها وملاحظتها. إن كانت هذه الدفعة هي ما جعل الاشتراك نشطًا، فسيعود متأخر السداد حتى تُدفع المطالبة من جديد.",
    reverseCommission: " تُلغى عمولة الوكيل عنها: تبقى مسجّلة لكنها لا تُحتسب.",
    reversePaidOut: "سبق أن دُفعت للوكيل عمولة هذه المطالبة. يبقى السطر في السجل ملغى ليُظهر مبلغًا يجب استرداده.",
    reversePlaceholder: "مثل: ارتدّ التحويل",
    reverseHint: "اختياري. يُحفظ في سجل التدقيق ومع العمولة الملغاة.",
  },
} satisfies Messages;

/**
 * A workspace's subscription charges, on its Subscription tab.
 *
 * A merchant may pay a charge online through Fawaterak, when the platform has
 * that switched on (ONLINE_BILLING_ENABLED); each attempt is listed under
 * "Online payments". A payment that arrived some other way (a bank transfer,
 * cash) is recorded here by hand, dated when it arrived. That runs the same
 * charge-paid path as an online payment: the referral code is re-checked at
 * that moment, and the commission ledger row is written from the amount
 * actually received. A payment recorded here — never an online one — can be
 * reversed: the charge goes back to pending and its ledger row is voided.
 * A pending charge the server marks `voidable` (PLAN_SWITCH_ENABLED, no
 * transfer for it waiting for review) can be voided with a reason.
 */
export function SubscriptionCharges({
  workspaceId,
  onChanged,
}: {
  workspaceId: string;
  /** Something here changed what the store's other cards read (its status, period, balance, audit log). */
  onChanged?: () => void;
}) {
  const tx = useT(STRINGS);
  const toast = useToast();
  const { can } = useAuth();
  const canRecord = can(P.PAYMENTS_RECORD);
  const canManage = can(P.SUBSCRIPTIONS_MANAGE);
  const { data, loading, error, refresh, setData } = useAsync(() => adminApi.listCharges(workspaceId), [workspaceId]);
  const [granting, setGranting] = useState(false);
  const [switching, setSwitching] = useState(false);

  async function switchCycle(cycle: "monthly" | "yearly") {
    setSwitching(true);
    try {
      setData(await adminApi.setBillingCycle(workspaceId, cycle));
      toast.success(cycle === "yearly" ? tx.switchedAnnual : tx.switchedMonthly);
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSwitching(false);
    }
  }
  const [pricing, setPricing] = useState(false);
  const [recording, setRecording] = useState<AdminCharge | null>(null);
  const [reversing, setReversing] = useState<AdminCharge | null>(null);
  const [voiding, setVoiding] = useState<AdminCharge | null>(null);

  async function priceNextCharge() {
    setPricing(true);
    try {
      const { created } = await adminApi.createCharge(workspaceId);
      toast.success(created ? tx.nextCreated : tx.alreadyOpen);
      await refresh({ silent: true });
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPricing(false);
    }
  }

  return (
    <section className="mt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">{tx.charges}</h2>
        {canRecord && data?.nextCharge && (
          <Button onClick={() => void priceNextCharge()} disabled={pricing}>
            <Receipt /> {pricing ? tx.creating : tx.createNext}
          </Button>
        )}
      </div>

      <DataState loading={loading && !data} error={error} onRetry={() => void refresh()}>
        {data && (
          <div className="space-y-4">
            <BillingSummary
              data={data}
              onSwitchCycle={canManage ? (cycle) => void switchCycle(cycle) : undefined}
              switching={switching}
            />
            <SpecialTermsPanel data={data} onGrant={canManage ? () => setGranting(true) : undefined} />
            {data.charges.length === 0 ? (
              <EmptyBlock message={tx.none} />
            ) : (
              <ChargesTable
                charges={data.charges}
                onRecord={canRecord ? setRecording : undefined}
                onReverse={canRecord ? setReversing : undefined}
                onVoid={canRecord ? setVoiding : undefined}
              />
            )}
            <OnlinePaymentsPanel charges={data.charges} />
          </div>
        )}
      </DataState>

      {recording && (
        <RecordPaymentModal
          charge={recording}
          onClose={() => setRecording(null)}
          onRecorded={(charge, codeLapsed) => {
            const commission = charge.commission
              ? ` ${fmt(tx.commissionSuggested, { amount: formatMinorMoneyExact(charge.commission.suggestedCommission, charge.currency) })}`
              : "";
            toast.success(
              // A void charge that stays void was credited, or kept to refund: its note says which.
              charge.status === "void"
                ? tx.stillVoid
                : codeLapsed
                ? tx.codeLapsed
                : tx.recorded + commission
            );
            setRecording(null);
            void refresh({ silent: true });
            onChanged?.();
          }}
        />
      )}
      {granting && data && (
        <SpecialTermsModal
          data={data}
          workspaceId={workspaceId}
          onClose={() => setGranting(false)}
          onGranted={(next) => {
            setData(next);
            toast.success(
              next.replayed
                ? tx.alreadySaved
                : next.term.kind === "free_months"
                ? fmt(tx.monthsGranted, { n: next.term.months ?? 0, date: formatDate(next.term.endsAt) })
                : fmt(tx.priceGranted, { n: next.term.chargesTotal ?? 0 })
            );
            setGranting(false);
            onChanged?.();
          }}
        />
      )}
      {voiding && (
        <VoidChargeModal
          charge={voiding}
          onClose={() => setVoiding(null)}
          onVoided={() => {
            toast.success(tx.voided);
            setVoiding(null);
            void refresh({ silent: true });
            onChanged?.();
          }}
        />
      )}
      {reversing && (
        <ReversePaymentModal
          charge={reversing}
          onClose={() => setReversing(null)}
          onReversed={(result) => {
            const paidOut = result.voidedCommission?.payoutStatus === "marked_paid";
            toast.success(
              [
                tx.reversed,
                result.subscriptionStatus.to !== result.subscriptionStatus.from ? tx.nowPastDue : "",
                result.voidedCommission ? (paidOut ? tx.commissionVoidedPaid : tx.commissionVoided) : "",
              ]
                .filter(Boolean)
                .join(" ")
            );
            setReversing(null);
            void refresh({ silent: true });
            onChanged?.();
          }}
        />
      )}
    </section>
  );
}

function BillingSummary({
  data,
  onSwitchCycle,
  switching,
}: {
  data: AdminWorkspaceCharges;
  onSwitchCycle?: (cycle: "monthly" | "yearly") => void;
  switching: boolean;
}) {
  const tx = useT(STRINGS);
  const code = data.subscription.referralCode;
  const prices = data.subscription.planPrices;
  const openCharge = data.charges.some((c) => c.status === "pending");
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Panel title={tx.cycle}>
        {prices ? (
          <div className="space-y-2 text-sm">
            {(["monthly", "yearly"] as const).map((cycle) => (
              <label key={cycle} className="flex items-center gap-2">
                {/* Without the permission to switch, the current cycle is marked and nothing is offered. */}
                {onSwitchCycle ? (
                  <input
                    type="radio"
                    name="billing-cycle"
                    checked={data.subscription.billingCycle === cycle}
                    disabled={switching || openCharge}
                    onChange={() => onSwitchCycle(cycle)}
                  />
                ) : (
                  data.subscription.billingCycle === cycle && <Check className="size-4 text-primary" aria-label={tx.current} />
                )}
                <span>
                  {cycle === "monthly" ? tx.monthly : tx.annual}:{" "}
                  <span className="font-medium tabular">
                    {formatMinorMoneyExact(cycle === "monthly" ? prices.monthly : prices.yearly, prices.currency)}
                  </span>
                  {cycle === "yearly" && <span className="text-ink-soft">{tx.tenMonths}</span>}
                </span>
              </label>
            ))}
            {onSwitchCycle && (
              <p className="text-xs text-ink-soft">
                {openCharge
                  ? tx.settleFirst
                  : tx.fromNext}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-ink-soft">{tx.noPlan}</p>
        )}
      </Panel>
      <Panel title={tx.referral}>
        {code ? (
          <div className="space-y-1 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Mono>{code.code}</Mono>
              {!code.active && <StatusBadge tone="neutral">{tx.inactive}</StatusBadge>}
            </div>
            <p className="text-ink-soft">{describeDiscount(code)}</p>
            {code.agent && (
              <p className="text-ink-soft">
                {tx.agent}{" "}
                <CanLink permission={P.AGENTS_VIEW} to={`/agents/${code.agent.id}`} className="text-ink hover:text-primary hover:underline">
                  {code.agent.fullName}
                </CanLink>
              </p>
            )}
            <p className="text-xs text-ink-soft">{fmt(tx.entered, { date: formatDate(code.attachedAt) })}</p>
          </div>
        ) : (
          <p className="text-sm text-ink-soft">{tx.noCode}</p>
        )}
      </Panel>
      <Panel title={tx.next}>
        {data.nextCharge ? (
          <div className="space-y-1 text-sm">
            <p className="text-lg font-semibold tabular">
              {formatMinorMoneyExact(data.nextCharge.amount, data.nextCharge.currency)}
            </p>
            {data.nextCharge.discountAmount > 0 && (
              <p className="text-ink-soft">
                {fmt(tx.lessDiscount, {
                  gross: formatMinorMoneyExact(data.nextCharge.grossAmount, data.nextCharge.currency),
                  discount: formatMinorMoneyExact(data.nextCharge.discountAmount, data.nextCharge.currency),
                })}
              </p>
            )}
            <p className="text-xs text-ink-soft">
              {data.subscription.planName} · {data.subscription.billingCycle === "yearly" ? tx.annual : tx.monthly}. {tx.codeAgain}
            </p>
          </div>
        ) : (
          <p className="text-sm text-ink-soft">
            {data.charges.some((c) => c.status === "pending")
              ? tx.recordBelow
              : tx.nothing}
          </p>
        )}
      </Panel>
    </div>
  );
}

/** Special terms on the subscription: what is in effect, and every past grant. */
function SpecialTermsPanel({ data, onGrant }: { data: AdminWorkspaceCharges; onGrant?: () => void }) {
  const tx = useT(STRINGS);
  const terms = data.specialTerms;
  const active = terms.filter((t) => t.active);
  return (
    <Panel title={tx.terms}>
      <div className="space-y-3 text-sm">
        {terms.length === 0 ? (
          <p className="text-ink-soft">{tx.noTerms}</p>
        ) : (
          <ul className="space-y-2">
            {terms.map((t) => (
              <li key={t.id} className="flex flex-wrap items-start gap-2">
                <StatusBadge tone={t.active ? "primary" : "neutral"} dot>
                  {t.active ? tx.active : tx.usedUp}
                </StatusBadge>
                <span className="min-w-0 flex-1">
                  <span className="font-medium">
                    {t.kind === "free_months"
                      ? fmt(tx.termMonths, { n: t.months ?? 0, from: formatDate(t.startsAt), to: formatDate(t.endsAt) })
                      : fmt(tx.termPrice, { price: formatMinorMoneyExact(t.priceAmount ?? 0, t.currency ?? "USD"), n: t.chargesTotal ?? 0, left: t.chargesLeft ?? 0 })}
                  </span>
                  <span className="block text-xs text-ink-soft">
                    {t.note} · {formatDate(t.createdAt)}
                    {t.createdBy ? ` · ${t.createdBy.fullName}` : ""}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {active.length > 0 && (
          <p className="text-xs text-ink-soft">
            {tx.termsHelp}
          </p>
        )}
        {onGrant && (
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={onGrant}>
              <Gift /> {tx.grantTerms}
            </Button>
          </div>
        )}
      </div>
    </Panel>
  );
}

function SpecialTermsModal({
  data,
  workspaceId,
  onClose,
  onGranted,
}: {
  data: AdminWorkspaceCharges;
  workspaceId: string;
  onClose: () => void;
  onGranted: (next: Awaited<ReturnType<typeof adminApi.grantSpecialTerms>>) => void;
}) {
  const tx = useT(STRINGS);
  const currency = data.subscription.planPrices?.currency ?? "USD";
  const [kind, setKind] = useState<"free_months" | "price_override">("free_months");
  const [months, setMonths] = useState("1");
  const [price, setPrice] = useState("");
  const [charges, setCharges] = useState("1");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!note.trim()) {
      setError(tx.needNote);
      return;
    }
    let payload: Parameters<typeof adminApi.grantSpecialTerms>[1];
    if (kind === "free_months") {
      const n = Number(months);
      if (!Number.isInteger(n) || n < 1 || n > 36) {
        setError(tx.needMonths);
        return;
      }
      payload = { kind, months: n, note: note.trim() };
    } else {
      const amount = Number(price);
      const n = Number(charges);
      if (!price.trim() || !Number.isFinite(amount) || amount < 0) {
        setError(tx.needPrice);
        return;
      }
      if (!Number.isInteger(n) || n < 1 || n > 36) {
        setError(tx.needCharges);
        return;
      }
      payload = {
        kind,
        priceAmount: Math.round(amount * 10 ** minorUnitDigits(currency)),
        charges: n,
        note: note.trim(),
      };
    }
    // Kept until the answer arrives, so a retry after a lost one is the same grant (lib/requestId).
    const request = `special-terms:${workspaceId}:${JSON.stringify(payload)}`;
    setBusy(true);
    try {
      const granted = await adminApi.grantSpecialTerms(workspaceId, payload, requestIdFor(request));
      settleRequest(request);
      onGranted(granted);
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={tx.grantTerms}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button type="submit" form="special-terms-form" disabled={busy || !note.trim()}>
            {busy ? tx.granting : tx.grant}
          </Button>
        </>
      }
    >
      <form id="special-terms-form" onSubmit={submit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="terms-kind" checked={kind === "free_months"} onChange={() => setKind("free_months")} />
            {tx.freeMonths}
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="terms-kind" checked={kind === "price_override"} onChange={() => setKind("price_override")} />
            {tx.specialPrice}
          </label>
        </div>
        {kind === "free_months" ? (
          <>
            <TextField
              label={tx.months}
              type="number"
              min={1}
              max={36}
              required
              value={months}
              onChange={(e) => setMonths(e.target.value)}
              hint={tx.monthsHint}
            />
          </>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label={fmt(tx.pricePer, { currency })}
              inputMode="decimal"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              hint={tx.priceHint}
            />
            <TextField
              label={tx.howMany}
              type="number"
              min={1}
              max={36}
              required
              value={charges}
              onChange={(e) => setCharges(e.target.value)}
              hint={tx.howManyHint}
            />
          </div>
        )}
        <TextAreaField
          label={tx.note}
          required
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={2000}
          rows={3}
          placeholder={tx.notePlaceholder}
          hint={tx.noteHint}
        />
      </form>
    </Modal>
  );
}

/** "Paid 20 Sep" plus who recorded it and when, or "gateway". */
function PaymentLine({ charge }: { charge: AdminCharge }) {
  const tx = useT(STRINGS);
  if (charge.status !== "paid" || !charge.paidAt) return null;
  const recordedLater =
    charge.paymentRecordedAt && formatDate(charge.paymentRecordedAt) !== formatDate(charge.paidAt);
  return (
    <span className="mt-1 block text-xs text-ink-soft">
      <span title={formatDateTime(charge.paidAt)}>{fmt(tx.paidOn, { date: formatDate(charge.paidAt) })}</span>
      {charge.paymentSource === "manual" ? (
        <>
          {" · "}
          <span title={charge.paymentRecordedAt ? formatDateTime(charge.paymentRecordedAt) : undefined}>
            {tx.recordedWord}
            {recordedLater ? ` ${formatDate(charge.paymentRecordedAt)}` : ""}
            {charge.recordedBy ? ` ${fmt(tx.byName, { name: charge.recordedBy.fullName })}` : ""}
          </span>
        </>
      ) : (
        tx.online
      )}
    </span>
  );
}

function onlineStatusLabels(): Partial<Record<AdminOnlinePayment["status"], string>> {
  const tx = STRINGS[getActiveLocale()];
  return {
    created: tx.starting,
    pending: tx.awaiting,
    paid_duplicate: tx.paidTwice,
    mismatch: tx.mismatch,
    superseded: tx.replaced,
    error: tx.notStarted,
  };
}

/** What to do about an online payment, when anything. */
function onlinePaymentNote(p: AdminOnlinePayment): string | null {
  const tx = STRINGS[getActiveLocale()];
  if (p.status === "paid_duplicate") {
    return tx.twiceNote;
  }
  if (p.status === "mismatch") {
    return fmt(tx.mismatchNote, { why: p.failureReason ?? tx.notExpected });
  }
  return p.failureReason;
}

/**
 * Every online checkout (Fawaterak) the merchant started, newest first. Only
 * a payment Fawaterak confirmed, for exactly the price frozen when they
 * pressed Pay, settles a charge.
 */
function OnlinePaymentsPanel({ charges }: { charges: AdminCharge[] }) {
  const tx = useT(STRINGS);
  const rows = charges
    .flatMap((charge) => (charge.onlinePayments ?? []).map((payment) => ({ charge, payment })))
    .sort((a, b) => new Date(b.payment.createdAt).getTime() - new Date(a.payment.createdAt).getTime());
  if (rows.length === 0) return null;
  return (
    <Panel flush title={tx.onlineTitle}>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <Th>{tx.started}</Th>
            <Th>{tx.charge}</Th>
            <Th className="text-end">{tx.amount}</Th>
            <Th>{tx.status}</Th>
            <Th>{tx.fawaterak}</Th>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ charge, payment: p }) => {
            const note = onlinePaymentNote(p);
            const differs = p.verifiedAmount != null && (p.verifiedAmount !== p.amount || p.verifiedCurrency !== p.currency);
            return (
              <TableRow key={p.id}>
                <Td className="whitespace-nowrap text-sm">
                  <span title={formatDateTime(p.createdAt)}>{formatDate(p.createdAt)}</span>
                </Td>
                <Td className="whitespace-nowrap text-sm">
                  {formatDate(charge.periodStart)} – {formatDate(charge.periodEnd)}
                </Td>
                <Td className="text-end whitespace-nowrap text-sm tabular">
                  {formatMinorMoneyExact(p.amount, p.currency)}
                  {differs && (
                    <span className="block text-xs text-danger">
                      {fmt(tx.paidAmount, { amount: formatMinorMoneyExact(p.verifiedAmount!, p.verifiedCurrency ?? p.currency) })}
                    </span>
                  )}
                </Td>
                <Td>
                  <Status value={p.status} label={onlineStatusLabels()[p.status]} />
                  {p.paidAt && <span className="mt-1 block text-xs text-ink-soft">{fmt(tx.paidOn, { date: formatDate(p.paidAt) })}</span>}
                  {note && <span className="mt-1 block max-w-80 text-xs text-ink-soft">{note}</span>}
                  {p.refundsReported.map((r) => (
                    <span key={r.reportedAt} className="mt-1 block text-xs text-accent-dark">
                      {fmt(tx.refundReported, { amount: `${r.amount} ${r.currency}`, date: formatDate(r.approvedAt ?? r.reportedAt) })}
                    </span>
                  ))}
                </Td>
                <Td className="text-xs text-ink-soft">
                  {p.paymentMethod && <span className="block">{p.paymentMethod}</span>}
                  {p.referenceNumber && <span className="block">{tx.refWord} <Mono>{p.referenceNumber}</Mono></span>}
                  {p.providerTransactionId != null && (
                    <span className="block">
                      {tx.transaction} <Mono>{p.providerTransactionId}</Mono>
                    </span>
                  )}
                </Td>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Panel>
  );
}

function ChargesTable({
  charges,
  onRecord,
  onReverse,
  onVoid,
}: {
  charges: AdminCharge[];
  onRecord?: (charge: AdminCharge) => void;
  onReverse?: (charge: AdminCharge) => void;
  onVoid?: (charge: AdminCharge) => void;
}) {
  const tx = useT(STRINGS);
  const actions = Boolean(onRecord || onReverse || onVoid);
  return (
    <Panel flush>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <Th>{tx.period}</Th>
            <Th className="text-end">{tx.due}</Th>
            <Th className="text-end">{tx.received}</Th>
            <Th>{tx.status}</Th>
            <Th>{tx.commission}</Th>
            {actions && (
              <Th className="text-end">
                <span className="sr-only">{tx.actions}</span>
              </Th>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {charges.map((c) => {
            const unpaid = c.status !== "paid";
            const due = unpaid && c.payableNow ? c.payableNow.amountDue : c.amountDue;
            const discount = unpaid && c.payableNow ? c.payableNow.discountAmount : c.discountAmount;
            return (
              <TableRow key={c.id}>
                <Td className="whitespace-nowrap text-sm">
                  {formatDate(c.periodStart)} – {formatDate(c.periodEnd)}
                  {planMoveLabel(c) && <span className="block text-xs font-medium text-primary">{planMoveLabel(c)}</span>}
                </Td>
                <Td className="text-end whitespace-nowrap">
                  <span className="font-medium tabular">{formatMinorMoneyExact(due, c.currency)}</span>
                  {discount > 0 && (
                    <span className="block text-xs text-ink-soft">
                      {fmt(tx.off, { amount: formatMinorMoneyExact(discount, c.currency) })}
                      {c.referralCode ? ` · ${c.referralCode.code}` : ""}
                    </span>
                  )}
                  {c.specialTermsId && (
                    <span className="block text-xs text-primary">{tx.specialPrice}</span>
                  )}
                  {unpaid && c.payableNow?.codeLapsed && (
                    <span className="block text-xs text-accent-dark">{tx.codeGone}</span>
                  )}
                </Td>
                <Td className="text-end whitespace-nowrap text-sm tabular">
                  {c.amountPaid == null ? <span className="text-ink-soft">—</span> : formatMinorMoneyExact(c.amountPaid, c.currency)}
                </Td>
                <Td>
                  <Status value={c.status} />
                  <PaymentLine charge={c} />
                  {c.onlinePaymentInProgress && (
                    <span className="mt-1 block text-xs text-primary">{tx.inProgress}</span>
                  )}
                  {c.status === "failed" && c.failureReason && (
                    <span className="mt-1 block text-xs text-ink-soft">{c.failureReason}</span>
                  )}
                  {c.paymentNote && <span className="block text-xs text-ink-soft">{c.paymentNote}</span>}
                  {voidLabel(c) && <span className="mt-1 block text-xs text-ink-soft">{voidLabel(c)}</span>}
                  {c.status === "void" && c.voidNote && <span className="block text-xs text-ink-soft">{fmt(tx.reasonIs, { reason: c.voidNote })}</span>}
                </Td>
                <Td className="text-sm whitespace-nowrap">
                  {c.commission ? (
                    <>
                      {formatMinorMoneyExact(c.commission.suggestedCommission, c.currency)}
                      <span className="block text-xs text-ink-soft">
                        {c.commission.payoutStatus === "marked_paid" ? tx.paidToAgent : tx.pendingPayout}
                      </span>
                    </>
                  ) : (
                    <span className="text-ink-soft">—</span>
                  )}
                </Td>
                {actions && (
                  <Td className="text-end whitespace-nowrap">
                    {/* Money can still arrive for a void charge, once: a second record of it writes nothing. */}
                    {unpaid && !(c.status === "void" && c.amountPaid != null) && onRecord && (
                      <Button size="sm" variant="outline" onClick={() => onRecord(c)}>
                        <Banknote /> {c.status === "void" ? tx.recordLate : tx.record}
                      </Button>
                    )}
                    {/* Only a payment recorded here can be undone: gateway money really moved. */}
                    {c.status === "paid" && c.paymentSource === "manual" && onReverse && (
                      <Button size="sm" variant="ghost" onClick={() => onReverse(c)}>
                        <Undo2 className="text-danger" /> {tx.reverse}
                      </Button>
                    )}
                    {/* The server says when: pending, and no transfer for it waiting for review. */}
                    {c.status === "pending" && c.voidable === true && onVoid && (
                      <Button size="sm" variant="ghost" onClick={() => onVoid(c)}>
                        <Ban className="text-danger" /> {tx.void}
                      </Button>
                    )}
                  </Td>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Panel>
  );
}

function toMajorInput(minor: number, currency: string): string {
  return (minor / 10 ** minorUnitDigits(currency)).toFixed(minorUnitDigits(currency));
}

/** Today as YYYY-MM-DD in the browser's time zone, for a date input. */
function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * A picked date → the `paidAt` to send. Blank or today sends nothing (the API
 * then uses "now"); an earlier day is sent as local midday, so the same
 * calendar date comes back whatever the viewer's time zone.
 */
function paidAtFromDate(date: string): string | undefined {
  if (!date || date >= localToday()) return undefined;
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0).toISOString();
}

function RecordPaymentModal({
  charge,
  onClose,
  onRecorded,
}: {
  charge: AdminCharge;
  onClose: () => void;
  onRecorded: (charge: AdminCharge, codeLapsed: boolean) => void;
}) {
  const tx = useT(STRINGS);
  const due = charge.payableNow ? charge.payableNow.amountDue : charge.amountDue;
  const [amount, setAmount] = useState(() => toMajorInput(due, charge.currency));
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = localToday();
  const isVoid = charge.status === "void";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const n = Number(amount);
    if (!amount.trim() || !Number.isFinite(n) || n < 0) {
      setError(tx.needAmount);
      return;
    }
    if (date && date > today) {
      setError(tx.needPast);
      return;
    }
    setBusy(true);
    try {
      const { charge: paid, referralCodeLapsed } = await adminApi.recordPayment(charge.id, {
        amountReceived: Math.round(n * 10 ** minorUnitDigits(charge.currency)),
        note: note.trim() || undefined,
        paidAt: paidAtFromDate(date),
      });
      onRecorded(paid, referralCodeLapsed);
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={isVoid ? tx.recordLate : tx.record}
      description={
        isVoid
          ? fmt(tx.voidFor, { period: `${formatDate(charge.periodStart)} – ${formatDate(charge.periodEnd)}` })
          : fmt(tx.dueFor, { amount: formatMinorMoneyExact(due, charge.currency), period: `${formatDate(charge.periodStart)} – ${formatDate(charge.periodEnd)}` })
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button type="submit" form="record-payment-form" disabled={busy}>
            {busy ? tx.recording : tx.record}
          </Button>
        </>
      }
    >
      <form id="record-payment-form" onSubmit={submit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}
        {isVoid ? (
          <Alert>
            {charge.targetPlanId ? tx.voidHelpMove : tx.voidHelp}
          </Alert>
        ) : (
          <Alert>
            {tx.recordHelp}
          </Alert>
        )}
        {charge.onlinePaymentInProgress && (
          <Alert variant="danger">
            {tx.progressHelp}
          </Alert>
        )}
        {charge.payableNow?.codeLapsed && (
          <Alert variant="danger">
            {tx.lapsedHelp}
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={fmt(tx.receivedIn, { currency: charge.currency })}
            required
            autoFocus
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            hint={tx.receivedHint}
          />
          <TextField
            label={tx.payDate}
            type="date"
            max={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            hint={tx.payDateHint}
          />
        </div>
        <TextAreaField
          label={tx.note}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder={tx.payNotePlaceholder}
          hint={tx.payNoteHint}
        />
      </form>
    </Modal>
  );
}

function VoidChargeModal({
  charge,
  onClose,
  onVoided,
}: {
  charge: AdminCharge;
  onClose: () => void;
  onVoided: () => void;
}) {
  const tx = useT(STRINGS);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const due = charge.payableNow ? charge.payableNow.amountDue : charge.amountDue;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!reason.trim()) {
      setError(tx.needVoidReason);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await adminApi.voidCharge(charge.id, reason.trim());
      onVoided();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={tx.voidTitle}
      description={fmt(tx.dueFor, { amount: formatMinorMoneyExact(due, charge.currency), period: `${formatDate(charge.periodStart)} – ${formatDate(charge.periodEnd)}` })}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button type="submit" form="void-charge-form" variant="destructive" disabled={busy}>
            {busy ? tx.voiding : tx.voidTitle}
          </Button>
        </>
      }
    >
      <form id="void-charge-form" onSubmit={submit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}
        <Alert>
          {tx.voidExplain}
          {charge.targetPlanId ? tx.voidMove : ""}
          {charge.specialTermsId ? tx.voidTerm : ""}
        </Alert>
        {charge.onlinePaymentInProgress && (
          <Alert variant="danger">
            {tx.voidProgress}
          </Alert>
        )}
        <TextAreaField
          label={tx.reason}
          required
          autoFocus
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder={tx.voidPlaceholder}
          hint={tx.voidHint}
        />
      </form>
    </Modal>
  );
}

function ReversePaymentModal({
  charge,
  onClose,
  onReversed,
}: {
  charge: AdminCharge;
  onClose: () => void;
  onReversed: (result: Awaited<ReturnType<typeof adminApi.reversePayment>>) => void;
}) {
  const tx = useT(STRINGS);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const paidOut = charge.commission?.payoutStatus === "marked_paid";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onReversed(await adminApi.reversePayment(charge.id, reason.trim() || undefined));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={tx.reverse}
      description={fmt(tx.recordedFor, { amount: charge.amountPaid == null ? "" : formatMinorMoneyExact(charge.amountPaid, charge.currency), period: `${formatDate(charge.periodStart)} – ${formatDate(charge.periodEnd)}` })}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button type="submit" form="reverse-payment-form" variant="destructive" disabled={busy}>
            {busy ? tx.reversing : tx.reverse}
          </Button>
        </>
      }
    >
      <form id="reverse-payment-form" onSubmit={submit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}
        <Alert>
          {tx.reverseHelp}
          {charge.commission ? tx.reverseCommission : ""}
        </Alert>
        {paidOut && (
          <Alert variant="danger">
            {tx.reversePaidOut}
          </Alert>
        )}
        <TextAreaField
          label={tx.reason}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder={tx.reversePlaceholder}
          hint={tx.reverseHint}
        />
      </form>
    </Modal>
  );
}
