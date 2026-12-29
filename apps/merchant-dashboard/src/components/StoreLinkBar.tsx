import { useEffect, useState, useSyncExternalStore, type MouseEvent } from "react";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn } from "@store-builder/ui";
import { IconCaretDown, IconExternal } from "@/components/icons";
import { CopyButton } from "@/components/CopyButton";
import { storeHost, storeUrl } from "@/lib/storeAddress";
import { useStoreOwnHost } from "@/lib/useStoreBaseUrl";
import { apiClient } from "@/lib/apiClient";
import { useWorkspace } from "@/context/WorkspaceContext";
import { getGoLiveState, subscribeGoLive } from "@/lib/goLive";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    draft: "Draft",
    copy: "Copy link",
    view: "View store",
    preview: "Preview store",
    live: "Live",
    closed: "Closed to customers",
    own: "Your own domain",
    zimos: "Your ZIMOS address",
  },
  ar: {
    draft: "مسودة",
    copy: "نسخ الرابط",
    view: "عرض المتجر",
    preview: "معاينة المتجر",
    live: "منشور",
    closed: "مغلق أمام العملاء",
    own: "الدومين الخاص بك",
    zimos: "عنوانك على ZIMOS",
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
 * A store with a domain of its own has two addresses, so the button asks which
 * one to open. The ZIMOS one sends shoppers on to the domain, but stays where
 * it is when opened from here (the storefront's lib/subdomainRedirect): it is
 * how a merchant tells a fault of the domain from one of the store. The link
 * copied is the domain, the one to hand out.
 *
 * `compact` is the toolbar's: between a tablet and a wide screen it has room
 * for the dot and the arrow only.
 */
export function StoreLinkBar({ slug, compact = false, className }: { slug: string; compact?: boolean; className?: string }) {
  const t = useT(STRINGS);
  const { dir } = useLocale();
  const url = storeUrl(slug);
  const ownHost = useStoreOwnHost();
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

  function openPreview(event: MouseEvent<HTMLElement>, url: string) {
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
  const button =
    "group/open flex h-7.5 cursor-pointer items-center gap-2 rounded-full px-2.5 text-[13px] font-semibold text-ink transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:outline-primary aria-expanded:bg-paper-sunken motion-reduce:transition-none pointer-coarse:h-9";
  const says = (
    <>
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", state ? DOT[state] : "bg-line-strong")} />
      <span className={cn(compact && "sr-only xl:not-sr-only")}>{draft ? t.preview : t.view}</span>
      {stateLabel && <span className="sr-only">{stateLabel}</span>}
    </>
  );
  const title = (host: string) => (stateLabel ? `${host} · ${stateLabel}` : host);
  return (
    <div data-slot="store-link" className={cn("flex h-9.5 w-fit shrink-0 items-center gap-0.5 rounded-full border border-line bg-paper-raised ps-1 pe-1", className)}>
      {ownHost ? (
        <DirectionProvider direction={dir}>
          <DropdownMenu>
            <DropdownMenuTrigger render={<button type="button" title={title(ownHost)} className={button} />}>
              {says}
              <IconCaretDown className="size-4 shrink-0 text-ink-soft" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" align="end" sideOffset={8} className="w-auto max-w-[min(22rem,calc(100vw_-_1.5rem))] min-w-64 rounded-[1.125rem] p-1.5">
              {[
                { host: ownHost, name: t.own },
                { host: storeHost(slug), name: t.zimos },
              ].map(({ host, name }) => (
                <DropdownMenuItem
                  key={host}
                  render={<a href={`https://${host}`} target="_blank" rel="noreferrer" />}
                  onClick={(event) => openPreview(event, `https://${host}`)}
                  className="min-h-11 cursor-pointer items-center gap-3 rounded-[0.625rem] px-2.5 py-2"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold">{name}</span>
                    <span className="block truncate text-xs text-ink-soft"><bdi>{host}</bdi></span>
                  </span>
                  <IconExternal className="size-4 shrink-0 text-ink-soft rtl:-scale-x-100" aria-hidden />
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </DirectionProvider>
      ) : (
        <a href={url} target="_blank" rel="noreferrer" onClick={(event) => openPreview(event, url)} title={title(storeHost(slug))} className={button}>
          {says}
          <IconExternal className="size-4 shrink-0 text-ink-soft group-hover/open:text-primary rtl:-scale-x-100" aria-hidden />
        </a>
      )}
      <span aria-hidden className="h-4 w-px shrink-0 bg-line" />
      <CopyButton value={ownHost ? `https://${ownHost}` : url} label={t.copy} iconOnly />
    </div>
  );
}
