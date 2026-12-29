import type { Locale } from "@/i18n/config";
import type { FeaturesCopy, FeatureSectionId } from "@/content/features";
import { SCREENS, type Screen } from "@/lib/product-shots";
import { ProductShot } from "./product-shot";
import { TeamRoles } from "./team-roles";

/** The subjects that have a screen of their own among the product's pictures (lib/product-shots.ts). */
const SECTION_SHOT: Partial<Record<FeatureSectionId, Screen>> = {
  store: "editor",
  orders: "orders",
  marketing: "ads",
  reports: "profit",
};

/**
 * One subject of /features: its name and a line, the screen it happens on
 * where there is one, then its features. The `data-ft-*` marks are what the
 * bar's search (features-nav.tsx) shows and hides.
 */
export function FeatureSection({ id, copy, locale }: { id: FeatureSectionId; copy: FeaturesCopy; locale: Locale }) {
  const section = copy.sections[id];
  const shot = SECTION_SHOT[id];

  return (
    <section id={id} className="ft-sec" aria-labelledby={`ft-${id}`} data-ft-section>
      <header className="ft-sec__head" data-ft-head>
        <h2 id={`ft-${id}`}>{section.title}</h2>
        <p>{section.intro}</p>
      </header>

      {shot && section.shot ? (
        <figure className="ft-shot" data-ft-extra>
          <div>
            <ProductShot
              screen={shot}
              device="phone"
              locale={locale}
              alt={section.shot}
              sizes="100vw"
              deskFrom={{ media: "(min-width: 640px)", sizes: "(min-width: 1024px) 57rem, 95vw" }}
            />
          </div>
          <figcaption>{copy.shotNote[SCREENS[shot].live ? "live" : "sample"]}</figcaption>
        </figure>
      ) : null}

      <ul className="ft-items">
        {id === "team" ? <TeamRoles copy={copy.roles} /> : null}
        {section.items.map((item) => (
          <li key={item.title} data-ft-card data-ft-also={item.also}>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
