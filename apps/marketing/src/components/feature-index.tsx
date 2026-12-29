import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { FeatureArt } from "./feature-art";
import { Arrow } from "./icons";
import { SectionHead } from "./section-head";

/**
 * What the platform does, by outcome (build, sell, manage, grow, analyse): a
 * picture of each and one line on what it comes to for the merchant. The
 * whole card opens its part of the features page, where every item is listed
 * and explained.
 */
export function FeatureIndex({ copy, locale }: { copy: HomeCopy["features"]; locale: Locale }) {
  return (
    <section className="lz-sec" id="benefits" aria-labelledby="benefits-heading" data-section="features">
      <div className="lz-in">
        <SectionHead id="benefits-heading" heading={copy.heading} />

        <div className="zm-index">
          {copy.groups.map((group) => (
            <div key={group.id}>
              <FeatureArt id={group.id} copy={copy} alt={group.alt} />
              <h3>
                <a href={`/${locale}/features#${group.section}`}>
                  {group.title}
                  <Arrow size={22} className="lz-arrow" />
                </a>
              </h3>
              <p>{group.gain}</p>
            </div>
          ))}
        </div>

        <a className="lz-link" href={`/${locale}/features`}>
          {copy.link}
          <Arrow size={18} className="lz-arrow" />
        </a>
      </div>
    </section>
  );
}
