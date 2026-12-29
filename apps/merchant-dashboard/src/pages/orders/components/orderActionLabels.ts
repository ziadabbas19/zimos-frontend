import { useT, type Messages } from "@/i18n/LocaleContext";
import { humanize } from "@/lib/format";

/** What was done to an order or its shipments: the audit log's actions that reach an order's timeline. */
const STRINGS = {
  en: {
    "a_order.update": "Address or notes edited",
    "a_order.meta_update": "Tags or flags changed",
    "a_order.archive": "Order archived",
    "a_order.unarchive": "Order restored from the archive",
    "a_order.financial_state_change": "Payment status changed",
    "a_order.payment_received": "Payment received",
    "a_order.payment_expired": "Payment window expired",
    "a_order.switched_to_cod": "Switched to cash on delivery",
    "a_order.reopened_after_payment": "Reopened after a late payment",
    "a_order.items_update": "Items edited",
    "a_shipment.create": "Shipment created",
    "a_shipment.update": "Shipment updated",
    "a_refund.create": "Refund recorded",
    "a_order.dispute_opened": "Payment dispute opened",
    "a_order.dispute_won": "Payment dispute won",
    "a_order.dispute_lost": "Payment dispute lost",
    "a_order.dispute_accepted": "Payment dispute accepted",
    "a_order.dispute_reopened": "Payment dispute reopened",
    "a_order.blocked": "Refused by the protection rules",
    "a_order.blocked_and_cancelled": "Customer blocked and order cancelled",
    "a_order.risk_approved": "Approved after a risk review",
    "a_order.manual_payment_submitted": "Payment proof sent",
    "a_order.manual_payment_approved": "Payment proof approved",
    "a_order.manual_payment_rejected": "Payment proof rejected",
    "a_order.whatsapp_confirm": "Confirmation message sent on WhatsApp",
    "a_order.upsell_accepted": "Offer after the order accepted",
    "a_order.funnel_offer_merged": "Funnel offer added to the order",
    "a_order.funnel_offer_separate": "Funnel offer placed as its own order",
    "a_order.pos_status": "Status changed by the connected system",
    "a_order.return_restock": "Returned products put back in stock",
    "a_order.shipment_draft": "Shipment draft saved",
    "a_order.shipment_draft_discard": "Shipment draft discarded",
    "a_shipment.auto_booking_failed": "Automatic booking failed",
    "a_shipment.booking_not_saved": "Courier booking not saved",
    "a_shipment.carrier_cancel_unconfirmed": "Cancellation not confirmed by the courier",
  },
  ar: {
    "a_order.update": "تعديل العنوان أو الملاحظات",
    "a_order.meta_update": "تغيير التاجز أو العلامات",
    "a_order.archive": "تمت أرشفة الطلب",
    "a_order.unarchive": "تم استرجاع الطلب من الأرشيف",
    "a_order.financial_state_change": "تغيّرت حالة الدفع",
    "a_order.payment_received": "تم استلام دفعة",
    "a_order.payment_expired": "انتهت مهلة الدفع",
    "a_order.switched_to_cod": "تم التحويل إلى الدفع عند الاستلام",
    "a_order.reopened_after_payment": "أُعيد فتحه بعد دفع متأخر",
    "a_order.items_update": "تعديل المنتجات",
    "a_shipment.create": "تم إنشاء شحنة",
    "a_shipment.update": "تم تحديث الشحنة",
    "a_refund.create": "تم تسجيل استرداد",
    "a_order.dispute_opened": "فُتح نزاع على الدفع",
    "a_order.dispute_won": "كسبت نزاع الدفع",
    "a_order.dispute_lost": "خسرت نزاع الدفع",
    "a_order.dispute_accepted": "قبلت نزاع الدفع",
    "a_order.dispute_reopened": "أُعيد فتح نزاع الدفع",
    "a_order.blocked": "رُفض بقواعد الحماية",
    "a_order.blocked_and_cancelled": "حُظر العميل وأُلغي الطلب",
    "a_order.risk_approved": "قُبل بعد مراجعة المخاطر",
    "a_order.manual_payment_submitted": "أُرسل إثبات الدفع",
    "a_order.manual_payment_approved": "قُبل إثبات الدفع",
    "a_order.manual_payment_rejected": "رُفض إثبات الدفع",
    "a_order.whatsapp_confirm": "أُرسلت رسالة التأكيد عبر واتساب",
    "a_order.upsell_accepted": "قُبل عرض ما بعد الطلب",
    "a_order.funnel_offer_merged": "أُضيف عرض مسار البيع إلى الطلب",
    "a_order.funnel_offer_separate": "سُجّل عرض مسار البيع كطلب مستقل",
    "a_order.pos_status": "تغيّرت الحالة من النظام المربوط",
    "a_order.return_restock": "أُعيدت المنتجات المرتجعة إلى المخزون",
    "a_order.shipment_draft": "حُفظت مسودة الشحنة",
    "a_order.shipment_draft_discard": "حُذفت مسودة الشحنة",
    "a_shipment.auto_booking_failed": "فشل الحجز التلقائي",
    "a_shipment.booking_not_saved": "لم يُحفظ الحجز لدى شركة الشحن",
    "a_shipment.carrier_cancel_unconfirmed": "لم تؤكد شركة الشحن الإلغاء",
  },
} satisfies Messages;

/**
 * An action's name in the app's language, for the timeline and the page's
 * "Last action" line alike. An action this list does not know yet reads as its
 * code in words.
 */
export function useOrderActionLabel(): (action: string) => string {
  const t = useT(STRINGS) as Record<string, string>;
  return (action) => t[`a_${action}`] ?? humanize(action.replace(/\./g, " "));
}
