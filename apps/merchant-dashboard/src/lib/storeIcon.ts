import type { Workspace } from "@store-builder/api-client";

/** Only a web address the browser can load; anything else is no picture. */
function httpUrl(value: unknown): string | null {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim()) ? value.trim() : null;
}

/** Settings → General's tab icon (settings.general.favicon_url, storefront/generalSettings.js). */
function faviconOf(workspace: Pick<Workspace, "settings"> | null | undefined): string | null {
  const general = (workspace?.settings as { general?: { favicon_url?: unknown } } | undefined)?.general;
  return httpUrl(general?.favicon_url);
}

/**
 * The picture that stands for a store in the dashboard, beside its name: its
 * logo, else its tab icon. Null when it has neither — it keeps its letter.
 */
export function storeLogoOf(workspace: Pick<Workspace, "settings" | "logoUrl"> | null | undefined): string | null {
  return httpUrl(workspace?.logoUrl) ?? faviconOf(workspace);
}

/**
 * The browser tab's icon while a store is open: its tab icon, else its logo —
 * the order the storefront uses (storefront lib/storeIcons.ts). Null keeps
 * the ZIMOS icon.
 */
export function storeTabIconOf(workspace: Pick<Workspace, "settings" | "logoUrl"> | null | undefined): string | null {
  return faviconOf(workspace) ?? httpUrl(workspace?.logoUrl);
}
