import type { Dictionary } from "@/i18n/dictionary";
import { SectionHead } from "./section-head";

/**
 * What ZIMOS is and what is sold, in plain words: a SaaS platform for
 * building online stores, paid for as a monthly or yearly subscription —
 * or per order, while the pricing page shows that plan (`payPerOrder`).
 * Under the prices on the pricing page.
 */
export function Service({ copy, payPerOrder = false }: { copy: Dictionary["service"]; payPerOrder?: boolean }) {
  return (
    <section className="lz-sec" id="service" aria-labelledby="service-heading">
      <div className="lz-in">
        <SectionHead id="service-heading" heading={copy.heading} lead={payPerOrder ? copy.bodyWithPayPerOrder : copy.body} />

        <div className="lz-facts">
          {copy.points.map((point) => (
            <div key={point.title}>
              <h3>{point.title}</h3>
              <p>{payPerOrder && point.withPayPerOrder ? point.withPayPerOrder : point.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
