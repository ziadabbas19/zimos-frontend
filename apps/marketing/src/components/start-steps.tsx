import type { HomeCopy } from "@/content/home";
import { REGISTER_URL } from "@/lib/urls";
import { SectionHead } from "./section-head";
import { NewUser, Package, Rocket, Template, Truck } from "./signs";

/** One for each step, in their order. */
const SIGNS = [NewUser, Template, Package, Truck, Rocket] as const;

/**
 * From an account to a live store, in the five steps the sign-up and the
 * dashboard take. The line over them says which cost nothing and which one is
 * paid for: a store is built and previewed whole before its plan is chosen.
 */
export function StartSteps({ copy }: { copy: HomeCopy["start"] }) {
  const last = copy.steps.length - 1;

  return (
    <section className="lz-sec" id="start" aria-labelledby="start-heading" data-section="start">
      <div className="lz-in">
        <SectionHead id="start-heading" heading={copy.heading} />
        <ol className="zm-start">
          {copy.steps.map((step, i) => {
            const Sign = SIGNS[i];
            return (
              <li key={step.title} className={i === last ? "is-paid" : undefined}>
                {i === 0 || i === last ? <p className="zm-start__line">{i === last ? copy.paid : copy.free}</p> : null}
                <span className={`lz-sign${i === last ? " is-gold" : ""}`}>
                  <Sign />
                </span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            );
          })}
        </ol>
        <a className="lz-btn" href={REGISTER_URL}>
          {copy.cta}
        </a>
      </div>
    </section>
  );
}
