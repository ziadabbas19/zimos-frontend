import type { PageTree } from "@store-builder/api-client";
import type { UiFunnel } from "./funnelAdapter";
import { STARTER_EXAMPLES, STARTER_TITLES } from "./funnelPages";

/**
 * The example text a ready funnel comes with ("Write the first benefit"). It
 * is written to the merchant, so a page that still holds some of it is not
 * ready for a shopper: the editor names those pages before a publish.
 */

/** How many of the page's texts are still the starter's example, word for word. */
export function starterTextCount(tree: PageTree | null | undefined): number {
  let found = 0;
  const visit = (value: unknown) => {
    if (typeof value === "string") {
      if (STARTER_EXAMPLES.has(value.trim())) found++;
    } else if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object") Object.values(value).forEach(visit);
  };
  visit(tree?.sections ?? []);
  return found;
}

export interface StarterTextStep {
  key: string;
  name: string;
  count: number;
}

/** The funnel's steps whose page still holds example text, in the funnel's order. */
export function starterTextSteps(funnel: UiFunnel): StarterTextStep[] {
  return funnel.steps.map((s) => ({ key: s.key, name: s.name, count: starterTextCount(s.tree) })).filter((s) => s.count > 0);
}

/** The page with the product's name where the starter asks the merchant to write it (the opening headline). */
export function withProductName<T extends Record<string, unknown>>(tree: T, name: string): T {
  const fill = (value: unknown): unknown => {
    if (typeof value === "string") return STARTER_TITLES.has(value.trim()) ? name : value;
    if (Array.isArray(value)) return value.map(fill);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, fill(inner)]));
    return value;
  };
  return name.trim() ? ({ ...tree, sections: fill(tree.sections) } as T) : tree;
}
