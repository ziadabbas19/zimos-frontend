import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { AskStore } from "./ask-store";
import { Check } from "./icons";
import { PlanTag, type PlanNotes } from "./plan-tag";
import { SectionHead } from "./section-head";

/**
 * The store run from a chat in Claude or ChatGPT, right after the tools it is
 * joined to (the owner, 2026-12-29): what to ask for and what comes of it
 * (ask-store.tsx), how it is connected, and what it is kept from. Said as the
 * dashboard's Home says it, and only what the connection does (backend
 * modules/mcp).
 */
export function Assistant({ copy, locale, notes }: { copy: HomeCopy["assistant"]; locale: Locale; notes: PlanNotes }) {
  return (
    <section className="lz-sec" id="assistant" aria-labelledby="assistant-heading" data-section="assistant">
      <div className="lz-in">
        <SectionHead id="assistant-heading" heading={copy.heading} lead={copy.lead} />
        <AskStore copy={copy} locale={locale} />

        <div className="zm-join">
          <h3>
            {copy.connect.heading} <PlanTag plan={copy.plan} notes={notes} />
          </h3>
          <ol>
            {copy.connect.steps.map((step) => (
              <li key={step.title}>
                <b>{step.title}</b>
                <span>{step.body}</span>
              </li>
            ))}
          </ol>
          <ul>
            {copy.facts.map((fact) => (
              <li key={fact}>
                <Check size={18} />
                {fact}
              </li>
            ))}
          </ul>
          <p>{copy.note}</p>
        </div>
      </div>
    </section>
  );
}
