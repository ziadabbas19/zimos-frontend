import type { Website } from "@store-builder/api-client";

/** What the dashboard calls a kept copy: the merchant's own name for it, else the site's. */
export function copyNameOf(site: Pick<Website, "name" | "copyName">): string {
  return site.copyName || site.name;
}

/** The kept copies, the last one saved first. */
export function copiesInOrder(sites: ReadonlyArray<Website>): Website[] {
  return [...sites].sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0));
}
