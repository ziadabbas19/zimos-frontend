import { storePrimaryHost } from "@store-builder/api-client";
import { useWorkspace } from "@/context/WorkspaceContext";
import { apiClient } from "@/lib/apiClient";
import { CUSTOM_DOMAINS_ENABLED } from "@/lib/features";
import { storeHost, storeUrl } from "@/lib/storeAddress";
import { useAsync } from "@/lib/useAsync";

/**
 * The store's own domain once it is live, or null: none yet, or custom domains
 * off. Asked the way the storefront asks before sending a shopper on to it: the
 * address is public, so a member who may not manage the domains gets it too.
 */
export function useStoreOwnHost(): string | null {
  const slug = useWorkspace().currentWorkspace?.slug;
  const host = useAsync(
    () => (CUSTOM_DOMAINS_ENABLED && slug ? storePrimaryHost(apiClient, storeHost(slug)).catch(() => null) : Promise.resolve(null)),
    [slug]
  );
  return host.data ?? null;
}

/**
 * Where the store's pages are served: its primary merchant domain once that is
 * live (only while custom domains are on), otherwise `https://<slug>.<root>`.
 * Every link a merchant hands out starts with it.
 */
export function useStoreBaseUrl(): string | null {
  const { currentWorkspace } = useWorkspace();
  const host = useStoreOwnHost();
  if (host) return `https://${host}`;
  return currentWorkspace?.slug ? storeUrl(currentWorkspace.slug) : null;
}
