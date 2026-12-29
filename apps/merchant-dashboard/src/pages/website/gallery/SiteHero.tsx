import { useEffect, useId, useMemo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import type { PageTree, Website } from "@store-builder/api-client";
import { Button, cn, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@store-builder/ui";
import {
  IconDelete,
  IconEdit,
  IconMoreActions,
} from "@/components/icons";
import { PageActionBar } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { StoreLinkBar } from "@/components/StoreLinkBar";
import { TemplateLivePreview } from "@/components/TemplateLivePreview";
import { ViewLink } from "@/components/ViewLink";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { formatDateTime } from "@/lib/format";
import { storeLanguageOf } from "@/lib/storeLanguage";
import { ensureFreshSession } from "@/lib/templatePreview";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { accentOf, readStoreLook } from "../editor/storeLook";
import { ThemeSketch } from "../editor/ThemeSketch";
import { useCodeLabel } from "./codes";
import { siteStateOf, type SiteFacts, type SiteState } from "./siteFacts";

const STRINGS = {
  en: {
    edit: "Edit the store",
    tools: "Site tools",
    delete: "Delete this site…",
    edited: "Last saved {when}",
    fromCopy: "Your copy “{name}”",
    hintDraft: "Not published yet. Shoppers can't see it.",
    hintChanges: "You saved changes that are not published yet. Publish them from the editor.",
    hintSuspended: "This site is suspended. Shoppers can't see it.",
  },
  ar: {
    edit: "تعديل المتجر",
    tools: "أدوات الموقع",
    delete: "حذف هذا الموقع…",
    edited: "آخر حفظ {when}",
    fromCopy: "نسختك «{name}»",
    hintDraft: "لم يُنشر بعد. لا يراه العملاء.",
    hintChanges: "توجد تعديلات محفوظة لم تُنشر بعد. انشرها من المحرر.",
    hintSuspended: "هذا الموقع موقوف. لا يراه العملاء.",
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
          locale={storeLanguageOf(currentWorkspace)}
          title={site.name}
          aspect={phone ? "9/16" : "16/10"}
          cardLayout={phone ? "mobile" : "desktop"}
          prompt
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
 * `aside` stands at the end of the card, beside the words where the card is
 * wide enough for three columns and under them where it is not: the store's
 * kept copies (StoreCopies).
 *
 * Its settings are the tab over the page, and its pages the list under it.
 * Deleting is one tap away in «…», behind its confirmation.
 */
export function SiteHero({
  site,
  facts,
  onDelete,
  aside,
}: {
  site: Website;
  /** What one more call says about the site; null while it is on its way or when it could not be had. */
  facts: SiteFacts | null;
  onDelete: () => void;
  aside?: ReactNode;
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

  // The pictures need a session the storefront accepts: checked while the page's facts are on their way, not after them.
  useEffect(() => void ensureFreshSession(), []);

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
      className={cn("zimos-site-hero relative min-w-0 rounded-[var(--radius-card)] bg-paper-raised p-4 shadow-[var(--shadow-card)] ring-1 ring-line sm:p-5", aside && "@container")}
    >
      <div className={cn(aside && "@6xl:flex @6xl:gap-5")}>
      <div className={cn("flex min-w-0 flex-col gap-3.5 sm:flex-row sm:gap-5", aside && "@6xl:flex-1")}>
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
              {/* Which of the kept copies shoppers see now (StoreCopies). */}
              {aside && site.copyName && <p className="text-[13px] leading-5 break-words text-ink-soft">{fmt(t.fromCopy, { name: site.copyName })}</p>}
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
                      className="zimos-site-more -me-1.5 -mt-1.5 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-[color,background-color,scale] duration-[var(--dur-fade)] ease-[var(--ease-out)] hover:bg-wash/6 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.97] aria-expanded:bg-wash/6 aria-expanded:text-ink motion-reduce:transition-none motion-reduce:active:scale-100"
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

          {slug && <StoreLinkBar slug={slug} />}

          <div className="mt-auto hidden pt-1 md:block">
            <Button asChild size="lg" className="rounded-full px-5">
              <ViewLink to={editTo}>{editLabel}</ViewLink>
            </Button>
          </div>
        </div>
      </div>

      {aside && <div className="mt-4 min-w-0 border-t border-line pt-3 @6xl:mt-0 @6xl:flex @6xl:w-[23rem] @6xl:shrink-0 @6xl:flex-col @6xl:border-s @6xl:border-t-0 @6xl:ps-5 @6xl:pt-0 @min-[90rem]:w-[36rem]">{aside}</div>}
      </div>

      {/* The phone's home of the one main action: above the dock, within the thumb's reach. */}
      <PageActionBar>
        <Button asChild size="lg" className="rounded-full">
          <ViewLink to={editTo}>{editLabel}</ViewLink>
        </Button>
      </PageActionBar>
    </section>
  );
}
