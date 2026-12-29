"use client";

import { useId, useState, type CSSProperties } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionary";
import { fill, formatNumber, formatOrderCount, formatPrice } from "@/lib/format";
import { LEAST_TOP_UP, feeTiming, type PayPerOrderPlan, type PublicPlan } from "@/lib/plan-offer";
import { registerUrlForPayPerOrder } from "@/lib/urls";
import { Price } from "./price";

/** How far the slider goes: past the dearest plan by a quarter, up to a round number. */
function reach(dearest: number, fee: number): number {
  const orders = (dearest / fee) * 1.25;
  const unit = Math.max(1, 10 ** Math.floor(Math.log10(orders)) / 2);
  return Math.ceil(orders / unit) * unit;
}

/**
 * The plan with no subscription: its fee for one order, how it works in three
 * steps, and the number of orders a month up to which it costs less than the
 * cheapest of the `plans`, drawn as the point where one gives way to the
 * other. On the pricing page (`withCost`) that is a slider: what this plan
 * comes to, beside each of the others, for as many orders as it says. Every
 * number is the plan's own, and the fee is said to be taken when the API says
 * it is (lib/plan-offer feeTiming).
 *
 * The comparison is of price alone, and says so: what this plan includes is
 * not in the public list. Its button goes to the same sign-up as the others,
 * and the plan is chosen in My Plan after it.
 */
export function PayPerOrder({
  plan,
  plans,
  withCost,
  copy,
  locale,
  idPrefix,
  PlanHeading,
}: {
  plan: PayPerOrderPlan;
  plans: PublicPlan[];
  withCost: boolean;
  copy: Dictionary["pricing"];
  locale: Locale;
  idPrefix: string;
  PlanHeading: "h2" | "h3";
}) {
  const t = copy.payPerOrder;
  const headingId = `${idPrefix}-plan-${plan.id}`;
  const steps = [
    { title: t.topUp.title, body: fill(t.topUp.body, { least: formatPrice(LEAST_TOP_UP, plan.currency, locale) }) },
    { title: t.charge.title, body: t.charge.body[feeTiming(plan)] },
    t.empty,
  ];
  const paid = plans.filter((other) => other.monthlyPrice > 0 && other.currency === plan.currency);
  const cheapest = paid.length > 0 ? paid.reduce((a, b) => (b.monthlyPrice < a.monthlyPrice ? b : a)) : null;
  // The number of orders whose fees reach the cheapest plan's price: under it, this one costs less.
  const reached = cheapest && plan.feePerOrder > 0 ? Math.ceil(cheapest.monthlyPrice / plan.feePerOrder) : 0;
  const under = cheapest && reached > 1 ? fill(t.under, { n: formatOrderCount(reached, locale), plan: cheapest.name }) : null;
  const cost = withCost && paid.length > 0;

  return (
    <section className={`zp-order${cost ? " has-cost" : ""}`} aria-labelledby={headingId}>
      <div className="zp-order__what">
        <PlanHeading id={headingId}>{t.name}</PlanHeading>
        <p>{t.lead}</p>
        <Price minor={plan.feePerOrder} currency={plan.currency} locale={locale} per={t.perOrder} />
        {plan.freeOrders > 0 ? <p className="zp-saves">{t.freeOrders.replace("{orders}", formatOrderCount(plan.freeOrders, locale))}</p> : null}
        {cost && under ? <p className="zp-order__under">{under}</p> : null}
        <a href={registerUrlForPayPerOrder(plan.id)} className="lz-btn lz-btn--sm lz-btn--line">
          {t.cta}
        </a>
        <p>{t.howToChoose}</p>
      </div>

      <ol className="zp-order__how" aria-label={t.stepsLabel}>
        {steps.map((step) => (
          <li key={step.title}>
            <b>{step.title}</b>
            <span>{step.body}</span>
          </li>
        ))}
      </ol>

      {cost ? <OrderCost plan={plan} plans={paid} copy={copy} locale={locale} CostHeading={PlanHeading === "h2" ? "h3" : "h4"} /> : null}

      {!cost && under ? (
        <div className="zp-until">
          <p className="zp-order__under">{under}</p>
          <div aria-hidden>
            <span>{t.name}</span>
            <b>{formatNumber(reached, locale)}</b>
            <span>{cheapest?.name}</span>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function OrderCost({
  plan,
  plans,
  copy,
  locale,
  CostHeading,
}: {
  plan: PayPerOrderPlan;
  plans: PublicPlan[];
  copy: Dictionary["pricing"];
  locale: Locale;
  CostHeading: "h3" | "h4";
}) {
  const { cost } = copy.payPerOrder;
  const max = reach(Math.max(...plans.map((other) => other.monthlyPrice)), plan.feePerOrder);
  const [orders, setOrders] = useState(Math.round(max * 0.15));
  const id = useId();
  const price = (minor: number) => formatPrice(minor, plan.currency, locale);
  const width = (minor: number) => ({ "--size": `${((minor / (max * plan.feePerOrder)) * 100).toFixed(2)}%` }) as CSSProperties;
  const own = orders * plan.feePerOrder;

  return (
    <div className="zp-cost">
      <CostHeading>{cost.heading}</CostHeading>
      <div className="zp-cost__pick">
        <label htmlFor={id}>{cost.orders}</label>
        <output htmlFor={id}>{formatNumber(orders, locale)}</output>
        <input
          id={id}
          type="range"
          name="pay-per-order-orders"
          min={0}
          max={max}
          step={Math.max(1, Math.round(max / 200))}
          value={orders}
          onChange={(event) => setOrders(Number(event.target.value))}
          style={{ "--at": `${(orders / max) * 100}%` } as CSSProperties}
        />
      </div>
      <ul aria-label={cost.barsLabel}>
        <li className="is-own">
          <span>{copy.payPerOrder.name}</span>
          <i aria-hidden style={width(own)} />
          <b>{price(own)}</b>
        </li>
        {plans.map((other) => (
          <li key={other.id}>
            <span>{other.name}</span>
            <i aria-hidden style={width(other.monthlyPrice)} />
            <b>{price(other.monthlyPrice)}</b>
          </li>
        ))}
      </ul>
      <p>{cost.note}</p>
    </div>
  );
}
