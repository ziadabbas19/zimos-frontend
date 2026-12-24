import type { PaymentDispute, PaymentDisputeReason, PaymentDisputeStatus } from "@store-builder/api-client";
import type { Messages } from "@/i18n/LocaleContext";
import { pluralOf } from "@/lib/plural";
import { daysUntil } from "@/lib/dates";

/** The words of the disputes page, the order page's disputes and their dialogs. */
export const DISPUTE_STRINGS = {
  en: {
    title: "Disputes",
    description:
      "A dispute (chargeback) is a customer's bank taking a card payment back while it asks you why. Your payment provider runs it in its own dashboard: record it here to keep its deadline in sight and count what it cost. Lost or accepted, the money stays taken; won, it comes back.",
    record: "Record a dispute",
    filterLabel: "Status",
    filterAll: "All",
    filterOpen: "Open",
    openedLabel: "Opened",
    opened_any: "Any time",
    opened_30: "Last 30 days",
    opened_90: "Last 90 days",
    opened_365: "Last 12 months",
    colOrder: "Order",
    colAmount: "Amount",
    colReason: "Reason",
    colStatus: "Status",
    colRespondBy: "Respond by",
    colOpened: "Opened",
    colProvider: "Provider",
    noDeadline: "No deadline",
    overdue: "Overdue",
    dueToday: "Due today",
    daysLeft_one: "1 day left",
    daysLeft_other: "{n} days left",
    closedOn: "Closed {date}",
    emptyTitle: "No disputes",
    emptyHint: "When your payment provider tells you a customer's bank opened a dispute, record it from the order's page.",
    noMatchTitle: "No dispute matches",
    noMatchHint: "Try another status or other dates.",
    showAll: "Show all",
    openCount_one: "1 open dispute, {amount}",
    openCount_other: "{n} open disputes, {amount}",
    reason_fraudulent: "Fraudulent",
    reason_not_received: "Not received",
    reason_not_as_described: "Not as described",
    reason_duplicate: "Duplicate charge",
    reason_other: "Other",
    status_needs_response: "Needs response",
    status_under_review: "Under review",
    status_won: "Won",
    status_lost: "Lost",
    status_accepted: "Accepted",
    // The dialogs.
    recordTitle: "Record a dispute",
    recordFor: "Order {order}",
    editTitle: "Dispute on order {order}",
    amount: "Amount disputed",
    amountHint: "At most {max}, what was paid.",
    providerMissing: "Write which gateway the customer paid through.",
    amountInvalid: "Enter an amount between 0.01 and {max}.",
    reason: "Reason",
    provider: "Payment provider",
    providerHint: "This order has no online payment recorded: name the provider the money went through.",
    openedAt: "Opened on",
    respondBy: "Respond by",
    respondByHint: "The deadline your payment provider gave for your evidence.",
    status: "Status",
    note: "Note",
    notePlaceholder: "Optional, e.g. the provider's case number, what you sent",
    save: "Save",
    saving: "Saving…",
    recording: "Recording…",
    recorded: "Dispute recorded",
    saved: "Dispute saved",
    alreadyOpen: "This order already has an open dispute.",
    // The order page.
    sectionTitle: "Disputes",
    sectionEmpty: "No dispute on this order.",
    lostMoney: "Taken back: {amount}",
  },
  ar: {
    title: "النزاعات",
    description:
      "النزاع (Chargeback) هو أن يسترد بنك العميل مبلغ دفعة بالبطاقة ويطلب منك توضيحًا. تتابعه بوابة الدفع في لوحتها الخاصة: سجّله هنا لتبقى مهلة الرد أمامك وتعرف ما كلّفك. إذا خسرته أو قبلته يبقى المبلغ مسحوبًا، وإذا كسبته يعود إليك.",
    record: "تسجيل نزاع",
    filterLabel: "الحالة",
    filterAll: "الكل",
    filterOpen: "المفتوحة",
    openedLabel: "تاريخ الفتح",
    opened_any: "أي وقت",
    opened_30: "آخر 30 يومًا",
    opened_90: "آخر 90 يومًا",
    opened_365: "آخر 12 شهرًا",
    colOrder: "الطلب",
    colAmount: "المبلغ",
    colReason: "السبب",
    colStatus: "الحالة",
    colRespondBy: "آخر موعد للرد",
    colOpened: "تاريخ الفتح",
    colProvider: "بوابة الدفع",
    noDeadline: "بلا موعد",
    overdue: "فات الموعد",
    dueToday: "آخر موعد اليوم",
    daysLeft_one: "متبقٍ يوم واحد",
    daysLeft_two: "متبقٍ يومان",
    daysLeft_few: "متبقٍ {n} أيام",
    daysLeft_other: "متبقٍ {n} يومًا",
    closedOn: "أُغلق في {date}",
    emptyTitle: "لا توجد نزاعات",
    emptyHint: "عندما تخبرك بوابة الدفع أن بنك العميل فتح نزاعًا، سجّله من صفحة الطلب.",
    noMatchTitle: "لا يوجد نزاع مطابق",
    noMatchHint: "جرّب حالة أخرى أو فترة أخرى.",
    showAll: "عرض الكل",
    openCount_one: "نزاع مفتوح واحد، {amount}",
    openCount_two: "نزاعان مفتوحان، {amount}",
    openCount_few: "{n} نزاعات مفتوحة، {amount}",
    openCount_other: "{n} نزاعًا مفتوحًا، {amount}",
    reason_fraudulent: "احتيال",
    reason_not_received: "لم يصل",
    reason_not_as_described: "مخالف للوصف",
    reason_duplicate: "دفع مكرر",
    reason_other: "سبب آخر",
    status_needs_response: "بانتظار ردك",
    status_under_review: "قيد المراجعة",
    status_won: "كسبته",
    status_lost: "خسرته",
    status_accepted: "قبلته",
    recordTitle: "تسجيل نزاع",
    recordFor: "الطلب {order}",
    editTitle: "نزاع على الطلب {order}",
    amount: "المبلغ المتنازع عليه",
    amountHint: "بحد أقصى {max}، وهو المدفوع.",
    providerMissing: "اكتب بوابة الدفع التي دفع العميل من خلالها.",
    amountInvalid: "أدخل مبلغًا بين 0.01 و{max}.",
    reason: "السبب",
    provider: "بوابة الدفع",
    providerHint: "لا توجد دفعة إلكترونية مسجلة لهذا الطلب: اكتب اسم البوابة التي دُفع عن طريقها.",
    openedAt: "تاريخ الفتح",
    respondBy: "آخر موعد للرد",
    respondByHint: "المهلة التي حددتها بوابة الدفع لإرسال ما يثبت موقفك.",
    status: "الحالة",
    note: "ملاحظة",
    notePlaceholder: "اختياري، مثلًا رقم الحالة لدى البوابة، وما أرسلته",
    save: "حفظ",
    saving: "جارٍ الحفظ…",
    recording: "جارٍ التسجيل…",
    recorded: "تم تسجيل النزاع",
    saved: "تم حفظ النزاع",
    alreadyOpen: "يوجد نزاع مفتوح على هذا الطلب بالفعل.",
    sectionTitle: "النزاعات",
    sectionEmpty: "لا يوجد نزاع على هذا الطلب.",
    lostMoney: "المبلغ المسحوب: {amount}",
  },
} satisfies Messages;

export type DisputeStrings = Record<keyof (typeof DISPUTE_STRINGS)["en"], string>;

export const STATUS_TONE: Record<PaymentDisputeStatus, "neutral" | "info" | "success" | "warning" | "danger"> = {
  needs_response: "warning",
  under_review: "info",
  won: "success",
  lost: "danger",
  accepted: "neutral",
};

export const reasonText = (t: DisputeStrings, reason: PaymentDisputeReason) => t[`reason_${reason}`];
export const statusText = (t: DisputeStrings, status: PaymentDisputeStatus) => t[`status_${status}`];
export const isOpen = (dispute: Pick<PaymentDispute, "status">) => dispute.status === "needs_response" || dispute.status === "under_review";

/** A respond-by day ("2027-01-05") as the local midnight it starts at: never the day before in a zone behind UTC. */
export const dayOf = (day: string) => new Date(`${day}T00:00:00`);

/** Whole days from today to the deadline: 0 today, below 0 once it has passed. */
export function daysLeft(day: string, now = new Date()): number {
  return daysUntil(day, now);
}

/** What the deadline means for an open dispute, beside its date. Null once it is closed or has none. */
export function deadlineText(t: DisputeStrings, dispute: PaymentDispute, now = new Date()): string | null {
  if (!dispute.respondBy || !isOpen(dispute)) return null;
  const left = daysLeft(dispute.respondBy, now);
  if (left < 0) return t.overdue;
  if (left === 0) return t.dueToday;
  return pluralOf(t, "daysLeft", left);
}
