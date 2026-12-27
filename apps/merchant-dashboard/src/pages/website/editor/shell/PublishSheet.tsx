import { useEffect, useMemo, useState } from "react";
import { Alert, Button, ZLoader, cn } from "@store-builder/ui";
import { dashboardSetupGuide, websiteRevisionsList, type PageSection, type PublishProblem, type Website, type WebsitePage } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { IconCaretDown, IconCaretRight, IconHome, IconPage } from "@/components/icons";
import { HelpMark } from "@/components/HelpMark";
import { Sheet } from "@/components/Sheet";
import { StatusBadge } from "@/components/StatusBadge";
import { pluralOf } from "@/lib/plural";
import { useAsync } from "@/lib/useAsync";
import { intlLocaleOf, useLocale, useT } from "@/i18n/LocaleContext";
import { SHELL_STRINGS } from "./shellStrings";
import { STORE_COPIES_ENABLED } from "@/lib/features";
import { sectionLabel } from "../blocks";
import { useEditorLocale } from "../editorLocale";
import { loadCollections } from "../storePlaces";
import type { StoreLook } from "../storeLook";
import { publishWarnings, type PublishWarning } from "./publishChecks";
import { loadRunningOffers } from "./runningOffers";
import { localPublishProblems, pageChange, pageEdits } from "./treeTools";
import { numberFormat } from "@/lib/numbers";

/**
 * How many pages the live version holds. Only the published-versions list
 * says it; it is asked for when the sheet opens, and if that fails the line
 * about deleted pages is simply left out.
 */
function useLivePageCount(active: boolean, workspaceId: string, website: Website | null): number | null {
  const [known, setKnown] = useState<{ revisionId: string; pages: number } | null>(null);
  const websiteId = website?.id ?? null;
  const revisionId = website?.publishedRevisionId ?? null;
  useEffect(() => {
    if (!active || !websiteId || !revisionId) return undefined;
    let current = true;
    websiteRevisionsList(apiClient, workspaceId, websiteId)
      .then((rows) => {
        if (!current) return;
        const row = rows.find((r) => r.id === revisionId);
        setKnown(row ? { revisionId, pages: row.pageCount } : null);
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [active, workspaceId, websiteId, revisionId]);
  return known && known.revisionId === revisionId ? known.pages : null;
}

/** The changed pages named one by one; the rest are counted. */
const SHOWN_PAGES = 4;

/**
 * What is worth checking before customers see it: one line that says how many,
 * and behind it each with the way to its place. None of it stops the publish.
 */
function Warnings({ warnings, onOpen }: { warnings: PublishWarning[]; onOpen: (warning: PublishWarning) => void }) {
  const t = useT(SHELL_STRINGS);
  const { locale } = useLocale();
  const [shown, setShown] = useState(false);
  return (
    <section data-slot="publish-warnings" className="rounded-[0.875rem] ring-1 ring-line">
      <button
        type="button"
        aria-expanded={shown}
        onClick={() => setShown(!shown)}
        className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-[0.875rem] px-3 text-start text-sm font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span className="min-w-0 flex-1">{pluralOf(t, "warningsTitle", warnings.length)}</span>
        <span className="text-primary">{shown ? t.warningsHide : t.warningsShow}</span>
        <IconCaretDown className={cn("size-4 text-ink-soft transition-transform motion-reduce:transition-none", shown && "rotate-180")} aria-hidden />
      </button>
      {shown && (
        <ul className="border-t border-line p-1">
          {warnings.map((warning) => (
            <li key={`${warning.kind}-${warning.page?.id ?? warning.part ?? ""}`}>
              <button
                type="button"
                onClick={() => onOpen(warning)}
                className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-[0.625rem] px-2 py-1.5 text-start hover:bg-paper-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-ink">
                    {t[`warning_${warning.kind}`]}
                    {warning.count > 1 && <span className="text-ink-soft"> ({numberFormat({}, intlLocaleOf(locale)).format(warning.count)})</span>}
                  </span>
                  <span className="block truncate text-sm text-ink-soft">
                    <bdi>{warning.page?.title ?? t[`warningPart_${warning.part ?? "header"}`]}</bdi>
                    {warning.details.map((detail) => (
                      <span key={detail}>
                        {" · "}
                        <bdi>{detail}</bdi>
                      </span>
                    ))}
                  </span>
                </span>
                <IconCaretRight className="size-4 shrink-0 text-ink-soft rtl:-scale-x-100" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** "Edited: Slider, Products · Removed: Banner": what the page's «Edited» is about, by the names the layers list uses. */
function EditsLine({ page }: { page: WebsitePage }) {
  const t = useT(SHELL_STRINGS);
  const locale = useEditorLocale();
  const edits = pageEdits(page);
  if (!edits) return null;
  const names = (sections: PageSection[]) => [...new Set(sections.map((section) => sectionLabel(section, locale)))].join(t.editsSep);
  const parts = [
    edits.added.length > 0 && `${t.editsAdded} ${names(edits.added)}`,
    edits.edited.length > 0 && `${t.editsEdited} ${names(edits.edited)}`,
    edits.removed.length > 0 && `${t.editsRemoved} ${names(edits.removed)}`,
    edits.moved && t.editsMoved,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return <span className="mt-0.5 block text-sm leading-5 text-ink-soft">{parts.join(" · ")}</span>;
}

/**
 * "Publish" opens this instead of publishing at once: it says what will change,
 * what stands in the way, and holds the one button that does it.
 *
 * What will change is read off the pages themselves: the API keeps, beside
 * every draft, a copy of what is live (`publishedData`), so a page is "edited"
 * when the two differ and "new" when it has never been live. Pages deleted
 * since the last publish are counted against the live version's page count.
 * A changed search title is in neither tree, hence the small print.
 *
 * Publish needs the draft stored first; the page does that when the sheet
 * opens (`checking`) and again when the button is pressed.
 */
export function PublishSheet({
  open,
  onOpenChange,
  workspaceId,
  website,
  pages,
  checking,
  publishing,
  error,
  problems,
  lookDirty,
  look = null,
  onPublish,
  onOpenPage,
  onOpenWarning,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  website: Website | null;
  pages: WebsitePage[];
  /** The last changes are still being stored. */
  checking: boolean;
  publishing: boolean;
  /** One message when the server refused without a list. */
  error: string | null;
  /** The server's own list (one per offending page), after a refused publish. */
  problems: PublishProblem[];
  /** The look has changes: they are saved by the publish itself (usePublishFlow). */
  lookDirty: boolean;
  /** The store look as it will go live: its menu, footer and announcement are checked with the pages. */
  look?: StoreLook | null;
  onPublish: () => void;
  onOpenPage: (pageId: string) => void;
  /** «Show me»: closes the sheet and opens the very place a warning is about. */
  onOpenWarning: (warning: PublishWarning) => void;
}) {
  const t = useT(SHELL_STRINGS);
  const livePageCount = useLivePageCount(open, workspaceId, website);

  const local = useMemo(() => (open ? localPublishProblems(pages) : []), [open, pages]);
  const changes = useMemo(
    () => (open ? pages.map((page) => ({ page, change: pageChange(page) })).filter((row) => row.change !== "same") : []),
    [open, pages]
  );
  // What a shopper would trip over (publishChecks): said here, never a refusal. The lists it needs are
  // asked for when the sheet opens; until they come, or if they don't, only what needs none is said.
  const lists = useAsync(
    async () =>
      open
        ? Promise.all([loadCollections(workspaceId, { fresh: true }).catch(() => null), look?.announcement.enabled ? loadRunningOffers(workspaceId) : null])
        : ([null, null] as const),
    [open, workspaceId, look?.announcement.enabled]
  );
  const warnings = useMemo(
    () => (open && !checking ? publishWarnings({ pages, look, collections: lists.data?.[0] ?? null, offers: lists.data?.[1] ?? null }) : []),
    [open, checking, pages, look, lists.data]
  );
  // The store sells whatever the pages say: with no delivery price every order comes in with delivery at 0.
  // Read on its own, so a slow or refused answer holds nothing else back.
  const guide = useAsync(
    () => (open ? dashboardSetupGuide(apiClient, workspaceId).catch(() => null) : Promise.resolve(null)),
    [open, workspaceId]
  );
  const noShippingRate = guide.data?.steps.some((step) => step.key === "shipping" && !step.done) ?? false;
  const firstPublish = !website?.publishedRevisionId;
  // A kept copy, or the store it once took the place of (gallery/StoreCopies.tsx).
  const replaces = STORE_COPIES_ENABLED && website !== null && website.status !== "published" && Boolean(website.copyName || website.publishedRevisionId);
  // Its own pages all go live then: the count is of a store that was live once.
  const removed =
    livePageCount === null || replaces ? 0 : Math.max(0, livePageCount - pages.filter((page) => page.publishedData != null).length);
  const blocked = publishing || checking || local.length > 0 || !website;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!publishing) onOpenChange(next);
      }}
      title={t.publishTitle}
      size="sm"
      footer={
        <>
          <Button type="button" variant="outline" className="rounded-full px-5" disabled={publishing} onClick={() => onOpenChange(false)}>
            {t.cancel}
          </Button>
          <Button type="button" className="rounded-full px-5" disabled={blocked} onClick={onPublish}>
            {publishing ? t.publishing : t.publishNow}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {replaces && <p className="rounded-[0.875rem] bg-primary-soft px-3 py-2.5 text-sm leading-6 text-ink">{t.publishReplaces}</p>}

        {checking ? (
          <p role="status" className="flex items-center gap-2 text-sm text-ink-soft">
            <ZLoader size="sm" className="shrink-0" aria-hidden />
            {t.checking}
          </p>
        ) : firstPublish ? (
          <p className="text-sm leading-6 text-ink">
            {t.publishFirst} <span className="text-ink-soft">({pluralOf(t, "pages", pages.length)})</span>
          </p>
        ) : changes.length === 0 && removed === 0 ? (
          // With only the look waiting, the line about it says all there is.
          !lookDirty && <p className="text-sm leading-6 text-ink">{t.publishNothing}</p>
        ) : (
          <section>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-ink-soft">{t.publishWhat}</h3>
              <HelpMark>
                {t.publishAll} {t.publishSeoNote}
              </HelpMark>
            </div>
            <ul className="mt-2 space-y-1">
              {changes.slice(0, SHOWN_PAGES).map(({ page, change }) => {
                const PageIcon = page.pageType === "home" ? IconHome : IconPage;
                return (
                  <li key={page.id} className="flex min-h-11 items-center gap-2.5 rounded-[0.875rem] bg-paper-sunken px-2.5 py-1.5">
                    <PageIcon className="size-4 shrink-0 text-ink-soft" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-medium text-ink">{page.title}</span>
                      <span className="block break-all text-sm text-ink-soft">
                        <bdi dir="ltr">{page.path}</bdi>
                      </span>
                      {change === "changed" && <EditsLine page={page} />}
                    </span>
                    <StatusBadge
                      value={change}
                      text={change === "new" ? t.pageNew : t.pageChanged}
                      tone={change === "new" ? "info" : "warning"}
                    />
                  </li>
                );
              })}
            </ul>
            {changes.length > SHOWN_PAGES && <p className="mt-1.5 text-sm text-ink-soft">{pluralOf(t, "morePages", changes.length - SHOWN_PAGES)}</p>}
            {removed > 0 && <p className="mt-2 text-sm text-ink">{pluralOf(t, "removedPages", removed)}</p>}
          </section>
        )}

        {lookDirty && (
          <p data-slot="publish-look-note" className="rounded-[0.875rem] bg-accent-soft px-3 py-2.5 text-sm leading-6 text-ink">
            {t.lookPending}
          </p>
        )}

        {local.length > 0 && (
          <section role="alert" className="rounded-[0.875rem] bg-danger-soft px-3 py-2.5">
            <h3 className="text-sm font-semibold text-danger">{t.problemsTitle}</h3>
            <ul className="mt-1.5 space-y-1.5">
              {local.map((problem) => (
                <li key={problem.page?.id ?? problem.kind} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-ink">
                  <span className="min-w-0 flex-1 basis-48">
                    {problem.page && (
                      <span className="font-medium">
                        {problem.page.title}
                        {": "}
                      </span>
                    )}
                    {problem.kind === "no-home" ? t.problemNoHome : t.problemEmpty}
                  </span>
                  {problem.page && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-full px-3"
                      onClick={() => problem.page && onOpenPage(problem.page.id)}
                    >
                      {t.openPage}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {noShippingRate && (
          <p data-slot="publish-shipping-note" className="rounded-[0.875rem] bg-accent-soft px-3 py-2.5 text-sm leading-6 text-ink">
            {t.noShippingRate}{" "}
            {/* In a tab of its own: the page being edited stays where it is. */}
            <a href="/shipping" target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
              {t.setShippingRate}
            </a>
          </p>
        )}

        {warnings.length > 0 && <Warnings warnings={warnings} onOpen={onOpenWarning} />}

        {problems.length > 0 && (
          <Alert variant="danger">
            <p className="font-medium">{t.problemsTitle}</p>
            <ul className="mt-1 list-disc space-y-0.5 ps-5">
              {problems.map((problem, i) => (
                <li key={`${problem.pageId ?? problem.field}-${i}`}>
                  {problem.path && (
                    <span className="font-medium">
                      <bdi dir="ltr">{problem.path}</bdi>
                      {": "}
                    </span>
                  )}
                  {problem.message}
                </li>
              ))}
            </ul>
          </Alert>
        )}

        {error && <Alert variant="danger">{error}</Alert>}
      </div>
    </Sheet>
  );
}
