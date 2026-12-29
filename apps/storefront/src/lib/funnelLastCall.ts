import type { PageTree } from "@store-builder/api-client";

/**
 * The button that ends a funnel page made to carry its own way on.
 *
 * Under every landing or sales page the store draws a "Continue" button, so a
 * page without one still leads somewhere. A page whose closing section is
 * marked `settings.lastCall` (the dashboard's ready funnel pages) already asks
 * for the order at its end: a second button right under it only asks twice.
 * The mark counts only while that section still holds a button the funnel can
 * follow, so a merchant who deletes the button gets "Continue" back.
 *
 * A page without the mark is every page made before it: nothing changes there.
 */
export interface LastCall {
  /** The button's element id, which the funnel's map may route on. */
  elementId: string;
  label: string;
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export function lastCallOf(tree: PageTree | null | undefined): LastCall | null {
  for (const section of tree?.sections ?? []) {
    const settings = section?.settings as { lastCall?: unknown; hidden?: unknown } | undefined;
    if (settings?.lastCall !== true || settings.hidden === true) continue;
    for (const row of section.rows ?? []) {
      for (const column of row?.columns ?? []) {
        for (const element of column?.elements ?? []) {
          const props = element?.props as Record<string, unknown> | undefined;
          if (element?.type === "button" && text(props?.label) && !text(props?.href)) return { elementId: element.id, label: text(props?.label) };
        }
      }
    }
  }
  return null;
}
