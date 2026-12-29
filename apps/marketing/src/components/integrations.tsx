/* eslint-disable @next/next/no-img-element -- small marks, already sized and compressed. */
import type { HomeCopy } from "@/content/home";
import { ConnectTools } from "./connect-tools";
import { PlanTag, type PlanNotes } from "./plan-tag";
import { SectionHead } from "./section-head";

/** The one mark that is the name itself, written out. */
const WORDMARK = "instapay.png";

/**
 * What the platform works with: six tools to open one by one
 * (connect-tools.tsx), then the whole list, by what it is for, open under
 * them (the owner, 2026-12-29). Each of its lines ends with how
 * it is joined (built in, directly, by a link you paste, by hand), so nothing
 * done by hand reads as a connection. Shipping companies and payment gateways
 * are said in words and never by name (the owner, 2026-10-28); the marks are
 * the ones in public/integrations.
 */
export function Integrations({ copy, notes }: { copy: HomeCopy["integrations"]; notes: PlanNotes }) {
  return (
    <section className="dark lz-panel zm-hub" data-ground="dark" id="integrations" aria-labelledby="integrations-heading" data-section="integrations">
      <div className="lz-in">
        <SectionHead id="integrations-heading" heading={copy.heading} lead={copy.lead} />

        <ConnectTools copy={copy} notes={notes} />

        <div className="zm-worksall">
          <h3>{copy.all}</h3>
          <div className="zm-works">
            {copy.groups.map((group) => (
              <div key={group.title}>
                <h4>{group.title}</h4>
                <ul>
                  {group.rows.map((row) => (
                    <li key={row.way} data-way={row.way}>
                      <div>
                        {row.items.map((item) => (
                          <span key={item.name}>
                            {item.mark === WORDMARK ? (
                              <img src={`/integrations/${WORDMARK}`} width={93} height={12} alt={item.name} loading="lazy" decoding="async" />
                            ) : (
                              <>
                                {item.mark ? <img src={`/integrations/${item.mark}`} width={20} height={20} alt="" loading="lazy" decoding="async" /> : null}
                                {item.href ? <a href={item.href}>{item.name}</a> : item.name}
                              </>
                            )}
                          </span>
                        ))}
                        <PlanTag plan={row.plan} notes={notes} />
                      </div>
                      <small>{copy.ways[row.way]}</small>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
