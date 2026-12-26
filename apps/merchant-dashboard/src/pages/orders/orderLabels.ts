import { useMemo } from "react";
import type {
  ConfirmationState,
  FinancialState,
  FulfillmentState,
  Order,
  OrderStage,
  PaymentMethod,
  RiskFlag,
  ShipmentStatus,
} from "@store-builder/api-client";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { humanize } from "@/lib/format";

/**
 * The orders module's shared vocabulary — stage, state, payment-method and
 * risk-flag names in both languages. Every orders screen reads its labels
 * from here so a status is called the same thing on the list, the detail
 * page and the confirmation queue.
 */
const LABELS = {
  en: {
    // pipeline stages (orders/orderStage.js)
    stage_awaiting_payment: "Awaiting payment",
    stage_pending_confirmation: "New",
    stage_needs_follow_up: "Follow up",
    stage_ready_to_ship: "Ready to ship",
    stage_shipped: "Shipped",
    stage_out_for_delivery: "Out for delivery",
    stage_delivery_failed: "Delivery failed",
    stage_delivered: "Delivered",
    stage_returned: "Returned",
    stage_cancelled: "Cancelled",
    // confirmation
    conf_pending: "Awaiting call",
    conf_confirmed: "Confirmed",
    conf_rejected: "Rejected",
    conf_unreachable: "Unreachable",
    conf_postponed: "Postponed",
    // financial
    fin_pending: "Unpaid",
    fin_partially_paid: "Partially paid",
    fin_paid: "Paid",
    fin_failed: "Payment failed",
    fin_refunded: "Refunded",
    fin_partially_refunded: "Partially refunded",
    // fulfillment
    ful_unfulfilled: "Not shipped",
    ful_partially_fulfilled: "Partially shipped",
    ful_fulfilled: "Fulfilled",
    ful_returned: "Returned",
    // shipment
    ship_created: "Created",
    ship_picked_up: "Picked up",
    ship_in_transit: "In transit",
    ship_out_for_delivery: "Out for delivery",
    ship_delivered: "Delivered",
    ship_failed: "Failed",
    ship_returned: "Returned",
    ship_cancelled: "Cancelled",
    // payment method
    pay_cod: "Cash on delivery",
    pay_card: "Card",
    pay_wallet: "Wallet",
    pay_valu: "valU installments",
    pay_kiosk: "Kiosk (Aman / Masary)",
    pay_bank_transfer: "Bank transfer",
    pay_cash: "Cash",
    // risk flags
    risk_blacklisted_customer: "Blocked customer",
    risk_duplicate_order: "Possible duplicate order",
    risk_phone_daily_limit: "Too many orders today",
    risk_high_rejection_customer: "Often rejects orders",
    risk_max_items_exceeded: "Too many pieces of one product",
    risk_ip_order_rate: "Orders too close together from one address",
    risk_outside_country: "Ordered from another country",
    risk_vpn_ip: "VPN or server address",
    risk_low_delivery_rate: "Low delivery rate",
    risk_high_risk: "High risk",
    risk_test_payment: "Paid in test mode",
    risk_duplicate_payment: "Paid twice",
    risk_paid_after_expiry: "Paid after it expired",
    risk_paid_after_cancel: "Paid after it was cancelled",
    risk_paid_after_cod_switch: "Paid online after switching to COD",
    risk_payment_amount_mismatch: "Paid amount differs",
    risk_carrier_cancel_unconfirmed: "Courier still shows a cancelled parcel moving",
    risk_otp_unavailable: "Phone code could not be sent",
    flagged: "Flagged",
  },
  ar: {
    stage_awaiting_payment: "في انتظار الدفع",
    stage_pending_confirmation: "جديد",
    stage_needs_follow_up: "للمتابعة",
    stage_ready_to_ship: "جاهز للشحن",
    stage_shipped: "تم الشحن",
    stage_out_for_delivery: "خرج للتوصيل",
    stage_delivery_failed: "فشل التوصيل",
    stage_delivered: "تم التسليم",
    stage_returned: "مرتجع",
    stage_cancelled: "ملغي",
    conf_pending: "في انتظار المكالمة",
    conf_confirmed: "مؤكد",
    conf_rejected: "مرفوض",
    conf_unreachable: "لم يتم الوصول إليه",
    conf_postponed: "مؤجل",
    fin_pending: "غير مدفوع",
    fin_partially_paid: "مدفوع جزئيًا",
    fin_paid: "مدفوع",
    fin_failed: "فشل الدفع",
    fin_refunded: "مسترد",
    fin_partially_refunded: "مسترد جزئيًا",
    ful_unfulfilled: "لم يُشحن",
    ful_partially_fulfilled: "شُحن جزئيًا",
    ful_fulfilled: "مكتمل",
    ful_returned: "مرتجع",
    ship_created: "تم الإنشاء",
    ship_picked_up: "تم الاستلام من المتجر",
    ship_in_transit: "في الطريق",
    ship_out_for_delivery: "خرج للتوصيل",
    ship_delivered: "تم التسليم",
    ship_failed: "فشل",
    ship_returned: "مرتجع",
    ship_cancelled: "ملغية",
    pay_cod: "الدفع عند الاستلام",
    pay_card: "بطاقة",
    pay_wallet: "محفظة إلكترونية",
    pay_valu: "تقسيط valU",
    pay_kiosk: "الدفع في الكشك (أمان / مصاري)",
    pay_bank_transfer: "تحويل بنكي",
    pay_cash: "نقدًا",
    risk_blacklisted_customer: "عميل محظور",
    risk_duplicate_order: "طلب مكرر محتمل",
    risk_phone_daily_limit: "طلبات كثيرة اليوم",
    risk_high_rejection_customer: "يرفض الطلبات كثيرًا",
    risk_max_items_exceeded: "قطع كثيرة من نفس المنتج",
    risk_ip_order_rate: "طلبات متقاربة من نفس العنوان",
    risk_outside_country: "طلب من دولة أخرى",
    risk_vpn_ip: "عنوان VPN أو سيرفر",
    risk_low_delivery_rate: "نسبة استلام منخفضة",
    risk_high_risk: "خطورة عالية",
    risk_test_payment: "مدفوع في وضع التجربة",
    risk_duplicate_payment: "مدفوع مرتين",
    risk_paid_after_expiry: "دُفع بعد انتهاء المهلة",
    risk_paid_after_cancel: "دُفع بعد الإلغاء",
    risk_paid_after_cod_switch: "دُفع إلكترونيًا بعد التحويل للدفع عند الاستلام",
    risk_payment_amount_mismatch: "المبلغ المدفوع مختلف",
    risk_carrier_cancel_unconfirmed: "شركة الشحن ما زالت تُظهر طردًا ملغى يتحرك",
    risk_otp_unavailable: "تعذّر إرسال رمز التحقق",
    flagged: "مشتبه به",
  },
} satisfies Messages;

type LabelKey = keyof typeof LABELS.en;

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

/** Tone per stage, for <StatusBadge tone>. Stage keys aren't in its own table. */
export const STAGE_TONE: Record<OrderStage, BadgeTone> = {
  awaiting_payment: "neutral",
  pending_confirmation: "warning",
  needs_follow_up: "warning",
  ready_to_ship: "info",
  shipped: "info",
  out_for_delivery: "info",
  delivery_failed: "danger",
  delivered: "success",
  returned: "danger",
  // Closed, and nothing left to do about it.
  cancelled: "neutral",
};

/**
 * Whether the confirmation call is part of this order's story: cash on
 * delivery, a hand transfer, or an order somebody already answered for. One
 * paid online or at the till waits for no call.
 */
export function hasConfirmation(order: Pick<Order, "paymentMethod" | "confirmationState" | "manualPayment">): boolean {
  return order.paymentMethod === "cod" || Boolean(order.manualPayment) || order.confirmationState !== "pending";
}

function pick(t: Record<LabelKey, string>, prefix: string, value: string | null | undefined): string {
  if (!value) return "—";
  const key = `${prefix}_${value}` as LabelKey;
  // An enum value this build doesn't know yet still reads as something.
  return key in t ? t[key] : humanize(value);
}

export function useOrderLabels() {
  const t = useT(LABELS);
  return useMemo(
    () => ({
      stage: (v: OrderStage | null | undefined) => pick(t, "stage", v),
      confirmation: (v: ConfirmationState | null | undefined) => pick(t, "conf", v),
      financial: (v: FinancialState | null | undefined) => pick(t, "fin", v),
      fulfillment: (v: FulfillmentState | null | undefined) => pick(t, "ful", v),
      shipment: (v: ShipmentStatus | null | undefined) => pick(t, "ship", v),
      paymentMethod: (v: PaymentMethod | null | undefined) => pick(t, "pay", v),
      riskFlag: (v: RiskFlag | string | null | undefined) => pick(t, "risk", v),
      flagged: t.flagged,
    }),
    [t]
  );
}
