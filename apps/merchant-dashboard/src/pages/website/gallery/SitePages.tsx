import { useId } from "react";
import type { Website } from "@store-builder/api-client";
import { Button } from "@store-builder/ui";
import { IconEdit, IconHome, IconPage, IconPlus } from "@/components/icons";
import { StatusBadge } from "@/components/StatusBadge";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { pluralOf } from "@/lib/plural";
import { useCodeLabel } from "./codes";
import type { SiteFacts, SitePageState } from "./siteFacts";

const STRINGS = {
  en: {
    title: "Site pages",
    menus: "Show in menus",
    add: "Add a page",
    pages_one: "1 page",
    pages_other: "{n} pages",
  },
  ar: {
    title: "صفحات الموقع",
    menus: "ظهورها في القوائم",
    add: "إضافة صفحة",
    pages_one: "صفحة واحدة",
    pages_two: "صفحتان",
    pages_few: "{n} صفحات",
    pages_other: "{n} صفحة",
  },
} satisfies Messages;

/** One page as a card that opens it, here and in the shop's own pages (ShopPages). */
export const PAGE_CARD =
  "group flex h-full min-h-16 items-center gap-3 rounded-2xl bg-paper-raised px-3.5 py-3 shadow-[var(--shadow-card)] ring-1 ring-line transition-[translate,box-shadow,scale] duration-[var(--dur-fade)] ease-[var(--ease-out)] hover:-translate-y-0.5 hover:ring-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100";
export const PAGE_GRID = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";

const TONE: Record<SitePageState, "neutral" | "success" | "warning"> = {
  published: "success",
  changes: "warning",
  draft: "neutral",
};

/**
 * The pages of the store's site, each one tap from the editor open on it (`?page=`): its
 * name, its address, and a chip only when shoppers do not have it as it is —
 * never published, or with edits waiting. Over them, which menus list them and
 * a new page (`?new=page` opens the editor on that dialog). Drawn from the one call the hero
 * already makes, so the list costs nothing more; without that call there is
 * no list, and the hero's own ways in stay.
 */
export function SitePages({ site, facts }: { site: Website; facts: SiteFacts | null }) {
  const t = useT(STRINGS);
  const codeLabel = useCodeLabel();
  const titleId = useId();
  if (!facts) return null;

  return (
    <section data-slot="site-pages" aria-labelledby={titleId} className="mt-3 min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex items-baseline gap-2">
          <h2 id={titleId} className="font-display text-lg font-semibold text-ink">
            {t.title}
          </h2>
          <span className="text-[13px] text-ink-soft">{pluralOf(t, "pages", facts.pageCount)}</span>
        </div>
        <div className="flex items-center gap-1">
          <ViewLink
            to="/store-settings/pages"
            className="zimos-site-link inline-flex h-11 items-center rounded-full px-3 text-sm font-medium text-ink-soft transition-colors hover:bg-primary-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t.menus}
          </ViewLink>
          <Button asChild variant="outline" className="min-h-11 rounded-full px-4">
            <ViewLink to={`/website/${site.id}/edit?new=page`}>
              <IconPlus className="size-4" aria-hidden />
              {t.add}
            </ViewLink>
          </Button>
        </div>
      </div>
      <ul className={PAGE_GRID}>
        {facts.pages.map((page) => {
          const PageIcon = page.home ? IconHome : IconPage;
          return (
            <li key={page.id} className="min-w-0">
              <ViewLink
                to={`/website/${site.id}/edit?page=${page.id}`}
                className={PAGE_CARD}
              >
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <PageIcon className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{page.title}</span>
                  <span className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
                    <bdi dir="ltr" className="truncate">
                      {page.path}
                    </bdi>
                    {page.state !== "published" && (
                      <StatusBadge value={page.state} tone={TONE[page.state]} text={codeLabel("status", page.state)} />
                    )}
                  </span>
                </span>
                <IconEdit className="size-4 shrink-0 text-ink-soft transition-colors group-hover:text-primary" aria-hidden />
              </ViewLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
