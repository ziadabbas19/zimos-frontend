import { Button } from "@store-builder/ui";
import { DataState } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { IconPage } from "@/components/icons";
import { ListSkeleton } from "@/components/list";
import { PageHeader } from "@/components/PageHeader";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { ShopPages } from "./gallery/ShopPages";
import { SitePages } from "./gallery/SitePages";
import { useStoreSite } from "./gallery/useStoreSite";

const STRINGS = {
  en: {
    title: "Pages",
    emptyTitle: "No pages yet",
    emptyBody: "Choose a template first; its pages will be listed here.",
    emptyAction: "Choose a template",
    factsError: "We couldn't load your pages.",
  },
  ar: {
    title: "الصفحات",
    emptyTitle: "لا توجد صفحات بعد",
    emptyBody: "اختر قالبًا أولًا، وستظهر صفحاته هنا.",
    emptyAction: "اختر قالبًا",
    factsError: "تعذّر تحميل صفحاتك.",
  },
} satisfies Messages;

/**
 * /website/pages, the tab beside «محرر المتجر»: every page of the store in
 * one place. The site's own first — the ones the merchant writes, adds and
 * publishes — then the shop's, which every store has.
 */
export function StorePagesPage() {
  const t = useT(STRINGS);
  const { sites, current, facts, factsFailed, refreshFacts } = useStoreSite();
  // A remembered list stays on screen through a failed refresh.
  const failed = Boolean(sites.error) && sites.data === null;

  return (
    <div className="max-w-6xl">
      <PageHeader title={t.title} />
      <DataState
        loading={sites.loading}
        error={failed ? sites.error : null}
        onRetry={() => void sites.refresh()}
        skeleton={<ListSkeleton rows={4} />}
      >
        {current ? (
          <div className="flex min-w-0 flex-col gap-[var(--bento-gap)]">
            <DataState
              loading={!facts && !factsFailed}
              error={factsFailed ? new Error(t.factsError) : null}
              onRetry={() => void refreshFacts()}
              skeleton={<ListSkeleton rows={2} />}
            >
              <SitePages site={current} facts={facts} />
            </DataState>
            <ShopPages site={current} />
          </div>
        ) : (
          <EmptyState
            icon={<IconPage aria-hidden />}
            title={t.emptyTitle}
            description={t.emptyBody}
            action={
              <Button asChild className="min-h-11 rounded-full px-5">
                <ViewLink to="/website">{t.emptyAction}</ViewLink>
              </Button>
            }
          />
        )}
      </DataState>
    </div>
  );
}
