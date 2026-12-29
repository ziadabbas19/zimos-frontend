import Link from "next/link";
import type { Question } from "@/content/home";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionary";
import { fill, formatOrderCount, formatPrice } from "@/lib/format";
import { feeTiming } from "@/lib/plan-offer";
import type { PayPerOrderPlan } from "@/lib/plans";

/** How the subscription is paid and where refunds are said, under every list of prices. */
export function PaymentNote({ copy, locale }: { copy: Dictionary["pricing"]; locale: Locale }) {
  return (
    <p className="zp-pay">
      {copy.payment} <Link href={`/${locale}/refund-policy`}>{copy.refundLink}</Link>.
    </p>
  );
}

/**
 * The pricing page's questions about the pay-per-order plan: what follows
 * the free orders (only when the plan has some), when the fee is taken (as
 * the API says), whether the balance expires, and where the plan is chosen.
 * The fee and the free orders are the plan's own.
 */
export function payPerOrderQuestions(plan: PayPerOrderPlan, copy: Dictionary["pricing"], locale: Locale): Question[] {
  const t = copy.payPerOrder.faq;
  const items: Question[] = [];
  if (plan.freeOrders > 0) {
    items.push({
      question: t.afterFreeQuestion,
      answer: fill(t.afterFreeAnswer, {
        orders: formatOrderCount(plan.freeOrders, locale),
        fee: formatPrice(plan.feePerOrder, plan.currency, locale),
      }),
    });
  }
  items.push(
    { question: t.whenQuestion, answer: t.whenTaken[feeTiming(plan)] },
    { question: t.expiryQuestion, answer: t.expiryAnswer },
    { question: t.chooseQuestion, answer: t.chooseAnswer }
  );
  return items;
}
