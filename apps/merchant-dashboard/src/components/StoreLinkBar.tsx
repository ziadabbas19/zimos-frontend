import { useEffect, useState, useSyncExternalStore, type MouseEvent } from "react";
import { IconExternal } from "@/components/icons";
import { cn } from "@store-builder/ui";
import { CopyButton } from "@/components/CopyButton";
import { storeHost, storeUrl } from "@/lib/storeAddress";
import { apiClient } from "@/lib/apiClient";
import { useWorkspace } from "@/context/WorkspaceContext";
import { getGoLiveState, subscribeGoLive } from "@/lib/goLive";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    draft: "Draft",
    copy: "Copy link",
    view: "View store",
    preview: "Preview store",
    live: "Live",
    closed: "Closed to customers",
  },
  ar: {
    draft: "مسودة",
    copy: "نسخ الرابط",
    view: "عرض المتجر",
    preview: "معاينة المتجر",
    live: "منشور",
    closed: "مغلق أمام العملاء",
  },
} satisfies Messages;

/** What a customer finds at the address: the store, nothing yet, or a closed door. Null until the server answers. */
type StoreState = "live" | "draft" | "closed" | null;

/** The dot on the button; the words beside it are for screen readers and the tooltip. */
const DOT: Record<"live" | "draft" | "closed", string> = { live: "bg-success", draft: "bg-accent", closed: "bg-danger" };

/**
 * The way out to a store, on the toolbar of every page, in the phone's menu and
 * on the store editor's page: a button that says what it does ("View store"),
 * with a dot for whether customers can open it, and one that copies the link.
 * Shown beside the store it belongs to, so switching stores switches the link
 * with it. The address itself is in the tooltip.
 *
 * A draft store (not subscribed yet) is invisible to the public, so its link
 * opens a staff preview instead: the store with a short-lived preview token.
 *
 * `compact` is the toolbar's: between a tablet and a wide screen it has room
 * for the dot and the arrow only.
 */
export function StoreLinkBar({ slug, compact = false, className }: { slug: string; compact?: boolean; className?: string }) {
  const t = useT(STRINGS);
  const url = storeUrl(slug);
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const { liveVersion } = useSyncExternalStore(subscribeGoLive, getGoLiveState);
  const [state, setState] = useState<StoreState>(null);
  const draft = state === "draft";

  useEffect(() => {
    if (!workspaceId) return;
    let cancelled = false;
    apiClient
      .getWorkspaceAccess(workspaceId)
      .then((access) => {
        if (!cancelled) setState(access.draft ? "draft" : access.restricted ? "closed" : "live");
      })
      .catch(() => {
        // Unknown: the plain link, as before.
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceId, liveVersion]);

  function openPreview(event: MouseEvent<HTMLAnchorElement>) {
    if (!draft || !workspaceId) return;
    event.preventDefault();
    // Opened now, while the click still counts as the user's, and pointed at
    // the store once the token is back.
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    apiClient
      .createStorePreviewToken(workspaceId)
      .then(({ token }) => `${url}/?storePreview=${encodeURIComponent(token)}`)
      .catch(() => url)
      .then((target) => {
        if (tab) tab.location.href = target;
        else window.open(target, "_blank", "noopener");
      });
  }

  const stateLabel = state && { live: t.live, draft: t.draft, closed: t.closed }[state];
  return (
    <div data-slot="store-link" className={cn("flex h-9.5 w-fit shrink-0 items-center gap-0.5 rounded-full border border-line bg-paper-raised ps-1 pe-1", className)}>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        onClick={openPreview}
        title={stateLabel ? `${storeHost(slug)} · ${stateLabel}` : storeHost(slug)}
        className="group/open flex h-7.5 items-center gap-2 rounded-full px-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none pointer-coarse:h-9"
      >
        <span aria-hidden className={cn("size-2 shrink-0 rounded-full", state ? DOT[state] : "bg-line-strong")} />
        <span className={cn(compact && "sr-only xl:not-sr-only")}>{draft ? t.preview : t.view}</span>
        {stateLabel && <span className="sr-only">{stateLabel}</span>}
        <IconExternal className="size-4 shrink-0 text-ink-soft group-hover/open:text-primary rtl:-scale-x-100" aria-hidden />
      </a>
      <span aria-hidden className="h-4 w-px shrink-0 bg-line" />
      <CopyButton value={url} label={t.copy} iconOnly />
    </div>
  );
}
