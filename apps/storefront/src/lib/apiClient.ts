import { ApiClient, createMemoryTokenStorage } from "@store-builder/api-client";
import { LOCALE_COOKIE, parseLocale } from "./i18n";
import { EDITOR_VIEW_PARAM, previewTokenOf } from "./editorViewUrl";
import { readStorePreviewCookie } from "./storePreview";

/** The shopper's chosen language from its cookie, for the API's X-Store-Locale. */
function chosenLocale(): string | null {
  if (typeof document === "undefined") return null;
  // In the dashboard's preview the page is drawn in the language it asked for (lib/editorView postedLocale), not the cookie's.
  const { pathname, search } = window.location;
  if (previewTokenOf(pathname) || new URLSearchParams(search).has(EDITOR_VIEW_PARAM)) return parseLocale(document.documentElement.lang);
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${LOCALE_COOKIE}=`));
  return parseLocale(match ? decodeURIComponent(match.slice(LOCALE_COOKIE.length + 1)) : null);
}

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api/v1";

/**
 * The storefront only ever talks to the public `/store/:workspaceId/...`
 * API, which needs no auth — so a fresh in-memory token storage per
 * session is enough. Nothing here ever calls the merchant-auth endpoints.
 *
 * For client components. Server components use
 * createServerStorefrontApiClient (./serverApiClient), which also tells the
 * API which shopper each call is for.
 */
export function createStorefrontApiClient() {
  // Staff previewing a store the public can't see yet (lib/storePreview).
  const preview = readStorePreviewCookie();
  const locale = chosenLocale();
  const defaultHeaders: Record<string, string> = {
    ...(preview ? { "X-Store-Preview": preview } : {}),
    ...(locale ? { "X-Store-Locale": locale } : {}),
  };
  // Only on a template's preview in the dashboard (components/preview/SampleShop).
  const sample = typeof window === "undefined" ? undefined : window.__zimosSampleFetch;
  return new ApiClient({
    baseUrl,
    tokenStorage: createMemoryTokenStorage(),
    ...(sample ? { fetch: sample } : {}),
    ...(Object.keys(defaultHeaders).length > 0 ? { defaultHeaders } : {}),
  });
}
