import type { CollectionSummary } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";

/**
 * The store's collections for every list the editor picks one from (a link, a
 * product band, the check before publishing), asked for once per store while
 * the editor is open. A failed answer is not kept.
 */
const asked = new Map<string, Promise<CollectionSummary[]>>();

export function loadCollections(workspaceId: string): Promise<CollectionSummary[]> {
  let pending = asked.get(workspaceId);
  if (!pending) {
    pending = apiClient.listCollections(workspaceId);
    pending.catch(() => asked.delete(workspaceId));
    asked.set(workspaceId, pending);
  }
  return pending;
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
