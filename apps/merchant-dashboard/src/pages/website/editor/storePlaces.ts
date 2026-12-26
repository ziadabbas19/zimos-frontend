import type { CollectionSummary } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";

/**
 * The store's collections for every list the editor picks one from (a link, a
 * product band, the check before publishing), shared for a
 * minute: a merchant goes to the catalog and comes back, and finds what they
 * made there. `fresh` asks again (the check before publishing). A failed
 * answer is not kept.
 */
const KEPT_MS = 60_000;
const asked = new Map<string, { at: number; pending: Promise<CollectionSummary[]> }>();

export function loadCollections(workspaceId: string, { fresh = false }: { fresh?: boolean } = {}): Promise<CollectionSummary[]> {
  const kept = asked.get(workspaceId);
  if (kept && !fresh && Date.now() - kept.at < KEPT_MS) return kept.pending;
  const entry = { at: Date.now(), pending: apiClient.listCollections(workspaceId) };
  entry.pending.catch(() => {
    if (asked.get(workspaceId) === entry) asked.delete(workspaceId);
  });
  asked.set(workspaceId, entry);
  return entry.pending;
}

/** The collections with nothing to show: neither they nor the ones inside them hold a product. */
export function emptyCollections(collections: CollectionSummary[]): Set<string> {
  const filled = new Set<string>();
  const byId = new Map(collections.map((c) => [c.id, c]));
  for (const collection of collections) {
    // No count (an older API): not called empty.
    if (collection.productCount === 0) continue;
    for (let at: CollectionSummary | undefined = collection; at && !filled.has(at.id); at = at.parentId ? byId.get(at.parentId) : undefined) filled.add(at.id);
  }
  return new Set(collections.filter((c) => !filled.has(c.id)).map((c) => c.id));
}
