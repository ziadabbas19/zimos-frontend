import { storeDesignDomainsOverview, type StoreDomain } from "@store-builder/api-client";
import { useWorkspace } from "@/context/WorkspaceContext";
import { apiClient } from "@/lib/apiClient";
import { CUSTOM_DOMAINS_ENABLED } from "@/lib/features";
import { storeUrl } from "@/lib/storeAddress";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";

/** A merchant domain the storefront serves right now: what its proxy redirects every other host to. */
function liveDomain(domains: StoreDomain[]): string | null {
  const primary = domains.find((d) => d.isPrimary && d.status === "active" && d.sslStatus === "issued" && !d.suspended);
  return primary ? primary.hostname : null;
}

/**
 * Where the store's pages are served: its primary merchant domain once that is
 * live (only while custom domains are on), otherwise `https://<slug>.<root>`,
 * which the storefront sends on to the primary domain for a member who may not
 * read the domains. Every link a merchant hands out starts with it.
 */
export function useStoreBaseUrl(): string | null {
  const workspaceId = useWorkspaceId();
  const { currentWorkspace } = useWorkspace();
  const domains = useAsync(
    () => (CUSTOM_DOMAINS_ENABLED ? storeDesignDomainsOverview(apiClient, workspaceId).catch(() => null) : Promise.resolve(null)),
    [workspaceId]
  );
  const host = domains.data ? liveDomain(domains.data.domains) : null;
  if (host) return `https://${host}`;
  return currentWorkspace?.slug ? storeUrl(currentWorkspace.slug) : null;
}
