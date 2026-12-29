import { GROWTH_SCREENS, type GrowthScreen, type HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { formatPrice, priceParts } from "@/lib/format";
import { LAB_PRICE, OFFER_ADDS, SAMPLE_OFFERS } from "@/lib/sample-store";
import { Good, Ticked } from "./deal-parts";
import { Arrow } from "./icons";
import { Keyed } from "./keyed";
import { PlanTag, type PlanNotes } from "./plan-tag";
import { SectionHead } from "./section-head";
import { SwipeRow } from "./swipe-row";

/**
 * An offer as the customer meets it, drawn with little in it: what is sold
 * large, then the choice and its price. One picture to a screen reader, which
 * is told all of it at once.
 */
function Deal({ id, copy, locale }: { id: GrowthScreen; copy: HomeCopy["growth"]; locale: Locale }) {
  const { drawn } = copy;
  const price = (pounds: number) => <bdi>{formatPrice(pounds * 100, "EGP", locale)}</bdi>;
  const { cases, caseWithPhone, charger } = SAMPLE_OFFERS;
  return (
    <div className="zm-deal lz-rise" role="img" aria-label={copy.screens[id].alt}>
      {id === "offer" && (
        <>
          <div className="zm-deal__goods">
            <Good name="iphone" />
            <Good name="case" />
            <Good name="case" />
          </div>
          {cases.map((now, i) => {
            const saved = cases[0] * (i + 1) - now;
            return (
              <p key={now} className={`zm-deal__row${i === 1 ? " is-on" : ""}`}>
                <i className="zm-deal__dot" />
                <span>
                  {drawn.counts[i]}
                  {saved > 0 && (
                    <small>
                      {drawn.save} {price(saved)}
                    </small>
                  )}
                </span>
                <b>{price(now)}</b>
              </p>
            );
          })}
        </>
      )}
      {id === "form" && (
        <>
          <div className="zm-deal__goods">
            <Good name="iphone" />
            <em>+</em>
            <Good name="case" />
          </div>
          <p className="zm-deal__row">
            <span>{drawn.phone}</span>
            <b>{price(LAB_PRICE)}</b>
          </p>
          <Ticked as="is-on">
            <span>{drawn.case}</span>
            <s>{price(cases[0])}</s>
            <b>{price(caseWithPhone)}</b>
          </Ticked>
          <p className="zm-deal__row is-sum">
            <span>{drawn.total}</span>
            <b>{price(LAB_PRICE + caseWithPhone)}</b>
          </p>
        </>
      )}
      {id === "after" && (
        <>
          <div className="zm-deal__goods">
            <Good name="iphone" />
            <em>+</em>
            <Good name="charger" />
          </div>
          <Ticked as="is-done">
            <span>{drawn.ordered}</span>
          </Ticked>
          <p className="zm-deal__row">
            <span>{drawn.charger}</span>
            <s>{price(charger.before)}</s>
            <b>{price(charger.now)}</b>
          </p>
          <p className="zm-deal__add">{drawn.add}</p>
        </>
      )}
    </div>
  );
}

/** What an offer adds to the order, the number large: "+360", with its sign on the left in both languages. */
function Adds({ pounds, words, locale }: { pounds: number; words: string; locale: Locale }) {
  const { value, symbol, number } = priceParts(pounds * 100, "EGP", locale);
  return (
    <p className="zm-grow__adds">
      <strong className="ltr">+{number(value)}</strong> {symbol} {words}
    </p>
  );
}

/**
 * Three offers around one phone, as the customer meets them: a lower price
 * for more pieces, an add-on in the order form, one more offer after it; over
 * each, what it adds to the order. On a phone they are a row to swipe. Then
 * what becomes of whoever left before ordering.
 */
export function GrowthTools({ copy, locale, notes }: { copy: HomeCopy["growth"]; locale: Locale; notes: PlanNotes }) {
  return (
    <section className="zm-grow" id="growth" aria-labelledby="growth-heading" data-section="growth">
      <div className="zm-grow__band">
        <div className="lz-in zm-grow__in">
          <SectionHead id="growth-heading" heading={copy.heading} lead={copy.lead} />

          <SwipeRow className="zm-grow__row" aria-label={copy.rowLabel}>
            {GROWTH_SCREENS.map((id) => (
              <figure key={id}>
                <figcaption>
                  <Adds pounds={OFFER_ADDS[id]} words={copy.adds} locale={locale} />
                  <h3>{copy.screens[id].title}</h3>
                  <p>
                    <Keyed text={copy.screens[id].body} />
                  </p>
                </figcaption>
                <Deal id={id} copy={copy} locale={locale} />
              </figure>
            ))}
          </SwipeRow>

          <div className="zm-grow__lost">
            <div>
              <h3>{copy.lost.title}</h3>
              <PlanTag plan={copy.lost.plan} notes={notes} />
            </div>
            <p>
              <Keyed text={copy.lost.body} />
            </p>
            <a className="lz-link" href={`/${locale}/features#marketing`}>
              {copy.link}
              <Arrow size={18} className="lz-arrow" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
