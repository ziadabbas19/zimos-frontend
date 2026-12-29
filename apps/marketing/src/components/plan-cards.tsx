import { yearlyBreakdown } from "@store-builder/ui/plan-pricing";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionary";
import { fill, formatDays, formatMonths, formatNumber, formatPrice } from "@/lib/format";
import type { PayPerOrderPlan, PlanFeatureKey, PublicPlan } from "@/lib/plan-offer";
import { REGISTER_URL, registerUrlFor } from "@/lib/urls";
import { Check } from "./icons";
import { PayPerOrder } from "./pay-per-order";
import { PlanCompare } from "./plan-compare";
import { PlanFold } from "./plan-fold";
import { Price } from "./price";
import { Package, Person, Route, Store, Team } from "./signs";

type Copy = Dictionary["pricing"];

/** Whom a plan suits, by a sign: one person, a team, several stores. */
const SUITS = { solo: Person, team: Team, group: Store } as const;

/**
 * Whom a plan suits, read off the plan itself and never off its name or its
 * place: without team accounts it is run by one person; with them, by a
 * team; and with no limit on stores, by a company that has several.
 */
export function suitsWhom(plan: PublicPlan): keyof Copy["suits"] {
  if (!plan.features.includes("staff_accounts")) return "solo";
  return plan.maxStores === null ? "group" : "team";
}

/** How many months a year is paid for, when that is one whole number under twelve on every plan that is paid for: null otherwise. */
export function monthsPaid(plans: PublicPlan[]): number | null {
  const months = new Set(plans.filter((plan) => plan.monthlyPrice > 0).map((plan) => plan.yearlyPrice / plan.monthlyPrice));
  const [paid] = months;
  return months.size === 1 && Number.isInteger(paid) && paid > 0 && paid < 12 ? paid : null;
}

/** The home page names WhatsApp nowhere (the owner, 2026-12-29); the pricing page still says which plans confirm orders by it. */
const NOT_AT_HOME: PlanFeatureKey = "whatsapp_confirmation";

/** The features this site has a name for, in the console's order. A key added to the platform after this page is left out rather than shown raw. */
export const namedFeatures = (plan: PublicPlan, copy: Copy) => plan.features.filter((key): key is PlanFeatureKey => key in copy.features);

/**
 * The plans side by side, priced by the store, and under them pay per order:
 * the same on the home page and on the pricing page, which adds what a number
 * of orders comes to and the comparison line by line (`whole`).
 *
 * Every price, monthly and yearly, is in the HTML, so a reader, a payment
 * provider's reviewer or a search engine sees them without script; the
 * switch is two radio buttons and CSS (plans.css), so it works without script
 * too. Each plan's button goes to the dashboard's sign-up with the plan and
 * the cycle chosen.
 *
 * Everything said of a plan is worked out from what the API sends: what a
 * year saves is twelve monthly payments less the yearly price; a plan that
 * holds all the features of the one before it lists only what it adds, and
 * one that lists its own begins with what every plan has; no plan is called
 * the popular one. The first one's button is the filled one, on a dark card:
 * it is the way in, and three alike would point nowhere.
 */
export function PlanCards({
  plans,
  payPerOrder = null,
  copy,
  locale,
  idPrefix,
  headingLevel = 3,
  whole = false,
}: {
  plans: PublicPlan[];
  payPerOrder?: PayPerOrderPlan | null;
  copy: Copy;
  locale: Locale;
  /** Unique per instance on a page: the switch's inputs are found by id. */
  idPrefix: string;
  /** 2 on the pricing page, under its h1; 3 in the home page's pricing section. */
  headingLevel?: 2 | 3;
  whole?: boolean;
}) {
  const PlanHeading = headingLevel === 2 ? "h2" : "h3";
  const limit = (value: number | null) => (value === null ? copy.unlimited : formatNumber(value, locale));
  const showYearly = plans.some((plan) => plan.yearlyPrice > 0);
  // What a year at the yearly price saves on a plan; null when it saves nothing.
  const saving = (plan: PublicPlan) => {
    const year = yearlyBreakdown(plan);
    return year?.fullYear == null ? null : year.fullYear - plan.yearlyPrice;
  };
  const most = plans.reduce<PublicPlan | null>((best, plan) => ((saving(plan) ?? 0) > (best ? (saving(best) ?? 0) : 0) ? plan : best), null);
  const months = monthsPaid(plans);
  const yearly = months
    ? fill(copy.yearlyMonths, { months: formatMonths(months, locale) })
    : most && fill(copy.yearlySave, { amount: formatPrice(saving(most) ?? 0, most.currency, locale) });

  return (
    <div className="zp">
      {showYearly ? (
        <fieldset className="zp-cycle">
          <legend className="sr-only">{copy.billingCycle}</legend>
          <label>
            <input type="radio" name={`${idPrefix}-cycle`} defaultChecked className="sr-only" />
            {copy.monthly}
          </label>
          <label>
            <input type="radio" name={`${idPrefix}-cycle`} className="cycle-yearly sr-only" />
            {copy.yearly}
            {/* The space is for the label's name; the gap does the spacing. */}
            {yearly ? <> <span>{yearly}</span></> : null}
          </label>
        </fieldset>
      ) : null}

      {plans.length > 0 ? (
        <ul className="zp-plans" data-count={plans.length}>
          {plans.map((plan, i) => {
            const suits = suitsWhom(plan);
            const Suits = SUITS[suits];
            const headingId = `${idPrefix}-plan-${plan.id}`;
            const free = plan.monthlyPrice === 0;
            const both = showYearly && !free;
            const year = yearlyBreakdown(plan);
            const saved = saving(plan);
            const features = namedFeatures(plan, copy).filter((key) => whole || key !== NOT_AT_HOME);
            // The plan before it, when this one has all of its features and more.
            const before = i > 0 ? plans[i - 1] : null;
            const base = before && before.features.length > 0 && before.features.every((key) => plan.features.includes(key)) ? before : null;
            const listed = base ? features.filter((key) => !base.features.includes(key)) : features;
            return (
              <li key={plan.id} aria-labelledby={headingId} className={i === 0 ? "dark zp-lead" : undefined}>
                <div className="zp-who">
                  <span className="lz-sign">
                    <Suits />
                  </span>
                  <PlanHeading id={headingId}>{plan.name}</PlanHeading>
                  <p>{copy.suits[suits]}</p>
                </div>

                <div className="zp-price">
                  {free ? (
                    <p>
                      <strong>{copy.free}</strong>
                    </p>
                  ) : (
                    <div className={both ? "zp-m" : undefined}>
                      <Price minor={plan.monthlyPrice} currency={plan.currency} locale={locale} per={copy.perMonth} />
                      {both && plan.yearlyPrice > 0 ? <p>{fill(copy.orYearly, { year: formatPrice(plan.yearlyPrice, plan.currency, locale) })}</p> : null}
                    </div>
                  )}
                  {both ? (
                    <div className="zp-y">
                      <Price minor={plan.yearlyPrice} currency={plan.currency} locale={locale} per={copy.perYear} />
                      {year ? <p>{fill(copy.yearlyMonth, { month: formatPrice(year.perMonth, plan.currency, locale) })}</p> : null}
                      {saved === null ? null : <p className="zp-saves">{fill(copy.yearlySaving, { amount: formatPrice(saved, plan.currency, locale) })}</p>}
                    </div>
                  ) : null}
                  {/* A trial is said only when the console gives a plan one. */}
                  {plan.trialDays > 0 ? <p>{copy.trial.replace("{days}", formatDays(plan.trialDays, locale))}</p> : null}
                </div>

                {/* The first is open, to show what a plan holds. */}
                <PlanFold label={fill(copy.details, { plan: plan.name })} open={i === 0}>
                  {/* A free plan has one button, whichever cycle is chosen. */}
                  <div className="zp-buy">
                    <a href={registerUrlFor(plan.id, "monthly")} className={`lz-btn lz-btn--sm${i > 0 ? " lz-btn--line" : ""}${both ? " zp-m" : ""}`}>
                      {fill(copy.cta, { plan: plan.name })}
                    </a>
                    {both ? (
                      <a href={registerUrlFor(plan.id, "yearly")} className={`lz-btn lz-btn--sm${i > 0 ? " lz-btn--line" : ""} zp-y`}>
                        {fill(copy.cta, { plan: plan.name })}
                      </a>
                    ) : null}
                  </div>

                  <dl className="zp-limits">
                    <div>
                      <dt>
                        <Package size={18} />
                        {copy.orders}
                      </dt>
                      <dd>{limit(plan.softOrderQuota)}</dd>
                    </div>
                    <div>
                      <dt>
                        <Route size={18} />
                        {copy.funnels}
                      </dt>
                      <dd>{limit(plan.maxFunnelsPerMonth)}</dd>
                    </div>
                    <div>
                      <dt>
                        <Store size={18} />
                        {copy.stores}
                      </dt>
                      <dd>{limit(plan.maxStores)}</dd>
                      {plan.maxStores === 1 ? null : <dd className="zp-note">{copy.storesNote}</dd>}
                    </div>
                  </dl>

                  {listed.length > 0 || !base ? (
                    <div className="zp-has">
                      <p>{base ? fill(copy.includesMore, { plan: base.name }) : copy.includes}</p>
                      <ul>
                        {(base ? [] : copy.everyPlan).map((name) => (
                          <li key={name}>
                            <Check size={18} />
                            <span>{name}</span>
                          </li>
                        ))}
                        {listed.map((key) => (
                          <li key={key}>
                            <Check size={18} />
                            <span>
                              {copy.features[key]} {copy.featureNotes[key] ? <small>{copy.featureNotes[key]}</small> : null}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </PlanFold>
              </li>
            );
          })}
        </ul>
      ) : null}

      {payPerOrder ? (
        <PayPerOrder plan={payPerOrder} plans={plans} withCost={whole} copy={copy} locale={locale} idPrefix={idPrefix} PlanHeading={PlanHeading} />
      ) : null}

      {whole && plans.length > 1 ? <PlanCompare plans={plans} copy={copy} locale={locale} /> : null}
    </div>
  );
}

/** The plans are not published yet (or the API is out of reach): said kindly, never as an error. */
export function PricesComingSoon({ copy }: { copy: Copy }) {
  return (
    <div className="zp-soon">
      <p>
        <strong>{copy.comingSoon}</strong>
      </p>
      <p>{copy.comingSoonBody}</p>
      <a href={REGISTER_URL} className="lz-btn">
        {copy.comingSoonCta}
      </a>
    </div>
  );
}
