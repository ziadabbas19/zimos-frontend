import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import type { PublicOffer } from "@/lib/plan-offer";
import { REGISTER_URL } from "@/lib/urls";
import { HeroThroat } from "./hero-throat";
import { Keyed } from "./keyed";
import { Price } from "./price";
import { StoreStage } from "./store-stage";
import { StoreWall } from "./store-wall";

/**
 * What it costs: what is free first, then the lowest monthly price and the
 * fee of one order, as the console has them now, each large enough to be read
 * before the words around it.
 */
function Terms({ copy, offer, locale }: { copy: HomeCopy["hero"]["terms"]; offer: PublicOffer | null; locale: Locale }) {
  const paid = (offer?.plans ?? []).filter((plan) => plan.monthlyPrice > 0);
  const lowest = paid.length > 0 ? paid.reduce((a, b) => (b.monthlyPrice < a.monthlyPrice ? b : a)) : null;
  const order = offer?.payPerOrder;
  return (
    <div className="zm-hero__terms">
      <p>
        <Keyed text={copy.free} />
      </p>
      {lowest ? (
        <div>
          <span>{copy.from}</span> <Price minor={lowest.monthlyPrice} currency={lowest.currency} locale={locale} per={copy.month} />
          {order ? (
            <>
              {" "}
              <span>{copy.or}</span> <Price minor={order.feePerOrder} currency={order.currency} locale={locale} per={copy.order} />
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The page's opening, on a dark ground in both themes with a wall of stores
 * behind it (store-wall.tsx): what a merchant makes here, the two ways on and what it comes to, then the threads of every place
 * a customer comes from, gathered at the mark (hero-throat.tsx). Whole stores
 * come up over the ground's edge, a kind at a time, each on a computer and on
 * a phone (store-stage.tsx).
 */
export function Hero({
  copy,
  templates,
  locale,
  offer,
}: {
  copy: HomeCopy["hero"];
  templates: HomeCopy["templates"];
  locale: Locale;
  offer: PublicOffer | null;
}) {
  return (
    <section className="zm-hero" aria-labelledby="hero-heading" data-section="hero">
      <div className="dark lz-panel zm-hero__ground" data-ground="dark">
        <StoreWall locale={locale} />
        <div className="lz-in zm-hero__copy">
          <h1 id="hero-heading">
            {copy.title[0]} <span>{copy.title[1]}</span>
          </h1>
          <p className="zm-hero__body">
            <Keyed text={copy.body} />
          </p>
          <div className="lz-ctas">
            <a className="lz-btn" href={REGISTER_URL}>
              {copy.primaryCta}
            </a>
            <a className="lz-btn lz-btn--line" href="#templates">
              {copy.secondaryCta}
            </a>
          </div>
          <Terms copy={copy.terms} offer={offer} locale={locale} />
        </div>
        <HeroThroat copy={copy.flow} />
      </div>
      <div className="lz-in">
        <StoreStage copy={copy} templates={templates} locale={locale} />
      </div>
    </section>
  );
}
