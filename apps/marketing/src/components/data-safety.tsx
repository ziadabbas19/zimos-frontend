import { getFeatures } from "@/content/features";
import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { Arrow } from "./icons";
import { Keyed } from "./keyed";
import { PlanTag, type PlanNotes } from "./plan-tag";
import { RoleGrid } from "./role-grid";
import { SectionHead } from "./section-head";
import { FileDown, Lock, Shield, Team } from "./signs";

const SIGNS = {
  private: [Lock, ""],
  export: [FileDown, " is-good"],
  account: [Shield, " is-gold"],
  team: [Team, ""],
} as const;

/** Whose the data is and what keeps it: four facts that hold today, the last with the way to what each role of a team opens; and those roles, drawn. */
export function DataSafety({ copy, locale, notes }: { copy: HomeCopy["safety"]; locale: Locale; notes: PlanNotes }) {
  return (
    <section className="lz-sec" id="security" aria-labelledby="security-heading" data-section="security">
      <div className="lz-in">
        <SectionHead id="security-heading" heading={copy.heading} />

        <ul className="zm-facts">
          {copy.facts.map((fact) => {
            const [Sign, tone] = SIGNS[fact.id];
            return (
              <li key={fact.id}>
                <span className={`lz-sign${tone}`}>
                  <Sign />
                </span>
                <h3>{fact.title}</h3>
                <p>
                  <Keyed text={fact.body} />
                </p>
                <PlanTag plan={fact.plan} notes={notes} />
                {fact.link ? (
                  <a className="lz-link" href={`/${locale}${fact.link.href}`}>
                    {fact.link.label}
                    <Arrow size={18} className="lz-arrow" />
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
        <RoleGrid copy={getFeatures(locale).roles} />
      </div>
    </section>
  );
}
