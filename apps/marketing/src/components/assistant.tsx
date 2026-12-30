import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { AskStore } from "./ask-store";
import { Check } from "./icons";
import { PlanTag, type PlanNotes } from "./plan-tag";
import { SectionHead } from "./section-head";

/**
 * The store run from a chat in Claude or ChatGPT, right after the tools it is
 * joined to (the owner, 2026-12-29): what to ask for and what comes of it
 * (ask-store.tsx), and what it is kept from. How it is connected is asked for
 * and answered among the questions. Said as the
 * dashboard's Home says it, and only what the connection does (backend
 * modules/mcp).
 */
export function Assistant({ copy, locale, notes }: { copy: HomeCopy["assistant"]; locale: Locale; notes: PlanNotes }) {
  return (
    <section className="lz-sec" id="assistant" aria-labelledby="assistant-heading" data-section="assistant">
      <div className="lz-in">
        <SectionHead id="assistant-heading" heading={copy.heading} lead={copy.lead} />
        <PlanTag plan={copy.plan} notes={notes} />
        <AskStore copy={copy} locale={locale} />

        <ul className="zm-kept">
          {copy.facts.map((fact) => (
            <li key={fact}>
              <Check size={18} />
              {fact}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
