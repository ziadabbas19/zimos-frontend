import { IconExternal } from "@/components/icons";
import type { FunnelStatus } from "@store-builder/api-client";
import { cn } from "@store-builder/ui";
import { useStoreBaseUrl } from "@/lib/useStoreBaseUrl";
import { CopyButton } from "@/components/CopyButton";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { funnelEntryPath } from "./genericPageRules";
import { funnelPublicUrl } from "./funnelUrl";

const STRINGS = {
  en: {
    label: "Funnel link",
    copy: "Copy link",
    open: "Open",
    openLabel: "Open the funnel in a new tab",
    draftHint: "Publish to get the link.",
    pausedHint: "Resume to make the link live.",
  },
  ar: {
    label: "رابط مسار البيع",
    copy: "نسخ الرابط",
    open: "فتح",
    openLabel: "فتح مسار البيع في تبويب جديد",
    draftHint: "انشر مسار البيع للحصول على الرابط.",
    pausedHint: "استأنف مسار البيع ليعمل الرابط.",
  },
} satisfies Messages;

/** A funnel's public address on its store: <store>/f/<subdomain or id>. */
export function funnelShareUrl(base: string, funnel: { id: string; subdomain: string | null }): string {
  return `${base}${funnelEntryPath(funnel)}`;
}

/**
 * The address Preview and the funnels list open or copy. A configured
 * VITE_FUNNEL_PUBLIC_BASE_URL wins, as before; otherwise the store link
 * above, only for a published funnel (a draft one does not answer yet).
 */
export function funnelPreviewUrl(
  base: string | null,
  funnel: { id: string; subdomain: string | null; status: FunnelStatus }
): string | null {
  const configured = funnelPublicUrl(funnel.subdomain);
  if (configured) return configured;
  if (funnel.status !== "published" || !base) return null;
  return funnelShareUrl(base, funnel);
}

/**
 * The link a merchant shares or puts behind an ad, with Copy and Open — only
 * while the funnel is published; a draft or paused funnel gets what to do instead.
 */
export function FunnelPublicLink({
  funnel,
  className,
}: {
  funnel: { id: string; subdomain: string | null; status: FunnelStatus };
  className?: string;
}) {
  const t = useT(STRINGS);
  const base = useStoreBaseUrl();
  if (funnel.status !== "published") {
    return (
      <p className={cn("text-xs text-ink-soft", className)} data-testid="funnel-link-hint">
        {funnel.status === "paused" ? t.pausedHint : t.draftHint}
      </p>
    );
  }
  if (!base) return null;
  const url = funnelShareUrl(base, funnel);
  return (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm", className)}>
      <span className="sr-only">{t.label}</span>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        dir="ltr"
        className="min-w-0 max-w-full truncate font-mono text-xs text-ink-soft hover:text-primary hover:underline"
        data-testid="funnel-link-url"
      >
        {url}
      </a>
      <span className="inline-flex items-center gap-3">
        <CopyButton value={url} label={t.copy} />
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.openLabel}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <IconExternal className="size-3.5 rtl:-scale-x-100" aria-hidden /> {t.open}
        </a>
      </span>
    </div>
  );
}
