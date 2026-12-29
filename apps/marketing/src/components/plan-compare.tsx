import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionary";
import { formatNumber, formatPrice, priceParts } from "@/lib/format";
import type { PlanFeatureKey, PublicPlan } from "@/lib/plan-offer";
import { Check, Plus } from "./icons";

/**
 * The plans line by line: their prices, their limits, then every feature at
 * least one of them has, in the order the plans bring them. Open from the
 * start, and a disclosure so that it can be put away.
 *
 * The currency is said once, beside the line's name, so three prices sit side
 * by side on a phone; plans in different currencies keep it on each price.
 */
export function PlanCompare({ plans, copy, locale }: { plans: PublicPlan[]; copy: Dictionary["pricing"]; locale: Locale }) {
  const { compare } = copy;
  const limit = (value: number | null) => (value === null ? copy.unlimited : formatNumber(value, locale));
  const features = [...new Set(plans.flatMap((plan) => plan.features))].filter((key): key is PlanFeatureKey => key in copy.features);
  const shared = plans.every((plan) => plan.currency === plans[0].currency);
  const priced = (name: string) => (shared ? `${name} (${priceParts(0, plans[0].currency, locale).symbol})` : name);
  const price = (minor: number, { currency }: PublicPlan) => {
    if (!shared) return formatPrice(minor, currency, locale);
    const { value, number } = priceParts(minor, currency, locale);
    return number(value);
  };
  const rows: { name: string; of: (plan: PublicPlan) => string }[] = [
    { name: priced(compare.monthPrice), of: (plan) => price(plan.monthlyPrice, plan) },
    ...(plans.some((plan) => plan.yearlyPrice > 0)
      ? [{ name: priced(compare.yearPrice), of: (plan: PublicPlan) => (plan.yearlyPrice > 0 || plan.monthlyPrice === 0 ? price(plan.yearlyPrice, plan) : "–") }]
      : []),
    { name: copy.orders, of: (plan) => limit(plan.softOrderQuota) },
    { name: copy.funnels, of: (plan) => limit(plan.maxFunnelsPerMonth) },
    { name: copy.stores, of: (plan) => limit(plan.maxStores) },
  ];

  return (
    <details className="zp-compare" open>
      <summary>
        {compare.heading}
        <Plus size={20} />
      </summary>
      <table>
        <thead>
          <tr>
            <th scope="col">{compare.line}</th>
            {plans.map((plan) => (
              <th key={plan.id} scope="col">
                {plan.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <th scope="row">{row.name}</th>
              {plans.map((plan) => (
                <td key={plan.id}>{row.of(plan)}</td>
              ))}
            </tr>
          ))}
          {features.map((key) => (
            <tr key={key}>
              <th scope="row">{copy.features[key]}</th>
              {plans.map((plan) => (
                <td key={plan.id}>
                  {plan.features.includes(key) ? (
                    <>
                      <Check size={18} />
                      <span className="sr-only">{compare.yes}</span>
                    </>
                  ) : (
                    <>
                      <span aria-hidden>–</span>
                      <span className="sr-only">{compare.no}</span>
                    </>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
