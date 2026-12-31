import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, TableBody, TableHeader, TableRow } from "@store-builder/ui";
import type {
  AdminFeatureOverride,
  AdminManualSubscription,
  AdminPlan,
  AdminWorkspaceFeature,
  PlanFeatureCatalogEntry,
  PlanFeatureKey,
} from "@store-builder/api-client";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/lib/apiClient";
import { P } from "@/lib/permissions";
import { getErrorMessage } from "@/lib/errors";
import { billingPhase } from "@/lib/billing";
import { requestIdFor, settleRequest } from "@/lib/requestId";
import { formatDate, formatDateTime, formatMinorMoney, minorUnitDigits, toMinorAmount } from "@/lib/format";
import { catalogFromFeatureTable, featureLabelIn } from "@/lib/planFeatures";
import { useAsync } from "@/lib/useAsync";
import * as adminApi from "@/lib/adminApi";
import { DataState, EmptyBlock } from "./DataState";
import { DetailRow } from "./Drawer";
import { FeaturePicker } from "./FeaturePicker";
import { Field, NativeSelect, TextAreaField, TextField } from "./forms";
import { Modal } from "./Modal";
import { Panel, Table, Td, Th } from "./Panel";
import { PricingBadge, Status, StatusBadge } from "./StatusBadge";
import { useToast } from "./Toast";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { getActiveLocale } from "@/i18n/activeLocale";

const STRINGS = {
  en: {
    byAdmin: "Set by an admin",
    sPaid: "Paid",
    specialTerms: "Special terms",
    trial: "Trial",
    notSubscribed: "Not subscribed yet",
    activated: "Activated",
    planChanged: "Plan changed",
    extended: "Extended",
    ended: "Ended",
    length: "Length",
    oneYear: "1 year",
    oneMonth: "1 month",
    nMonths: "{n} months",
    days: "Days",
    untilDate: "Until a date",
    nDays: "Number of days",
    endsOn: "Ends on",
    title: "Subscription",
    activateChange: "Activate / change plan",
    extend: "Extend",
    endNow: "End now",
    unlimited: "{used} (unlimited)",
    ofMax: "{used} of {max}",
    plan: "Plan",
    status: "Status",
    draft: "Draft — not subscribed",
    period: "Period",
    startsWhen: "Starts when the store is activated or starts its trial",
    trialEnds: "Trial ends",
    pricing: "Pricing",
    freeGift: "Free (gift)",
    discountedBy: "Discounted {n}%",
    discounted: "Discounted",
    perYear: "{price} / year",
    perMonth: "{price} / month",
    endedNotRenewed: "ended {date}, not renewed",
    ownerStores: "Owner's stores",
    funnelsMonth: "Funnels this month",
    resets: "resets {date}",
    setBy: "Set by",
    restrictedFrom: "Restricted from",
    openCharge: "A charge is open for {from} – {to}. Manual changes leave it as it is.",
    manualChanges: "Manual changes",
    someone: "Someone",
    cancel: "Cancel",
    review: "Review",
    back: "Back",
    saving: "Saving…",
    alreadySaved: "An earlier try had already saved this, so nothing was done twice.",
    needPlan: "Choose an active plan.",
    needNoteWhy: "Write a note: why, and what was agreed.",
    needFuture: "The period must end in the future.",
    samePlan: "The store is already on this plan.",
    needPercent: "The discount must be a whole percent between 1 and 99.",
    needPrice: "The discounted price must be more than zero and less than the plan price.",
    rPlan: "Plan: from {from} to {to}.",
    none: "none",
    rPeriod: "The period stays {from} – {to}.",
    rNoCharge: "No charge is created; no commission is recorded.",
    rActive: "Plan: {plan}, active from {from} to {to}.",
    rPaid: "Pricing: paid, at the plan price.",
    rPricing:
      "Pricing: {kind}, {price}. It counts in MRR at this price and is never charged at the plan price; when the period ends it is not renewed.",
    rBanner: "Any expired banner or restriction is lifted now; after the end date the usual warning, grace day and restriction apply.",
    didChange: "Plan changed.",
    didActivate: "Subscription activated.",
    didExtend: "Subscription extended.",
    didEnd: "Subscription ended.",
    aTitle: "Activate or change the plan",
    aHelp: "Set this store's subscription by hand, for a payment received outside the platform, a partner or a test store.",
    changePlan: "Change plan",
    activate: "Activate",
    keepDates: "Only change the plan and keep the current period",
    startsOn: "Starts on",
    startsHint: "Today by default; may be in the past.",
    pricingHint: "Paid is the plan price, as before. Free and discounted are never charged at the plan price.",
    oPaid: "Paid (plan price)",
    discountByLabel: "Discount by",
    percentOff: "Percent off",
    fixedPrice: "Fixed price per period",
    percent: "Percent (1-99)",
    pricePerYear: "Price per year{currency}",
    pricePerMonth: "Price per month{currency}",
    note: "Note",
    noteHint: "Why, and what was agreed (kept with the change and in the audit log).",
    needLength: "Choose how long to extend by.",
    needNote: "Write a note.",
    eTitle: "Extend the subscription",
    eReview: "The period ends on {to} instead of {from}.",
    eReviewLapsed: "The period ends on {to} instead of {from} (it had lapsed, so it runs from today).",
    eSame: "The plan stays the same. No charge is created; no commission is recorded.",
    endTitle: "End the subscription now",
    endReview: "The period ends now instead of {date}.",
    endHelp:
      "The store gets the usual grace day, then it is restricted (storefront unavailable, no new products or funnels) until it is paid or activated again.",
    addedBy: "Added by an admin",
    removedBy: "Removed by an admin",
    fromPlan: "From the plan",
    backToPlan: "{feature}: back to the plan.",
    features: "Features",
    addFeature: "Add feature",
    feature: "Feature",
    on: "On",
    source: "Source",
    actions: "Actions",
    until: " · until {date}",
    noEnd: " · no end date",
    inPlan: "Included in the plan",
    notInPlan: "Not in the plan",
    yes: "Yes",
    no: "No",
    overrideExpired: "Override expired {date}",
    revoke: "Revoke",
    past: "Past overrides",
    revoked: "Revoked",
    expired: "Expired",
    wasAdded: "{feature} — added",
    wasRemoved: "{feature} — removed",
    revokedOn: " · revoked {date}",
    revokedOnBy: " · revoked {date} by {name}",
    endedOn: " · ended {date}",
    revokeTitle: "Revoke the override on {feature}?",
    revoking: "Revoking…",
    revokeHelp: "The store goes back to what its plan says for this feature. The override stays in the history.",
    needFeature: "Tick at least one feature.",
    needReason: "Write the reason.",
    didAdd: "Added: {what}.",
    didRemove: "Removed: {what}.",
    nFeatures: "{n} features",
    fTitle: "Add or remove features for this store",
    fHelp: "On top of its plan. The plan itself is not changed.",
    save: "Save",
    thisStore: "This store",
    gets: "Gets these features",
    loses: "Loses these features",
    hasOverride: "Has an override. Revoke it first",
    untilOptional: "Until (optional)",
    untilHint: "Leave empty for no end date. It stops applying by itself after this day.",
    reason: "Reason",
    audit: "Audit log",
    fullLog: "Full log",
    noAudit: "Nothing recorded for this store yet.",
    system: "System",
  },
  ar: {
    byAdmin: "ضبطه مسؤول",
    sPaid: "مدفوع",
    specialTerms: "شروط خاصة",
    trial: "تجربة",
    notSubscribed: "لم يشترك بعد",
    activated: "تم التفعيل",
    planChanged: "تغيّرت الخطة",
    extended: "تم التمديد",
    ended: "تم الإنهاء",
    length: "المدة",
    oneYear: "سنة",
    oneMonth: "شهر",
    nMonths: "{n} أشهر",
    days: "أيام",
    untilDate: "حتى تاريخ",
    nDays: "عدد الأيام",
    endsOn: "ينتهي في",
    title: "الاشتراك",
    activateChange: "تفعيل / تغيير الخطة",
    extend: "تمديد",
    endNow: "إنهاء الآن",
    unlimited: "{used} (بلا حد)",
    ofMax: "{used} من {max}",
    plan: "الخطة",
    status: "الحالة",
    draft: "مسودة، بلا اشتراك",
    period: "الفترة",
    startsWhen: "تبدأ عند تفعيل المتجر أو بدء تجربته",
    trialEnds: "تنتهي التجربة",
    pricing: "التسعير",
    freeGift: "مجاني (هدية)",
    discountedBy: "مخفّض {n}%",
    discounted: "مخفّض",
    perYear: "{price} / سنة",
    perMonth: "{price} / شهر",
    endedNotRenewed: "انتهى في {date} ولم يُجدَّد",
    ownerStores: "متاجر المالك",
    funnelsMonth: "مسارات البيع هذا الشهر",
    resets: "يُصفَّر في {date}",
    setBy: "المصدر",
    restrictedFrom: "يُقيَّد من",
    openCharge: "توجد مطالبة مفتوحة للفترة {from} – {to}. التغييرات اليدوية تتركها كما هي.",
    manualChanges: "التغييرات اليدوية",
    someone: "شخص ما",
    cancel: "إلغاء",
    review: "مراجعة",
    back: "رجوع",
    saving: "جارٍ الحفظ…",
    alreadySaved: "كانت محاولة سابقة قد حفظت هذا، فلم يُنفَّذ شيء مرتين.",
    needPlan: "اختر خطة مفعّلة.",
    needNoteWhy: "اكتب ملاحظة: السبب وما اتُّفق عليه.",
    needFuture: "يجب أن تنتهي الفترة في المستقبل.",
    samePlan: "المتجر على هذه الخطة بالفعل.",
    needPercent: "يجب أن يكون الخصم نسبة صحيحة بين 1 و99.",
    needPrice: "يجب أن يكون السعر المخفّض أكبر من صفر وأقل من سعر الخطة.",
    rPlan: "الخطة: من {from} إلى {to}.",
    none: "بلا خطة",
    rPeriod: "تبقى الفترة {from} – {to}.",
    rNoCharge: "لا تُنشأ مطالبة ولا تُسجَّل عمولة.",
    rActive: "الخطة: {plan}، نشطة من {from} إلى {to}.",
    rPaid: "التسعير: مدفوع بسعر الخطة.",
    rPricing:
      "التسعير: {kind}، {price}. يُحتسب في الإيراد الشهري المتكرر بهذا السعر ولا يُطالَب أبدًا بسعر الخطة؛ وعند انتهاء الفترة لا يُجدَّد.",
    rBanner: "يُرفع الآن أي تنبيه انتهاء أو تقييد؛ وبعد تاريخ الانتهاء يسري التحذير ويوم السماح والتقييد كالمعتاد.",
    didChange: "تم تغيير الخطة.",
    didActivate: "تم تفعيل الاشتراك.",
    didExtend: "تم تمديد الاشتراك.",
    didEnd: "تم إنهاء الاشتراك.",
    aTitle: "تفعيل الخطة أو تغييرها",
    aHelp: "اضبط اشتراك هذا المتجر يدويًا، لدفعة وصلت خارج المنصة أو لشريك أو لمتجر تجريبي.",
    changePlan: "تغيير الخطة",
    activate: "تفعيل",
    keepDates: "غيّر الخطة فقط وأبقِ الفترة الحالية",
    startsOn: "يبدأ في",
    startsHint: "اليوم افتراضيًا؛ ويمكن أن يكون في الماضي.",
    pricingHint: "المدفوع بسعر الخطة كالمعتاد. المجاني والمخفّض لا يُطالَبان أبدًا بسعر الخطة.",
    oPaid: "مدفوع (سعر الخطة)",
    discountByLabel: "الخصم بـ",
    percentOff: "نسبة مئوية",
    fixedPrice: "سعر ثابت للفترة",
    percent: "النسبة (1-99)",
    pricePerYear: "السعر لكل سنة{currency}",
    pricePerMonth: "السعر لكل شهر{currency}",
    note: "ملاحظة",
    noteHint: "السبب وما اتُّفق عليه (تُحفظ مع التغيير وفي سجل التدقيق).",
    needLength: "اختر مدة التمديد.",
    needNote: "اكتب ملاحظة.",
    eTitle: "تمديد الاشتراك",
    eReview: "تنتهي الفترة في {to} بدلًا من {from}.",
    eReviewLapsed: "تنتهي الفترة في {to} بدلًا من {from} (كانت قد انتهت، فتُحسب من اليوم).",
    eSame: "تبقى الخطة كما هي. لا تُنشأ مطالبة ولا تُسجَّل عمولة.",
    endTitle: "إنهاء الاشتراك الآن",
    endReview: "تنتهي الفترة الآن بدلًا من {date}.",
    endHelp:
      "يحصل المتجر على يوم السماح المعتاد، ثم يُقيَّد (واجهة غير متاحة، ولا منتجات أو مسارات بيع جديدة) حتى يُدفع أو يُفعَّل من جديد.",
    addedBy: "أضافه مسؤول",
    removedBy: "أزاله مسؤول",
    fromPlan: "من الخطة",
    backToPlan: "{feature}: عادت إلى الخطة.",
    features: "الميزات",
    addFeature: "إضافة ميزة",
    feature: "الميزة",
    on: "مفعّلة",
    source: "المصدر",
    actions: "الإجراءات",
    until: " · حتى {date}",
    noEnd: " · بلا تاريخ انتهاء",
    inPlan: "ضمن الخطة",
    notInPlan: "ليست ضمن الخطة",
    yes: "نعم",
    no: "لا",
    overrideExpired: "انتهى الاستثناء في {date}",
    revoke: "إلغاء الاستثناء",
    past: "استثناءات سابقة",
    revoked: "أُلغي",
    expired: "انتهى",
    wasAdded: "{feature}: أُضيفت",
    wasRemoved: "{feature}: أُزيلت",
    revokedOn: " · أُلغي في {date}",
    revokedOnBy: " · ألغاه {name} في {date}",
    endedOn: " · انتهى في {date}",
    revokeTitle: "إلغاء الاستثناء على {feature}؟",
    revoking: "جارٍ الإلغاء…",
    revokeHelp: "يعود المتجر إلى ما تنص عليه خطته لهذه الميزة. يبقى الاستثناء في السجل.",
    needFeature: "حدّد ميزة واحدة على الأقل.",
    needReason: "اكتب السبب.",
    didAdd: "أُضيفت: {what}.",
    didRemove: "أُزيلت: {what}.",
    nFeatures: "عدد {n} من الميزات",
    fTitle: "إضافة ميزات لهذا المتجر أو إزالتها",
    fHelp: "فوق خطته. الخطة نفسها لا تتغير.",
    save: "حفظ",
    thisStore: "هذا المتجر",
    gets: "يحصل على هذه الميزات",
    loses: "يفقد هذه الميزات",
    hasOverride: "عليها استثناء. ألغِه أولًا",
    untilOptional: "حتى (اختياري)",
    untilHint: "اتركه فارغًا لئلا ينتهي. يتوقف وحده بعد هذا اليوم.",
    reason: "السبب",
    audit: "سجل التدقيق",
    fullLog: "السجل الكامل",
    noAudit: "لا شيء مسجّل لهذا المتجر بعد.",
    system: "النظام",
  },
} satisfies Messages;

const DAY_MS = 86_400_000;
const QUICK_MONTHS = [1, 3, 6, 12];

function sourceLabels(): Record<string, string> {
  const tx = STRINGS[getActiveLocale()];
  return {
    manual_admin: tx.byAdmin,
    payment: tx.sPaid,
    special_terms: tx.specialTerms,
    trial: tx.trial,
    draft: tx.notSubscribed,
    other: "—",
  };
}
function actionLabels(): Record<string, string> {
  const tx = STRINGS[getActiveLocale()];
  return {
    activate: tx.activated,
    change_plan: tx.planChanged,
    extend: tx.extended,
    end_now: tx.ended,
  };
}

/** A date input's value (YYYY-MM-DD) for a moment, in the admin's own time zone. */
const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function addMonths(date: Date, months: number) {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}

/** "In 3 months" chips, or a custom number of days. */
function DurationPicker({
  value,
  onChange,
  allowEndDate,
  endDate,
  onEndDate,
}: {
  value: { months?: number; days?: number } | null;
  onChange: (d: { months?: number; days?: number } | null) => void;
  allowEndDate?: boolean;
  endDate?: string;
  onEndDate?: (v: string) => void;
}) {
  const tx = useT(STRINGS);
  const custom = value === null;
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-ink">{tx.length}</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={tx.length}>
        {QUICK_MONTHS.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={value?.months === m}
            onClick={() => onChange({ months: m })}
            className={`min-h-11 rounded-[0.875rem] border px-3 text-sm ${value?.months === m ? "border-primary bg-primary-soft text-ink" : "border-line text-ink-soft hover:border-ink-soft"}`}
          >
            {m === 12 ? tx.oneYear : m === 1 ? tx.oneMonth : fmt(tx.nMonths, { n: m })}
          </button>
        ))}
        <button
          type="button"
          role="radio"
          aria-checked={Boolean(value?.days)}
          onClick={() => onChange({ days: value?.days ?? 30 })}
          className={`min-h-11 rounded-[0.875rem] border px-3 text-sm ${value?.days ? "border-primary bg-primary-soft text-ink" : "border-line text-ink-soft hover:border-ink-soft"}`}
        >
          {tx.days}
        </button>
        {allowEndDate && (
          <button
            type="button"
            role="radio"
            aria-checked={custom}
            onClick={() => onChange(null)}
            className={`min-h-11 rounded-[0.875rem] border px-3 text-sm ${custom ? "border-primary bg-primary-soft text-ink" : "border-line text-ink-soft hover:border-ink-soft"}`}
          >
            {tx.untilDate}
          </button>
        )}
      </div>
      {value?.days !== undefined && (
        <TextField
          label={tx.nDays}
          type="number"
          min={1}
          max={1826}
          value={String(value.days)}
          onChange={(e) => onChange({ days: Number(e.target.value) })}
        />
      )}
      {allowEndDate && custom && (
        <TextField label={tx.endsOn} type="date" required value={endDate ?? ""} onChange={(e) => onEndDate?.(e.target.value)} />
      )}
    </fieldset>
  );
}

type Dialog = null | "activate" | "extend" | "end";

/**
 * The store's subscription as the lifecycle sees it, and the manual actions:
 * activate or change the plan, extend, end now. Each goes through a review
 * screen that states what will happen, and carries one Idempotency-Key until
 * its answer arrives (lib/requestId), so a double click or a retry after a slow
 * answer acts once. Nothing here charges anyone.
 */
export function ManualSubscriptionPanel({ workspaceId, canManage, onChanged }: { workspaceId: string; canManage: boolean; onChanged?: () => void }) {
  const tx = useT(STRINGS);
  const toast = useToast();
  const { data, loading, error, refresh } = useAsync(() => apiClient.adminGetManualSubscription(workspaceId), [workspaceId]);
  const { can } = useAuth();
  const canReadPlans = can(P.PLANS_VIEW);
  const plans = useAsync(() => (canReadPlans ? adminApi.listPlans() : Promise.resolve([])), []);
  const [dialog, setDialog] = useState<Dialog>(null);

  const done = async (message: string) => {
    setDialog(null);
    toast.success(message);
    await refresh({ silent: true });
    onChanged?.();
  };

  return (
    <Panel
      title={tx.title}
      actions={
        canManage && data ? (
          <div className="flex flex-wrap gap-2">
            {/* Choosing the plan reads the plan list, which is its own permission. */}
            {canReadPlans && (
              <Button size="sm" onClick={() => setDialog("activate")}>
                {tx.activateChange}
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => setDialog("extend")}>
              {tx.extend}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setDialog("end")}>
              {tx.endNow}
            </Button>
          </div>
        ) : undefined
      }
    >
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        {data && <SubscriptionSummary data={data} />}
      </DataState>
      {data && dialog === "activate" && (
        <ActivateDialog workspaceId={workspaceId} data={data} plans={plans.data ?? []} onClose={() => setDialog(null)} onDone={done} />
      )}
      {data && dialog === "extend" && <ExtendDialog workspaceId={workspaceId} data={data} onClose={() => setDialog(null)} onDone={done} />}
      {data && dialog === "end" && <EndDialog workspaceId={workspaceId} data={data} onClose={() => setDialog(null)} onDone={done} />}
    </Panel>
  );
}

function limitText(used: number, max: number | null) {
  const tx = STRINGS[getActiveLocale()];
  return max === null ? fmt(tx.unlimited, { used }) : fmt(tx.ofMax, { used, max });
}

function SubscriptionSummary({ data }: { data: AdminManualSubscription }) {
  const tx = useT(STRINGS);
  const s = data.subscription;
  const limits = data.limits;
  return (
    <div className="space-y-4">
      <dl>
        <DetailRow label={tx.plan}>{s.plan?.name ?? "—"}</DetailRow>
        <DetailRow label={tx.status}>
          {s.draft ? (
            <StatusBadge tone="info" dot>
              {tx.draft}
            </StatusBadge>
          ) : (
            <>
              <Status value={s.status} />
              <PricingBadge kind={s.pricingKind} />
              {s.phase !== "ok" && (
                <StatusBadge tone={s.phase === "restricted" || s.phase === "grace" ? "danger" : "warning"} className="ms-2">
                  {billingPhase(s.phase).label}
                </StatusBadge>
              )}
            </>
          )}
        </DetailRow>
        {s.draft ? (
          <DetailRow label={tx.period}>
            <span className="text-ink-soft">{tx.startsWhen}</span>
          </DetailRow>
        ) : (
          <DetailRow label={tx.period}>
            {formatDate(s.currentPeriodStart)} → {formatDate(s.currentPeriodEnd)}
          </DetailRow>
        )}
        <DetailRow label={tx.trialEnds}>{s.trialEndsAt ? formatDateTime(s.trialEndsAt) : "—"}</DetailRow>
        {s.pricingKind && s.pricingKind !== "paid" && (
          <DetailRow label={tx.pricing}>
            {s.pricingKind === "free" ? tx.freeGift : s.discountPercent ? fmt(tx.discountedBy, { n: s.discountPercent }) : tx.discounted}
            {s.currency != null && s.effectivePrice != null && (
              <span className="ms-2 tabular text-ink-soft">{fmt(s.billingCycle === "yearly" ? tx.perYear : tx.perMonth, { price: formatMinorMoney(s.effectivePrice, s.currency) })}</span>
            )}
            {s.pricingExpiredAt && <span className="ms-2 text-xs text-danger">{fmt(tx.endedNotRenewed, { date: formatDate(s.pricingExpiredAt) })}</span>}
          </DetailRow>
        )}
        {limits && (
          <>
            <DetailRow label={tx.ownerStores}>
              <span className="tabular">{limitText(limits.stores.used, limits.stores.max)}</span>
            </DetailRow>
            <DetailRow label={tx.funnelsMonth}>
              <span className="tabular">{limitText(limits.funnelsThisMonth.used, limits.funnelsThisMonth.max)}</span>
              <span className="ms-2 text-xs text-ink-soft">{fmt(tx.resets, { date: formatDate(limits.funnelsThisMonth.resetsAt) })}</span>
            </DetailRow>
          </>
        )}
        <DetailRow label={tx.setBy}>{sourceLabels()[s.source] ?? s.source}</DetailRow>
        {s.restrictsAt && s.phase !== "ok" && s.phase !== "expiring" && (
          <DetailRow label={tx.restrictedFrom}>{formatDateTime(s.restrictsAt)}</DetailRow>
        )}
      </dl>
      {data.openCharge && (
        <p className="rounded-[0.875rem] border border-warning/40 bg-warning-soft px-3 py-2 text-xs text-ink">
          {fmt(tx.openCharge, { from: formatDate(data.openCharge.periodStart), to: formatDate(data.openCharge.periodEnd) })}
        </p>
      )}
      {data.history.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-ink">{tx.manualChanges}</h3>
          <ul className="divide-y divide-line rounded-[0.875rem] border border-line text-sm">
            {data.history.map((h) => (
              <li key={h.id} className="space-y-0.5 px-3 py-2">
                <p className="font-medium text-ink">
                  {actionLabels()[h.action] ?? h.action}
                  {h.planAfter && h.planAfter.id !== h.planBefore?.id && ` → ${h.planAfter.name ?? "plan"}`}
                  <span className="ms-2 text-xs font-normal text-ink-soft">
                    {formatDate(h.periodStartAfter)} → {formatDate(h.periodEndAfter)}
                  </span>
                </p>
                <p className="text-ink-soft">“{h.note}”</p>
                <p className="text-xs text-ink-soft">
                  {h.actor?.fullName ?? tx.someone} · {formatDateTime(h.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ReviewList({ lines }: { lines: string[] }) {
  return (
    <ul className="list-disc space-y-1 ps-5 text-sm text-ink">
      {lines.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
  );
}

function DialogFooter({
  step,
  onBack,
  onClose,
  onNext,
  onConfirm,
  busy,
  confirmLabel,
  danger,
}: {
  step: "form" | "review";
  onBack: () => void;
  onClose: () => void;
  onNext: () => void;
  onConfirm: () => void;
  busy: boolean;
  confirmLabel: string;
  danger?: boolean;
}) {
  const tx = useT(STRINGS);
  return (
    <div className="flex justify-end gap-2">
      {step === "form" ? (
        <>
          <Button variant="outline" onClick={onClose}>
            {tx.cancel}
          </Button>
          <Button onClick={onNext}>{tx.review}</Button>
        </>
      ) : (
        <>
          <Button variant="outline" onClick={onBack} disabled={busy}>
            {tx.back}
          </Button>
          <Button variant={danger ? "destructive" : "default"} onClick={onConfirm} disabled={busy}>
            {busy ? tx.saving : confirmLabel}
          </Button>
        </>
      )}
    </div>
  );
}

function useAction(workspaceId: string, onDone: (message: string) => Promise<void>) {
  const tx = useT(STRINGS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(action: "activate" | "change-plan" | "extend" | "end", body: Record<string, unknown>, done: string) {
    // The server refuses a known key with another body, so the key belongs to the whole request.
    const request = `subscription:${workspaceId}:${action}:${JSON.stringify(body)}`;
    setBusy(true);
    setError(null);
    try {
      const { replayed } = await apiClient.adminManualSubscriptionAction(workspaceId, action, body, requestIdFor(request));
      settleRequest(request);
      await onDone(replayed ? tx.alreadySaved : done);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return { run, busy, error, setError };
}

function ActivateDialog({
  workspaceId,
  data,
  plans,
  onClose,
  onDone,
}: {
  workspaceId: string;
  data: AdminManualSubscription;
  plans: AdminPlan[];
  onClose: () => void;
  onDone: (message: string) => Promise<void>;
}) {
  const tx = useT(STRINGS);
  // Read once when the dialog opens: "today" for the form and the summary.
  const [now] = useState(() => Date.now());
  const today = localDay(new Date(now));
  const active = plans.filter((p) => p.active);
  const [planId, setPlanId] = useState(data.subscription.plan?.id ?? active[0]?.id ?? "");
  const [keepDates, setKeepDates] = useState(false);
  const [start, setStart] = useState(today);
  const [duration, setDuration] = useState<{ months?: number; days?: number } | null>({ months: 1 });
  const [endDate, setEndDate] = useState("");
  const [note, setNote] = useState("");
  const [step, setStep] = useState<"form" | "review">("form");
  const [pricing, setPricing] = useState<"paid" | "free" | "discounted">("paid");
  const [discountBy, setDiscountBy] = useState<"percent" | "amount">("percent");
  const [percent, setPercent] = useState("");
  const [amount, setAmount] = useState("");
  const { run, busy, error, setError } = useAction(workspaceId, onDone);

  const plan = active.find((p) => p.id === planId);
  const cycle = data.subscription.billingCycle;
  const fullPrice = plan ? (cycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice) : 0;
  const percentValue = Number(percent);
  // The amount is typed in major units; the API takes minor units.
  const amountMinor = plan ? toMinorAmount(Number(amount), plan.currency) : 0;
  const effective =
    pricing === "free" ? 0 : pricing === "discounted" ? (discountBy === "percent" ? Math.round((fullPrice * (100 - percentValue)) / 100) : amountMinor) : fullPrice;
  const startDate = start === today ? new Date(now) : new Date(`${start}T00:00:00`);
  const end = keepDates
    ? new Date(data.subscription.currentPeriodEnd)
    : duration === null
      ? endDate
        ? new Date(`${endDate}T23:59:59`)
        : null
      : duration.months
        ? addMonths(startDate, duration.months)
        : duration.days
          ? new Date(startDate.getTime() + duration.days * DAY_MS)
          : null;

  function review() {
    if (!plan) return setError(tx.needPlan);
    if (note.trim().length < 3) return setError(tx.needNoteWhy);
    if (!keepDates && (!end || end.getTime() <= now)) return setError(tx.needFuture);
    if (keepDates && plan.id === data.subscription.plan?.id) return setError(tx.samePlan);
    if (!keepDates && pricing === "discounted") {
      if (discountBy === "percent" && !(Number.isInteger(percentValue) && percentValue >= 1 && percentValue <= 99)) {
        return setError(tx.needPercent);
      }
      if (discountBy === "amount" && !(amountMinor >= 1 && amountMinor < fullPrice)) {
        return setError(tx.needPrice);
      }
    }
    setError(null);
    setStep("review");
  }

  const lines = keepDates
    ? [
        fmt(tx.rPlan, { from: data.subscription.plan?.name ?? tx.none, to: plan?.name ?? "" }),
        fmt(tx.rPeriod, { from: formatDate(data.subscription.currentPeriodStart), to: formatDate(data.subscription.currentPeriodEnd) }),
        tx.rNoCharge,
      ]
    : [
        fmt(tx.rActive, { plan: plan?.name ?? "", from: formatDate(startDate.toISOString()), to: end ? formatDate(end.toISOString()) : "—" }),
        pricing === "paid"
          ? tx.rPaid
          : fmt(tx.rPricing, {
              kind: pricing === "free" ? tx.freeGift : tx.discounted,
              price: fmt(cycle === "yearly" ? tx.perYear : tx.perMonth, { price: plan ? formatMinorMoney(effective, plan.currency) : "—" }),
            }),
        tx.rBanner,
        tx.rNoCharge,
      ];

  async function confirm() {
    if (keepDates) {
      await run("change-plan", { planId, note: note.trim() }, tx.didChange);
      return;
    }
    const body: Record<string, unknown> = { planId, note: note.trim() };
    if (start !== today) body.startsAt = startDate.toISOString();
    if (duration === null) body.endsAt = end?.toISOString();
    else body.duration = duration;
    body.pricingKind = pricing;
    if (pricing === "discounted") {
      if (discountBy === "percent") body.discountPercent = percentValue;
      else body.priceOverrideAmount = amountMinor;
    }
    await run("activate", body, tx.didActivate);
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={tx.aTitle}
      description={tx.aHelp}
      footer={
        <DialogFooter
          step={step}
          onBack={() => setStep("form")}
          onClose={onClose}
          onNext={review}
          onConfirm={() => void confirm()}
          busy={busy}
          confirmLabel={keepDates ? tx.changePlan : tx.activate}
        />
      }
    >
      {step === "form" ? (
        <div className="space-y-4">
          <Field label={tx.plan} required>
            {({ id }) => (
              <NativeSelect id={id} value={planId} onChange={(e) => setPlanId(e.target.value)}>
                {active.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink">
            <input type="checkbox" className="size-4" checked={keepDates} onChange={(e) => setKeepDates(e.target.checked)} />
            {tx.keepDates}
          </label>
          {!keepDates && (
            <>
              <TextField label={tx.startsOn} type="date" value={start} max={today} onChange={(e) => setStart(e.target.value)} hint={tx.startsHint} />
              <DurationPicker value={duration} onChange={setDuration} allowEndDate endDate={endDate} onEndDate={setEndDate} />
              <Field label={tx.pricing} required hint={tx.pricingHint}>
                {({ id }) => (
                  <NativeSelect id={id} value={pricing} onChange={(e) => setPricing(e.target.value as typeof pricing)}>
                    <option value="paid">{tx.oPaid}</option>
                    <option value="free">{tx.freeGift}</option>
                    <option value="discounted">{tx.discounted}</option>
                  </NativeSelect>
                )}
              </Field>
              {pricing === "discounted" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={tx.discountByLabel}>
                    {({ id }) => (
                      <NativeSelect id={id} value={discountBy} onChange={(e) => setDiscountBy(e.target.value as typeof discountBy)}>
                        <option value="percent">{tx.percentOff}</option>
                        <option value="amount">{tx.fixedPrice}</option>
                      </NativeSelect>
                    )}
                  </Field>
                  {discountBy === "percent" ? (
                    <TextField label={tx.percent} type="number" min={1} max={99} value={percent} onChange={(e) => setPercent(e.target.value)} />
                  ) : (
                    <TextField label={fmt(cycle === "yearly" ? tx.pricePerYear : tx.pricePerMonth, { currency: plan ? ` (${plan.currency})` : "" })} type="number" min={0} step={plan ? String(10 ** -minorUnitDigits(plan.currency)) : "0.01"} value={amount} onChange={(e) => setAmount(e.target.value)} />
                  )}
                </div>
              )}
            </>
          )}
          <TextAreaField label={tx.note} required value={note} onChange={(e) => setNote(e.target.value)} rows={3} hint={tx.noteHint} />
          {error && <p className="text-sm font-medium text-danger">{error}</p>}
        </div>
      ) : (
        <div className="space-y-3">
          <ReviewList lines={lines} />
          <p className="text-sm text-ink-soft">“{note.trim()}”</p>
          {error && <p className="text-sm font-medium text-danger">{error}</p>}
        </div>
      )}
    </Modal>
  );
}

function ExtendDialog({
  workspaceId,
  data,
  onClose,
  onDone,
}: {
  workspaceId: string;
  data: AdminManualSubscription;
  onClose: () => void;
  onDone: (message: string) => Promise<void>;
}) {
  const tx = useT(STRINGS);
  const [duration, setDuration] = useState<{ months?: number; days?: number } | null>({ months: 1 });
  const [note, setNote] = useState("");
  const [step, setStep] = useState<"form" | "review">("form");
  const { run, busy, error, setError } = useAction(workspaceId, onDone);
  const [now] = useState(() => Date.now());
  const lapsed = new Date(data.subscription.currentPeriodEnd).getTime() < now;
  const from = new Date(Math.max(new Date(data.subscription.currentPeriodEnd).getTime(), now));
  const end = duration?.months ? addMonths(from, duration.months) : duration?.days ? new Date(from.getTime() + duration.days * DAY_MS) : null;

  function review() {
    if (!duration || !end) return setError(tx.needLength);
    if (note.trim().length < 3) return setError(tx.needNote);
    setError(null);
    setStep("review");
  }
  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={tx.eTitle}
      footer={
        <DialogFooter step={step} onBack={() => setStep("form")} onClose={onClose} onNext={review} onConfirm={() => void run("extend", { duration, note: note.trim() }, tx.didExtend)} busy={busy} confirmLabel={tx.extend} />
      }
    >
      {step === "form" ? (
        <div className="space-y-4">
          <DurationPicker value={duration} onChange={setDuration} />
          <TextAreaField label={tx.note} required value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
          {error && <p className="text-sm font-medium text-danger">{error}</p>}
        </div>
      ) : (
        <div className="space-y-3">
          <ReviewList
            lines={[
              fmt(lapsed ? tx.eReviewLapsed : tx.eReview, { to: end ? formatDate(end.toISOString()) : "—", from: formatDate(data.subscription.currentPeriodEnd) }),
              tx.eSame,
            ]}
          />
          {error && <p className="text-sm font-medium text-danger">{error}</p>}
        </div>
      )}
    </Modal>
  );
}

function EndDialog({
  workspaceId,
  data,
  onClose,
  onDone,
}: {
  workspaceId: string;
  data: AdminManualSubscription;
  onClose: () => void;
  onDone: (message: string) => Promise<void>;
}) {
  const tx = useT(STRINGS);
  const [note, setNote] = useState("");
  const [step, setStep] = useState<"form" | "review">("form");
  const { run, busy, error, setError } = useAction(workspaceId, onDone);
  function review() {
    if (note.trim().length < 3) return setError(tx.needNote);
    setError(null);
    setStep("review");
  }
  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={tx.endTitle}
      footer={
        <DialogFooter step={step} onBack={() => setStep("form")} onClose={onClose} onNext={review} onConfirm={() => void run("end", { note: note.trim() }, tx.didEnd)} busy={busy} confirmLabel={tx.endNow} danger />
      }
    >
      {step === "form" ? (
        <div className="space-y-4">
          <TextAreaField label={tx.note} required value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
          {error && <p className="text-sm font-medium text-danger">{error}</p>}
        </div>
      ) : (
        <div className="space-y-3">
          <ReviewList
            lines={[
              fmt(tx.endReview, { date: formatDate(data.subscription.currentPeriodEnd) }),
              tx.endHelp,
            ]}
          />
          {error && <p className="text-sm font-medium text-danger">{error}</p>}
        </div>
      )}
    </Modal>
  );
}

// --------------------------------------------------------------- features

function sourceBadge(f: AdminWorkspaceFeature) {
  const tx = STRINGS[getActiveLocale()];
  if (f.source === "override") {
    return f.enabled ? <StatusBadge tone="success">{tx.addedBy}</StatusBadge> : <StatusBadge tone="danger">{tx.removedBy}</StatusBadge>;
  }
  if (f.source === "plan") return <StatusBadge tone="neutral">{tx.fromPlan}</StatusBadge>;
  return <span className="text-xs text-ink-soft">—</span>;
}

/**
 * The store's features as the platform works them out — the plan's, with this
 * store's overrides winning — each with where it comes from; adding
 * overrides with the plan editor's feature picker; revoking them.
 */
export function FeatureOverridesPanel({ workspaceId, canManage, onChanged }: { workspaceId: string; canManage: boolean; onChanged?: () => void }) {
  const tx = useT(STRINGS);
  const toast = useToast();
  const { data, loading, error, refresh } = useAsync(() => apiClient.adminListWorkspaceFeatures(workspaceId), [workspaceId]);
  // The catalogue's names come with the store's features (no list in the console).
  const catalog = data ? catalogFromFeatureTable(data.features) : [];
  const featureLabel = (key: string) => featureLabelIn(catalog, key);
  const [adding, setAdding] = useState(false);
  const [revoking, setRevoking] = useState<AdminFeatureOverride | null>(null);
  const [busy, setBusy] = useState(false);

  async function revoke() {
    if (!revoking) return;
    setBusy(true);
    try {
      await apiClient.adminRevokeFeatureOverride(workspaceId, revoking.id);
      toast.success(fmt(tx.backToPlan, { feature: featureLabel(revoking.featureKey) }));
      setRevoking(null);
      await refresh({ silent: true });
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      title={tx.features}
      flush
      actions={
        canManage ? (
          <Button size="sm" onClick={() => setAdding(true)}>
            {tx.addFeature}
          </Button>
        ) : undefined
      }
    >
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        {data && (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <Th>{tx.feature}</Th>
                <Th>{tx.on}</Th>
                <Th>{tx.source}</Th>
                <Th>
                  <span className="sr-only">{tx.actions}</span>
                </Th>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.features.map((f) => (
                <TableRow key={f.key}>
                  <Td className="whitespace-normal">
                    <span className="font-medium text-ink">{featureLabel(f.key)}</span>
                    <span className="mt-0.5 block text-xs text-ink-soft">
                      {f.override ? (
                        <>
                          “{f.override.reason}”
                          {f.override.expiresAt ? fmt(tx.until, { date: formatDate(f.override.expiresAt) }) : tx.noEnd}
                          {f.override.grantedBy && ` · ${f.override.grantedBy.fullName}`}
                        </>
                      ) : f.inPlan ? (
                        tx.inPlan
                      ) : (
                        tx.notInPlan
                      )}
                    </span>
                  </Td>
                  <Td>{f.enabled ? <StatusBadge tone="success">{tx.yes}</StatusBadge> : <StatusBadge tone="neutral">{tx.no}</StatusBadge>}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {sourceBadge(f)}
                      {f.expiredOverride && <StatusBadge tone="warning">{fmt(tx.overrideExpired, { date: formatDate(f.expiredOverride.expiresAt) })}</StatusBadge>}
                    </div>
                  </Td>
                  <Td className="text-end">
                    {canManage && f.override && (
                      <Button size="sm" variant="outline" onClick={() => setRevoking(f.override)}>
                        {tx.revoke}
                      </Button>
                    )}
                  </Td>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {data && data.overrides.some((o) => o.state !== "active") && (
          <div className="border-t border-line px-4 py-4">
            <h3 className="mb-2 text-sm font-semibold text-ink">{tx.past}</h3>
            <ul className="space-y-2 text-sm">
              {data.overrides
                .filter((o) => o.state !== "active")
                .map((o) => (
                  <li key={o.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <StatusBadge tone={o.state === "revoked" ? "neutral" : "warning"}>{o.state === "revoked" ? tx.revoked : tx.expired}</StatusBadge>
                    <span className="text-ink">
                      {fmt(o.mode === "grant" ? tx.wasAdded : tx.wasRemoved, { feature: featureLabel(o.featureKey) })}
                    </span>
                    <span className="text-xs text-ink-soft">
                      “{o.reason}” · {formatDate(o.createdAt)}
                      {o.state === "revoked" && o.revokedAt ? fmt(o.revokedBy ? tx.revokedOnBy : tx.revokedOn, { date: formatDate(o.revokedAt), name: o.revokedBy?.fullName ?? "" }) : ""}
                      {o.state === "expired" && o.expiresAt ? fmt(tx.endedOn, { date: formatDate(o.expiresAt) }) : ""}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </DataState>
      {adding && data && (
        <AddFeatureDialog
          workspaceId={workspaceId}
          catalog={catalog}
          live={data.features.filter((f) => f.override).map((f) => f.key)}
          onClose={() => setAdding(false)}
          onDone={async (message) => {
            setAdding(false);
            toast.success(message);
            await refresh({ silent: true });
            onChanged?.();
          }}
        />
      )}
      {revoking && (
        <Modal
          open
          onClose={() => !busy && setRevoking(null)}
          title={fmt(tx.revokeTitle, { feature: featureLabel(revoking.featureKey) })}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRevoking(null)} disabled={busy}>
                {tx.cancel}
              </Button>
              <Button variant="destructive" onClick={() => void revoke()} disabled={busy}>
                {busy ? tx.revoking : tx.revoke}
              </Button>
            </div>
          }
        >
          <p className="text-sm text-ink">
            {tx.revokeHelp}
          </p>
        </Modal>
      )}
    </Panel>
  );
}

function AddFeatureDialog({
  workspaceId,
  catalog,
  live,
  onClose,
  onDone,
}: {
  workspaceId: string;
  catalog: PlanFeatureCatalogEntry[];
  live: PlanFeatureKey[];
  onClose: () => void;
  onDone: (message: string) => Promise<void>;
}) {
  const tx = useT(STRINGS);
  const [keys, setKeys] = useState<PlanFeatureKey[]>([]);
  const [mode, setMode] = useState<"grant" | "deny">("grant");
  const [until, setUntil] = useState("");
  const [tomorrow] = useState(() => localDay(new Date(Date.now() + DAY_MS)));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const what = (names: string) => fmt(mode === "grant" ? tx.didAdd : tx.didRemove, { what: names });

  async function save() {
    if (keys.length === 0) return setError(tx.needFeature);
    if (reason.trim().length < 3) return setError(tx.needReason);
    setBusy(true);
    setError(null);
    try {
      for (const featureKey of keys) {
        await apiClient.adminAddFeatureOverride(workspaceId, {
          featureKey,
          mode,
          reason: reason.trim(),
          expiresAt: until ? new Date(`${until}T23:59:59`).toISOString() : null,
        });
      }
      await onDone(keys.length === 1 ? what(featureLabelIn(catalog, keys[0])) : what(fmt(tx.nFeatures, { n: keys.length })));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={tx.fTitle}
      description={tx.fHelp}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button onClick={() => void save()} disabled={busy}>
            {busy ? tx.saving : tx.save}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-ink">{tx.thisStore}</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {(["grant", "deny"] as const).map((m) => (
              <label key={m} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-[0.875rem] border px-3 text-sm ${mode === m ? "border-primary bg-primary-soft" : "border-line"}`}>
                <input type="radio" name="override-mode" checked={mode === m} onChange={() => setMode(m)} />
                {m === "grant" ? tx.gets : tx.loses}
              </label>
            ))}
          </div>
        </fieldset>
        <FeaturePicker
          catalog={catalog}
          value={keys}
          onChange={setKeys}
          legend={tx.features}
          disabled={live.map((key) => ({ key, reason: tx.hasOverride }))}
        />
        <TextField label={tx.untilOptional} type="date" min={tomorrow} value={until} onChange={(e) => setUntil(e.target.value)} hint={tx.untilHint} />
        <TextAreaField label={tx.reason} required value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
        {error && <p className="text-sm font-medium text-danger">{error}</p>}
      </div>
    </Modal>
  );
}

// --------------------------------------------------------------- audit

/** The latest audit entries for this store (subscription, features, access…). */
export function StoreAuditPanel({ workspaceId }: { workspaceId: string }) {
  const tx = useT(STRINGS);
  const { data, loading, error, refresh } = useAsync(() => adminApi.listAuditLog({ workspaceId, limit: 20 }), [workspaceId]);
  return (
    <Panel
      title={tx.audit}
      actions={
        <Link to={`/audit-log?workspaceId=${workspaceId}`} className="text-sm font-medium text-primary hover:underline">
          {tx.fullLog}
        </Link>
      }
    >
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        {data && data.rows.length === 0 ? (
          <EmptyBlock message={tx.noAudit} />
        ) : (
          <ul className="divide-y divide-line text-sm">
            {data?.rows.map((row) => (
              <li key={row.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                <span>
                  <code className="font-mono text-xs text-ink">{row.action}</code>
                  <span className="ms-2 text-ink-soft">{row.actorName ?? tx.system}</span>
                </span>
                <span className="text-xs text-ink-soft">{formatDateTime(row.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </DataState>
    </Panel>
  );
}
