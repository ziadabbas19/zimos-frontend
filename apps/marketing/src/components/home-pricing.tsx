import Link from "next/link";
import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionary";
import type { PublicOffer } from "@/lib/plan-offer";
import { Arrow } from "./icons";
import { LivePlans } from "./live-plans";
import { PricesComingSoon } from "./plan-cards";
import { PaymentNote } from "./pricing";
import { SectionHead } from "./section-head";

/**
 * What it costs, on the home page itself: the plans on offer as the pricing
 * page shows them (plan-cards.tsx), read from the API with the page and read
 * again in the browser on every visit, so every figure is the platform's own;
 * then the way to the comparison and the cost of a number of orders, how
 * payment works and the refund policy, and a person to write to for a store
 * that already sells a lot (`talkHref`: the console's WhatsApp).
 */
export function HomePricing({
  copy,
  words,
  offer,
  locale,
  talkHref,
}: {
  copy: HomeCopy["pricing"];
  words: Dictionary["pricing"];
  offer: PublicOffer | null;
  locale: Locale;
  talkHref: string;
}) {
  return (
    <section className="lz-band" id="pricing" aria-labelledby="pricing-heading">
      <div className="lz-in">
        <SectionHead id="pricing-heading" heading={copy.heading} lead={copy.lead} />
        <LivePlans initial={offer} copy={words} locale={locale} idPrefix="home-pricing" empty={<PricesComingSoon copy={words} />} />
        <div className="zp-ends">
          <Link className="lz-link" href={`/${locale}/pricing`}>
            {words.seeAll}
            <Arrow size={18} className="lz-arrow" />
          </Link>
          <p>
            {copy.talk.question}{" "}
            <a className="lz-link" href={talkHref}>
              {copy.talk.link}
            </a>
          </p>
        </div>
        <PaymentNote copy={words} locale={locale} />
      </div>
    </section>
  );
}
