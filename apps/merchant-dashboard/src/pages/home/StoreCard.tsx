import type { Website } from "@store-builder/api-client";
import { Button, Card, cn } from "@store-builder/ui";
import { IconEdit, IconPage, IconStoreSettings } from "@/components/icons";
import { StatusBadge } from "@/components/StatusBadge";
import { StoreLinkBar } from "@/components/StoreLinkBar";
import { ViewLink } from "@/components/ViewLink";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { hasAnyPermission } from "@/lib/permissions";
import { useCachedAsync } from "@/lib/useCachedAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useCodeLabel } from "@/pages/website/gallery/codes";
import { currentSiteOf, loadSiteFacts, siteStateOf, type SiteFacts } from "@/pages/website/gallery/siteFacts";
import { SITE_STATE_TONE, SiteThumb } from "@/pages/website/gallery/SiteHero";

const STRINGS = {
  en: { title: "Your store", edit: "Edit the store", pages: "Pages", settings: "Store settings", changes: "Your last changes are not published yet." },
  ar: { title: "متجرك", edit: "تعديل المتجر", pages: "الصفحات", settings: "إعدادات المتجر", changes: "آخر تعديلاتك لم تُنشر بعد." },
} satisfies Messages;

/**
 * The store itself, first on Home: what shoppers see now, whether it is live,
 * and the way into its editor. It reads what the store editor's page reads and
 * keeps it under the same names, so going there shows it at once. Not drawn
 * for a role that cannot edit the store, nor before there is one (the setup
 * guide takes the merchant to the templates).
 */
export function StoreCard({ className }: { className?: string }) {
  const { currentWorkspace } = useWorkspace();
  if (!hasAnyPermission(currentWorkspace?.permissions, ["website.edit"])) return null;
  return <Loaded className={className} />;
}

function Loaded({ className }: { className?: string }) {
  const t = useT(STRINGS);
  const codeLabel = useCodeLabel();
  const { currentWorkspace } = useWorkspace();
  const workspaceId = useWorkspaceId();
  const sites = useCachedAsync<Website[]>(`website:sites:${workspaceId}`, () => apiClient.listWebsites(workspaceId), [workspaceId]);
  const site = currentSiteOf(sites.data ?? []);
  const siteId = site?.id ?? null;
  const details = useCachedAsync<{ siteId: string; facts: SiteFacts | null } | null>(
    siteId ? `website:facts:${workspaceId}:${siteId}` : null,
    () =>
      siteId
        ? loadSiteFacts(workspaceId, siteId).then(
            (facts) => ({ siteId, facts }),
            () => ({ siteId, facts: null })
          )
        : Promise.resolve(null),
    [workspaceId, siteId]
  );
  const facts = details.data?.siteId === siteId ? (details.data?.facts ?? null) : null;

  // Its room is kept while the store is on its way, so the numbers under it do not jump.
  if (!site) return sites.loading ? <div aria-hidden className={cn("min-h-[9.5rem] animate-pulse rounded-[var(--radius-card)] bg-paper-sunken motion-reduce:animate-none", className)} /> : null;

  const state = siteStateOf(site, facts);
  const slug = currentWorkspace?.slug;
  return (
    <Card data-slot="home-store" className={cn("flex min-h-[9.5rem] flex-row items-center gap-4 p-4 sm:gap-5", className)}>
      <ViewLink
        to={`/website/${site.id}/edit`}
        tabIndex={-1}
        aria-hidden="true"
        className="block w-[5.5rem] shrink-0 overflow-hidden rounded-xl ring-1 ring-line transition-transform hover:-translate-y-0.5 motion-reduce:transition-none"
      >
        <SiteThumb site={site} facts={facts} />
      </ViewLink>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 className="font-display text-base font-semibold text-ink">{t.title}</h2>
          <StatusBadge value={state} tone={SITE_STATE_TONE[state]} text={codeLabel("status", state)} />
          {state === "changes" && <span className="text-[13px] text-ink-soft">{t.changes}</span>}
        </div>
        {slug && <StoreLinkBar slug={slug} className="w-full sm:max-w-sm" />}
        <div className="flex flex-wrap items-center gap-2 max-sm:gap-1">
          <Button asChild className="rounded-full px-4 max-sm:px-3">
            <ViewLink to={`/website/${site.id}/edit`}>
              <IconEdit className="size-4" aria-hidden />
              {t.edit}
            </ViewLink>
          </Button>
          <Button asChild variant="ghost" className="rounded-full px-3 max-sm:px-2">
            <ViewLink to="/store-settings/pages">
              <IconPage className="size-4 max-sm:hidden" aria-hidden />
              {t.pages}
            </ViewLink>
          </Button>
          <Button asChild variant="ghost" className="rounded-full px-3 max-sm:hidden">
            <ViewLink to="/store-settings">
              <IconStoreSettings className="size-4" aria-hidden />
              {t.settings}
            </ViewLink>
          </Button>
        </div>
      </div>
    </Card>
  );
}
