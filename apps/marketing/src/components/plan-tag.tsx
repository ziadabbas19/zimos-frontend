import type { Locale } from "@/i18n/config";
import { fill } from "@/lib/format";
import { plansWith, type PlanFeatureKey, type PublicOffer } from "@/lib/plan-offer";

/** What a tag needs to name the plans: the offer the page was built with, and the words around the names ("{plans}"). */
export interface PlanNotes {
  offer: PublicOffer | null;
  label: string;
  locale: Locale;
}

/**
 * Beside a thing only some plans have: their names, read from the API's list
 * as the cards are, so a plan changed in the console is not contradicted
 * here. Nothing where every plan has it, or while no plan can be read.
 */
export function PlanTag({ plan, notes }: { plan?: PlanFeatureKey; notes: PlanNotes }) {
  const plans = plan ? plansWith(notes.offer, plan, notes.locale) : null;
  return plans ? <small className="lz-plans">{fill(notes.label, { plans })}</small> : null;
}
