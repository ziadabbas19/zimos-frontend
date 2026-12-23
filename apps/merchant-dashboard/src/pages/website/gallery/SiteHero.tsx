import { useId, useMemo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import type { PageTree, Website } from "@store-builder/api-client";
import { Button, cn, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@store-builder/ui";
import {
  IconDelete,
  IconEdit,
  IconMoreActions,
  IconPage,
  IconStoreSettings,
  type IconComponent,
} from "@/components/icons";
import { PageActionBar } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { StoreLinkBar } from "@/components/StoreLinkBar";
import { TemplateLivePreview } from "@/components/TemplateLivePreview";
import { ViewLink } from "@/components/ViewLink";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { formatDateTime } from "@/lib/format";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { accentOf, readStoreLook } from "../editor/storeLook";
import { ThemeSketch } from "../editor/ThemeSketch";
import { useCodeLabel } from "./codes";
import { siteStateOf, type SiteFacts, type SiteState } from "./siteFacts";

const STRINGS = {
  en: {
    edit: "Edit the store",
    settings: "Store settings",
    pages: "Pages in the menus",
    more: "More for your store",
    tools: "Site tools",
    delete: "Delete this site…",
    edited: "Last saved {when}",
    hintDraft: "Not published yet — shoppers can't see it.",
    hintChanges: "You saved changes that are not published yet. Publish them from the editor.",
    hintSuspended: "This site is suspended — shoppers can't see it.",
  },
  ar: {
    edit: "تعديل المتجر",
    settings: "إعدادات المتجر",
    pages: "الصفحات في القوائم",
    more: "روابط أخرى لمتجرك",
    tools: "أدوات الموقع",
    delete: "حذف هذا الموقع…",
    edited: "آخر حفظ {when}",
    hintDraft: "لم يُنشر بعد — لا يراه العملاء.",
    hintChanges: "توجد تعديلات محفوظة لم تُنشر بعد. انشرها من المحرر.",
    hintSuspended: "هذا الموقع موقوف — لا يراه العملاء.",
  },
} satisfies Messages;

/** The chip's tone per state: the word says it, the colour only helps. */
const STATE_TONE: Record<SiteState, "neutral" | "success" | "warning" | "danger"> = {
  draft: "neutral",
  published: "success",
  changes: "warning",
  suspended: "danger",
};

// The row of the list kit's menus: 36px under a mouse, 44px under a thumb.
const MENU_ITEM = "min-h-9 cursor-pointer items-center gap-3 rounded-[0.625rem] px-2.5 py-2 pointer-coarse:min-h-11 pointer-coarse:py-3";

/** A quiet way out of the hero: words first, 44px to the thumb. */
function QuietLink({ to, icon: LinkIcon, children }: { to: string; icon: IconComponent; children: ReactNode }) {
  return (
    <ViewLink
      to={to}
      className="zimos-site-link inline-flex h-11 min-w-0 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-soft transition-[color,background-color,scale] duration-[var(--dur-fade)] ease-[var(--ease-out)] hover:bg-primary-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
    >
      {/* On a phone the three links share one line: the words alone fit, the glyphs would not. */}
      <LinkIcon className="size-4 shrink-0 max-sm:hidden" aria-hidden />
      <span className="truncate">{children}</span>
    </ViewLink>
  );
}

/**
 * The site, small: the top of its home page as a computer has it, or as a
 * phone has it — a storefront render, asked for once the page's facts are in —
 * over a drawing of the store's theme, which stays if there is no page to draw
 * yet. A picture that is not displayed is never asked for (TemplateLivePreview
 * waits to be on the screen), so a phone costs one render, not two.
 */
function SiteThumb({ site, facts, phone = false }: { site: Website; facts: SiteFacts | null; phone?: boolean }) {
  const workspaceId = useWorkspaceId();
  const { currentWorkspace } = useWorkspace();
  const look = useMemo(() => readStoreLook(currentWorkspace), [currentWorkspace]);
  // The same tree is the same object: a refresh that changed nothing must not render the store again.
  const homeJson = facts?.home ? JSON.stringify(facts.home) : null;
  const home = useMemo(() => (homeJson ? (JSON.parse(homeJson) as PageTree) : null), [homeJson]);

  const sketch = (
    <ThemeSketch
      theme={look.storeTheme}
      mode="light"
      accent={accentOf(look)}
      title={currentWorkspace?.name || site.name}
      className="h-full"
    />
  );

  return (
    <div className={cn("relative w-full overflow-hidden bg-paper-sunken", phone ? "aspect-[9/16]" : "aspect-[16/10]")}>
      {facts === null ? (
        // In its own box: the drawing fills the picture, whatever shape it would take by itself.
        <div className="absolute inset-0">{sketch}</div>
      ) : (
        <TemplateLivePreview
          workspaceId={workspaceId}
          templateId={phone ? `site:${site.id}:phone` : `site:${site.id}`}
          page={home}
          title={site.name}
          aspect={phone ? "9/16" : "16/10"}
          cardLayout={phone ? "mobile" : "desktop"}
          fallback={sketch}
        />
      )}
    </div>
  );
}

/**
 * The first thing on the website page: where the store is and how to edit it.
 * The site's name, whether shoppers see it («منشور» / «مسودة» / «فيه تغييرات
 * ما اتنشرتش»), its address with open and copy, a wide picture of it (over the
 * words on a phone, beside them from sm up, with a phone over its corner on a
 * wide screen), when it was last saved, and ONE main button — «عدّل المتجر». On a phone that button is the bar above the
 * dock (PageActionBar, as PageHeader's primaryAction would place it); from md
 * up it sits in the card.
 *
 * Under a hairline, as a quiet row: store settings, and which pages the menus list.
 * Deleting is one tap away in «…», behind its confirmation.
 */
export function SiteHero({
  site,
  facts,
  onDelete,
}: {
  site: Website;
  /** What one more call says about the site; null while it is on its way or when it could not be had. */
  facts: SiteFacts | null;
  onDelete: () => void;
}) {
  const t = useT(STRINGS);
  const codeLabel = useCodeLabel();
  const { dir } = useLocale();
  const { currentWorkspace } = useWorkspace();
  const nameId = useId();
  const editTo = `/website/${site.id}/edit`;
  const state = siteStateOf(site, facts);
  const hint =
    state === "draft" ? t.hintDraft : state === "changes" ? t.hintChanges : state === "suspended" ? t.hintSuspended : null;
  const slug = currentWorkspace?.slug ?? "";

  const editLabel = (
    <>
      <IconEdit className="size-4" aria-hidden />
      {t.edit}
    </>
  );

  return (
    <section
      data-slot="site-hero"
      data-state={state}
      aria-labelledby={nameId}
      className="zimos-site-hero relative min-w-0 rounded-[var(--radius-card)] bg-paper-raised p-4 shadow-[var(--shadow-card)] ring-1 ring-line sm:p-5"
    >
      <div className="flex min-w-0 flex-col gap-3.5 sm:flex-row sm:gap-5">
        {/* A second way to the same place for a finger that goes for the picture; the button is the one that is named. */}
        <Link
          to={editTo}
          tabIndex={-1}
          aria-hidden="true"
          data-slot="site-thumb"
          className="relative block w-full shrink-0 self-start transition-[translate,scale] duration-[var(--dur-fade)] ease-[var(--ease-out)] hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 sm:w-64 lg:w-[33.5rem] lg:pe-14"
        >
          <div className="zimos-site-thumb overflow-hidden rounded-2xl ring-1 ring-line">
            <SiteThumb site={site} facts={facts} />
          </div>
          {/* The same page in a shopper's hand, over the picture's corner, where there is room for both. */}
          <div className="zimos-site-thumb absolute end-0 bottom-0 hidden w-32 overflow-hidden rounded-[1.25rem] border-4 border-[#11131c] ring-1 ring-line lg:block">
            <SiteThumb site={site} facts={facts} phone />
          </div>
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div className="flex items-start gap-1">
            <div className="min-w-0 flex-1">
              <h2 id={nameId} className="line-clamp-2 font-display text-[17px] leading-6 font-semibold break-words text-ink sm:text-xl sm:leading-7">
                {site.name}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <StatusBadge value={state} tone={STATE_TONE[state]} text={codeLabel("status", state)} />
                {facts?.editedAt && (
                  <span className="text-xs text-ink-soft">{fmt(t.edited, { when: formatDateTime(facts.editedAt) })}</span>
                )}
              </div>
            </div>
            <DirectionProvider direction={dir}>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      aria-label={t.tools}
                      title={t.tools}
                      className="zimos-site-more -me-1.5 -mt-1.5 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-[color,background-color,scale] duration-[var(--dur-fade)] ease-[var(--ease-out)] hover:bg-ink/6 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.97] aria-expanded:bg-ink/6 aria-expanded:text-ink motion-reduce:transition-none motion-reduce:active:scale-100"
                    />
                  }
                >
                  <IconMoreActions className="size-5" aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent side="bottom" align="end" sideOffset={6} className="w-auto min-w-52 rounded-[1.125rem] p-1.5">
                  <DropdownMenuItem variant="destructive" onClick={onDelete} className={MENU_ITEM}>
                    <IconDelete className="size-[18px]" aria-hidden />
                    <span className="min-w-0 flex-1">{t.delete}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </DirectionProvider>
          </div>

          {hint && <p className="text-[13px] leading-5 text-ink-soft">{hint}</p>}

          {slug && <StoreLinkBar slug={slug} className="w-full sm:max-w-sm lg:max-w-md" />}

          <div className="mt-auto hidden pt-1 md:block">
            <Button asChild size="lg" className="rounded-full px-5">
              <ViewLink to={editTo}>{editLabel}</ViewLink>
            </Button>
          </div>
        </div>
      </div>

      <nav aria-label={t.more} className="mt-3.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 border-t border-line pt-2.5 sm:mt-5">
        <QuietLink to="/store-settings" icon={IconStoreSettings}>
          {t.settings}
        </QuietLink>
        <QuietLink to="/store-settings/pages" icon={IconPage}>
          {t.pages}
        </QuietLink>
      </nav>

      {/* The phone's home of the one main action: above the dock, within the thumb's reach. */}
      <PageActionBar>
        <Button asChild size="lg" className="rounded-full">
          <ViewLink to={editTo}>{editLabel}</ViewLink>
        </Button>
      </PageActionBar>
    </section>
  );
}
