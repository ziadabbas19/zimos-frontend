import { GroundedZimosLogo } from "./GroundedZimosLogo";

/**
 * The only place ZIMOS appears inside a merchant's store. The store's own
 * branding owns every other surface, so this stays deliberately quiet: small
 * type in the footer's bottom rule, next to the mark at nav size.
 */
export function PoweredByZimos({ label }: { label: string }) {
  return (
    <a
      href="https://zimos.co"
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-xs text-ink-soft transition-opacity hover:opacity-80"
    >
      <span>{label}</span>
      <GroundedZimosLogo height={18} />
    </a>
  );
}

/**
 * Whether ZIMOS is hidden from the store's pages: the merchant's "Hide ZIMOS
 * branding" setting while the plan has remove_branding, worked out by the
 * backend (storefront/platformBranding.js) and sent as `removeBranding` with
 * the store. Every place that shows the mark asks this: the footers, the
 * funnel footer and the web app manifest's fallback icon. The headers never
 * show it: a store with no logo has its name there.
 */
export function brandingRemoved(store: unknown): boolean {
  return Boolean(store && (store as { removeBranding?: unknown }).removeBranding === true);
}
