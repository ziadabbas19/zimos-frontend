import type { Metadata } from "next";

/** The value when it is an absolute http(s) URL; anything else (relative, data:, javascript:) is null. */
export function httpUrlOrNull(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * A store's browser-tab icons, for its layout's metadata (every page of the
 * store, funnels included, inherits them; a funnel with its own favicon still
 * sets its own).
 *
 * The favicon the merchant set in Settings wins: tab, shortcut and home-screen
 * (apple-touch) icon. iOS takes no .ico for the home screen, so for one the
 * logo stands in there. A favicon that is not an absolute http(s) URL (a
 * relative path, data:, javascript:) is ignored, as if unset. Without one, the
 * store's logo is all three icons, as its plain URL — no image optimisation.
 * Any of these takes the place of the defaults, none of which is sent beside
 * it. Without either, undefined: the storefront's default icons
 * (app/layout.tsx: public/favicon.ico, icon.png, apple-icon.png) stay as they
 * are — unless the store hides the platform branding (`neutral`), when a plain
 * shop glyph stands in for the ZIMOS mark.
 */
export function storeIcons({
  faviconUrl,
  logoUrl,
  neutral = false,
}: {
  faviconUrl?: string | null;
  logoUrl?: string | null;
  neutral?: boolean;
}): Metadata["icons"] | undefined {
  const favicon = httpUrlOrNull(faviconUrl);
  const logo = httpUrlOrNull(logoUrl);
  if (favicon) {
    const apple = /\.ico$/i.test(new URL(favicon).pathname) ? logo : favicon;
    return { icon: favicon, shortcut: favicon, ...(apple ? { apple } : {}) };
  }
  if (logo) return { icon: logo, shortcut: logo, apple: logo };
  if (neutral) return { icon: NEUTRAL_ICON, shortcut: NEUTRAL_ICON, apple: NEUTRAL_APPLE_ICON };
  return undefined;
}

/**
 * The plain shop glyph with no brand on it (public/neutral-icon.*): the tab
 * icon of a store that hides the platform branding and has no favicon or
 * logo of its own. The SVG serves the tab; iOS wants a PNG for the home screen.
 */
export const NEUTRAL_ICON = "/neutral-icon.svg";
export const NEUTRAL_APPLE_ICON = "/neutral-icon-180.png";
