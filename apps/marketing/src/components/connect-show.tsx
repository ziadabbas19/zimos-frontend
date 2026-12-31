import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/lib/format";
import { plansWith } from "@/lib/plan-offer";
import { getPublicOffer } from "@/lib/plans";
import { Check } from "./duo-icons";
import { AskStore, ConnectTools } from "./home-lazy";
import { Keyed } from "./keyed";
import { SectionLabel } from "./section-label";

/**
 * What a store is joined to, in one section: six tools around the ZIMOS mark
 * with an example of each (connect-tools.tsx), then the store run from a chat
 * with Claude or ChatGPT (ask-store.tsx), with what that chat is kept from.
 *
 * Only some plans have the chat: their names stand beside its title, read
 * from the API's list as the plan cards are, so a plan changed in the console
 * is not contradicted here. Nothing where every plan has it, or while no plan
 * can be read.
 */
export async function ConnectShow({ copy, locale }: { copy: Dictionary["connect"]; locale: Locale }) {
  const plans = plansWith(await getPublicOffer(), "api_access", locale);
  const { assistant, tools, toolsLabel, exampleLabel } = copy;

  return (
    <section className="zm-sec" id="integrations" aria-labelledby="zm-connect" data-section="integrations">
      <div className="zm-in">
        <header className="zm-sh rv">
          <SectionLabel n="07" text={copy.kicker} />
          <h2 id="zm-connect">{copy.heading}</h2>
          <p>
            <Keyed text={copy.intro} />
          </p>
        </header>

        <ConnectTools copy={{ tools, toolsLabel, exampleLabel }} />

        <div className="zm-chatbox" id="assistant">
          <header className="rv">
            <h3>{assistant.heading}</h3>
            {plans ? <small>{fill(assistant.onPlans, { plans })}</small> : null}
            <p>
              <Keyed text={assistant.intro} />
            </p>
          </header>
          <AskStore copy={assistant} exampleLabel={exampleLabel} locale={locale} />
          <ul className="zm-facts">
            {assistant.facts.map((fact) => (
              <li key={fact}>
                <Check size={16} />
                {fact}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
