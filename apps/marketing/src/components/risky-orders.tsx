import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { Arrow } from "./icons";
import { ProductCut } from "./product-shot";
import { SectionHead } from "./section-head";

/**
 * The orders likely to come back, seen before they ship: the delivery chance
 * as the orders page shows it, at the size it is read there. A computer gets
 * the table, running off the end of the page where it does not fit, and a
 * phone the same orders as the dashboard's own cards.
 */
export function RiskyOrders({ copy, locale }: { copy: HomeCopy["risk"]; locale: Locale }) {
  return (
    <section className="lz-sec zm-risk" id="risk" aria-labelledby="risk-heading" data-section="risk">
      <div className="lz-in zm-risk__in">
        <div className="zm-risk__words">
          <SectionHead id="risk-heading" heading={copy.heading} lead={copy.lead} />
          <ul>
            {copy.points.map((point) => (
              <li key={point.title}>
                <h3>{point.title}</h3>
                <p>{point.body}</p>
              </li>
            ))}
          </ul>
          <a className="lz-link" href={`/${locale}/features#fraud`}>
            {copy.link}
            <Arrow size={18} className="lz-arrow" />
          </a>
        </div>

        <figure>
          <div className="zm-cut lz-rise zm-risk__table">
            <ProductCut cut="table" locale={locale} alt={copy.alt} />
          </div>
          <div className="zm-cut lz-rise zm-risk__cards">
            <ProductCut cut="cards" locale={locale} alt={copy.alt} />
          </div>
          <figcaption>{copy.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}
