import type { Website } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useCachedAsync } from "@/lib/useCachedAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { currentSiteOf, loadSiteFacts, type SiteFacts } from "./siteFacts";

/** What is kept of the site's one extra call, with the site it belongs to. */
interface FactsOf {
  siteId: string;
  facts: SiteFacts | null;
}

/**
 * The store's sites, the one shoppers see among them, and what that one holds
 * (its pages, its edits waiting, its home page to draw). «محرر المتجر» and its
 * «الصفحات» tab both read it, under the same keys, so going from one to the
 * other shows at once and refreshes behind.
 */
export function useStoreSite() {
  const workspaceId = useWorkspaceId();
  const sites = useCachedAsync<Website[]>(`website:sites:${workspaceId}`, () => apiClient.listWebsites(workspaceId), [workspaceId]);
  const list = sites.data ?? [];
  const current = currentSiteOf(list);
  const currentId = current?.id ?? null;
  // Never in the way: the page stands on the list row until this arrives, and without it if it fails.
  const details = useCachedAsync<FactsOf | null>(
    currentId ? `website:facts:${workspaceId}:${currentId}` : null,
    () =>
      currentId
        ? loadSiteFacts(workspaceId, currentId).then(
            (facts): FactsOf => ({ siteId: currentId, facts }),
            (): FactsOf => ({ siteId: currentId, facts: null })
          )
        : Promise.resolve(null),
    [workspaceId, currentId]
  );
  const known = details.data && details.data.siteId === currentId ? details.data : null;
  return {
    sites,
    list,
    current,
    facts: known?.facts ?? null,
    /** The site's own call failed: there is a site, but its pages are not known. */
    factsFailed: known !== null && known.facts === null,
    refreshFacts: details.refresh,
  };
}
