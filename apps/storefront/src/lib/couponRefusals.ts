import { ApiError, apiErrorDetails, type CouponRefusal } from "@store-builder/api-client";
import { AR_PIECES, arCount } from "./arabicCount";
import { withDigits } from "./digits";
import { pickText, type Locale } from "./i18n";
import type { MoneyFormat } from "./moneyFormat";

/**
 * Why a coupon was refused, in the shopper's words — one map for the coupon
 * preview (components/offers/CouponBits) and a checkout the server refused
 * for its code (lib/placeOrder orderErrorMessage). Every code of
 * COUPON_REFUSALS (@store-builder/api-client) has its line; a code this
 * storefront does not know gives null, and the caller keeps its own generic
 * text. Arabic is standard Arabic.
 */

/** What is still missing, from the refusal's `details[0]` (minor units for money). */
export interface CouponShortfall {
  /** Formatted money still missing, or null when the server did not say. */
  amount: string | null;
  /** Pieces still missing, or null when the server did not say. */
  quantity: number | null;
}

type Line = (missing: CouponShortfall) => string;

export const COUPON_REFUSAL_TEXT: { ar: Record<CouponRefusal, Line>; en: Record<CouponRefusal, Line>; fr: Record<CouponRefusal, Line> } = {
  ar: {
    INVALID_DISCOUNT_CODE: () => "هذا الكود غير صحيح. تحقق منه وحاول مرة أخرى.",
    DISCOUNT_DISABLED: () => "هذا الكود متوقف حاليًا.",
    DISCOUNT_NOT_STARTED: () => "لم يبدأ هذا الكود بعد.",
    DISCOUNT_EXPIRED: () => "انتهت صلاحية هذا الكود.",
    DISCOUNT_NOT_ACTIVE_NOW: () => "لا يعمل هذا الكود في هذا الوقت.",
    DISCOUNT_MINIMUM_NOT_MET: ({ amount }) => (amount ? `أضف ما قيمته ${amount} ليعمل الكود.` : "طلبك أقل من الحد الأدنى لهذا الكود."),
    DISCOUNT_MIN_QUANTITY_NOT_MET: ({ quantity }) =>
      quantity ? `أضف ${arCount(quantity, AR_PIECES)} ليعمل الكود.` : "أضف المزيد من القطع ليعمل الكود.",
    DISCOUNT_QUANTITY_NOT_MET: ({ quantity }) =>
      quantity ? `أضف ${arCount(quantity, AR_PIECES)} للحصول على هذا العرض.` : "أضف المزيد من القطع للحصول على هذا العرض.",
    DISCOUNT_NOT_APPLICABLE: () => "لا يسري هذا الكود على المنتجات التي في طلبك.",
    DISCOUNT_NOT_COMBINABLE: () => "لا يعمل هذا الكود مع العروض أو المنتجات المخفّضة.",
    DISCOUNT_NOT_ELIGIBLE: () => "هذا الكود غير متاح لك.",
    DISCOUNT_FIRST_ORDER_ONLY: () => "هذا الكود لأول طلب فقط.",
    DISCOUNT_RETURNING_ONLY: () => "هذا الكود لعملائنا الذين طلبوا من قبل.",
    DISCOUNT_USAGE_LIMIT_REACHED: () => "استُنفدت مرات استخدام هذا الكود.",
    DISCOUNT_PER_CUSTOMER_LIMIT_REACHED: () => "سبق أن استخدمت هذا الكود.",
  },
  en: {
    INVALID_DISCOUNT_CODE: () => "This code isn't valid. Check it and try again.",
    DISCOUNT_DISABLED: () => "This code is paused right now.",
    DISCOUNT_NOT_STARTED: () => "This code hasn't started yet.",
    DISCOUNT_EXPIRED: () => "This code has expired.",
    DISCOUNT_NOT_ACTIVE_NOW: () => "This code doesn't work at this time.",
    DISCOUNT_MINIMUM_NOT_MET: ({ amount }) => (amount ? `Add ${amount} more to use this code.` : "Your order is below this code's minimum."),
    DISCOUNT_MIN_QUANTITY_NOT_MET: ({ quantity }) =>
      quantity ? `Add ${quantity} more ${quantity === 1 ? "item" : "items"} to use this code.` : "Add more items to use this code.",
    DISCOUNT_QUANTITY_NOT_MET: ({ quantity }) =>
      quantity ? `Add ${quantity} more ${quantity === 1 ? "item" : "items"} to get this offer.` : "Add more items to get this offer.",
    DISCOUNT_NOT_APPLICABLE: () => "This code doesn't apply to the items in your order.",
    DISCOUNT_NOT_COMBINABLE: () => "This code doesn't work on offers or items that are already discounted.",
    DISCOUNT_NOT_ELIGIBLE: () => "This code isn't available to you.",
    DISCOUNT_FIRST_ORDER_ONLY: () => "This code is for a first order only.",
    DISCOUNT_RETURNING_ONLY: () => "This code is for customers who have ordered before.",
    DISCOUNT_USAGE_LIMIT_REACHED: () => "This code has been used up.",
    DISCOUNT_PER_CUSTOMER_LIMIT_REACHED: () => "You've already used this code.",
  },
  fr: {
    INVALID_DISCOUNT_CODE: () => "Ce code n'est pas valide. Vérifiez-le et réessayez.",
    DISCOUNT_DISABLED: () => "Ce code est suspendu pour le moment.",
    DISCOUNT_NOT_STARTED: () => "Ce code n'est pas encore actif.",
    DISCOUNT_EXPIRED: () => "Ce code a expiré.",
    DISCOUNT_NOT_ACTIVE_NOW: () => "Ce code ne fonctionne pas à cette heure.",
    DISCOUNT_MINIMUM_NOT_MET: ({ amount }) => (amount ? `Ajoutez ${amount} pour utiliser ce code.` : "Votre commande est inférieure au minimum de ce code."),
    DISCOUNT_MIN_QUANTITY_NOT_MET: ({ quantity }) =>
      quantity ? `Ajoutez ${quantity} ${quantity === 1 ? "article" : "articles"} pour utiliser ce code.` : "Ajoutez des articles pour utiliser ce code.",
    DISCOUNT_QUANTITY_NOT_MET: ({ quantity }) =>
      quantity ? `Ajoutez ${quantity} ${quantity === 1 ? "article" : "articles"} pour profiter de cette offre.` : "Ajoutez des articles pour profiter de cette offre.",
    DISCOUNT_NOT_APPLICABLE: () => "Ce code ne s'applique pas aux articles de votre commande.",
    DISCOUNT_NOT_COMBINABLE: () => "Ce code ne fonctionne pas avec les offres ou les articles déjà remisés.",
    DISCOUNT_NOT_ELIGIBLE: () => "Ce code n'est pas disponible pour vous.",
    DISCOUNT_FIRST_ORDER_ONLY: () => "Ce code est réservé à une première commande.",
    DISCOUNT_RETURNING_ONLY: () => "Ce code est réservé aux clients ayant déjà commandé.",
    DISCOUNT_USAGE_LIMIT_REACHED: () => "Ce code a atteint son nombre maximum d'utilisations.",
    DISCOUNT_PER_CUSTOMER_LIMIT_REACHED: () => "Vous avez déjà utilisé ce code.",
  },
};

/** Refusals that more items or another day do not change: the code is over for this shopper. */
const OVER = new Set(["INVALID_DISCOUNT_CODE", "DISCOUNT_EXPIRED", "DISCOUNT_NOT_ELIGIBLE", "DISCOUNT_FIRST_ORDER_ONLY", "DISCOUNT_RETURNING_ONLY", "DISCOUNT_USAGE_LIMIT_REACHED", "DISCOUNT_PER_CUSTOMER_LIMIT_REACHED"]);

/** The order was refused for a code that is over: the form drops it, so the next press goes without it. */
export function codeIsOver(err: unknown): boolean {
  return err instanceof ApiError && OVER.has(err.code ?? "");
}

export interface CouponMessageContext {
  locale: Locale;
  /** Minor units → the store's money, in the order's currency. */
  money: (amountMinor: number) => string;
  /** The store's number format, for its digits (lib/digits). */
  format?: MoneyFormat | null;
}

const positive = (value: unknown): number | null => {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
};

/**
 * The shopper's line for a refused coupon: `code` is the preview's `reason`
 * or the checkout error's code, `details` its details (the first one says
 * what is missing: `remainingAmount` in minor units, `remainingQuantity`, or
 * `remainingUnits` for a buy-X-get-Y offer). Null for any other code.
 */
export function couponRefusalMessage(code: string | null | undefined, details: unknown, ctx: CouponMessageContext): string | null {
  if (!code) return null;
  const lines = withDigits(pickText(COUPON_REFUSAL_TEXT, ctx.locale), ctx.format) as Record<string, Line | undefined>;
  const line = Object.prototype.hasOwnProperty.call(lines, code) ? lines[code] : undefined;
  if (!line) return null;
  const first = (Array.isArray(details) ? details[0] : null) as Record<string, unknown> | null | undefined;
  const amount = positive(first?.remainingAmount);
  const quantity = positive(first?.remainingQuantity) ?? positive(first?.remainingUnits);
  return line({ amount: amount === null ? null : ctx.money(amount), quantity: quantity === null ? null : Math.ceil(quantity) });
}

/** The same line for a refused checkout (an ApiError carrying one of these codes), or null. */
export function couponRefusalOfError(err: unknown, ctx: CouponMessageContext): string | null {
  if (!(err instanceof ApiError)) return null;
  return couponRefusalMessage(err.code, apiErrorDetails(err), ctx);
}
