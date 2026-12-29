import Link from "next/link";
import type { Question } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { Plus } from "./icons";

/**
 * Questions beside the way to ask another, on the home page and on the
 * pricing page. Native disclosures: each opens on its own, from the keyboard
 * too, and the answers are in the HTML; where the browser can animate to an
 * element's own height, an answer slides open (landing.css).
 */
export function Faq({
  heading,
  contactLink,
  items,
  locale,
}: {
  heading: string;
  contactLink: string;
  items: Question[];
  locale: Locale;
}) {
  return (
    <section className="lz-sec" id="faq" aria-labelledby="faq-heading">
      <div className="lz-in lz-faqwrap">
        <header className="lz-head">
          <h2 className="lz-h" id="faq-heading">
            {heading}
          </h2>
          <Link className="lz-link" href={`/${locale}/contact`}>
            {contactLink}
          </Link>
        </header>

        <div className="lz-faq">
          {items.map((item) => (
            <details key={item.question}>
              <summary>
                {item.question}
                <Plus size={20} />
              </summary>
              <div className="lz-faq__a">
                <p>{item.answer}</p>
                {item.link ? (
                  <Link className="lz-link" href={`/${locale}${item.link.href}`}>
                    {item.link.label}
                  </Link>
                ) : null}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
