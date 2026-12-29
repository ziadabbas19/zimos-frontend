/* eslint-disable @next/next/no-img-element -- the templates' own pictures, already sized and compressed. */
import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { heroShot } from "@/lib/store-shots";
import { LOGIN_URL, REGISTER_URL } from "@/lib/urls";

const STORES = ["26", "19", "25"] as const;

/** The closing band of a page: the way in once more, what an account asks for, and the way back for whoever has one; and three stores on phones, the answer to what it asks: the merchants' own two, and a café's between them. */
export function FinalCta({ copy, locale }: { copy: HomeCopy["final"]; locale: Locale }) {
  return (
    <section className="dark lz-panel lz-end" data-ground="dark" aria-labelledby="final-cta-heading" data-section="final-cta">
      <div className="lz-in lz-end__in">
        <div>
          <h2 id="final-cta-heading">{copy.heading}</h2>
          <p>{copy.body}</p>
        </div>
        <div className="lz-end__ways">
          <a className="lz-btn lz-btn--white" href={REGISTER_URL}>
            {copy.primaryCta}
          </a>
          <a className="lz-link" href={LOGIN_URL}>
            {copy.secondaryCta}
          </a>
        </div>
        <div className="lz-end__stores" aria-hidden>
          {STORES.map((look) => (
            <img key={look} src={heroShot(look, locale, "phone")} width={260} height={520} alt="" loading="lazy" decoding="async" />
          ))}
        </div>
      </div>
    </section>
  );
}
