import { useRef, useSyncExternalStore } from "react";
import { Card, cn } from "@store-builder/ui";
import { dashboardResetHomePanels, dashboardSetHomePanels, type HomeShortcuts, type Order } from "@store-builder/api-client";
import { IconClose, IconPlus } from "@/components/icons";
import { TitleMenu } from "@/components/TitleMenu";
import { useToast } from "@/components/Toast";
import { ViewLink } from "@/components/ViewLink";
import { useAuth } from "@/context/AuthContext";
import { fmt, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { useErrorMessage } from "@/lib/errorMessages";
import { seedHomePanels, useHomePanels } from "@/lib/homePanels";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { PanelBody } from "./PanelBody";
import { DEFAULT_PANEL_IDS, PANEL_CATALOG, panelsOf, withPanel } from "./panelCatalog";
import type { StorePeriod } from "./StoreOverview";

const STRINGS = {
  en: {
    pick: "What table {n} shows",
    remove: "Remove {title}",
    add: "Add a table",
    reset: "Default tables",
    title: "Period in detail",
    viewAll: "View all",
    notAllowed: "This table is no longer available to you.",
  },
  ar: {
    pick: "ما يعرضه الجدول {n}",
    remove: "إزالة {title}",
    add: "إضافة جدول",
    reset: "الجداول الأساسية",
    title: "تفاصيل الفترة",
    viewAll: "عرض الكل",
    notAllowed: "هذا الجدول لم يعد متاحًا لك.",
  },
} satisfies Messages;

/** The tables this member has on Home now, for the page to know what to read. */
export function useHomePanelIds(): { ids: string[]; answer: HomeShortcuts | null } {
  const { user } = useAuth();
  const { answer, hint } = useHomePanels(useWorkspaceId(), user?.id);
  return { ids: answer?.shortcuts ?? hint ?? DEFAULT_PANEL_IDS, answer };
}

const RING = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Tailwind's `lg`: from here the tables stand in two columns. */
const WIDE = "(min-width: 64rem)";
const isWide = () => window.matchMedia(WIDE).matches;
function subscribeWide(onChange: () => void): () => void {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * The Home page's tables. The title of each is a menu that turns it into
 * another one; tables are added at the end and taken off at their corner. The
 * choice is this member's, saved as it is made. Until the server's answer is
 * in, the tables are there and cannot be changed (lib/shortcutRows).
 */
export function HomePanels({ period, recent, className }: { period: StorePeriod; recent: Order[] | null | undefined; className?: string }) {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const { ids, answer } = useHomePanelIds();
  // Quick picks answer out of order: only the last one's answer counts.
  const wide = useSyncExternalStore(subscribeWide, isWide);
  const asked = useRef(0);

  const panels = panelsOf(ids);
  const shown = panels.map((panel) => panel.id as string);
  const offered = PANEL_CATALOG.filter((panel) => answer?.available.includes(panel.id));
  const spare = offered.filter((panel) => !shown.includes(panel.id));

  async function save(next: HomeShortcuts, send: () => Promise<HomeShortcuts>) {
    if (!answer) return;
    const turn = (asked.current += 1);
    seedHomePanels(workspaceId, next);
    try {
      const saved = await send();
      if (turn === asked.current) seedHomePanels(workspaceId, saved);
    } catch (err) {
      if (turn !== asked.current) return;
      seedHomePanels(workspaceId, answer);
      toast.error(errorMessage(err, { HOME_PANEL_NOT_ALLOWED: t.notAllowed }));
    }
  }
  const arrange = (shortcuts: string[]) =>
    void save({ ...answer!, customized: true, shortcuts }, () => dashboardSetHomePanels(apiClient, workspaceId, shortcuts));

  // Two columns, each as tall as its own tables: a short one beside a long one left half a card empty.
  const placed = panels.map((panel, index) => ({ panel, index }));
  const columns = wide ? [placed.filter(({ index }) => index % 2 === 0), placed.filter(({ index }) => index % 2 === 1)] : [placed];

  return (
    <div className={className}>
      <div className="mb-3 flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 data-slot="part-title" className="text-lg font-semibold text-ink">
          {t.title}
        </h2>
        {answer && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {spare.length > 0 && panels.length < answer.max && (
              <span className="relative inline-flex">
                <IconPlus aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-primary" />
                <select
                  aria-label={t.add}
                  value=""
                  onChange={(event) => arrange([...shown, event.target.value])}
                  className={cn(
                    "h-9 cursor-pointer appearance-none rounded-lg border border-dashed border-line-strong bg-transparent ps-9 pe-4 text-[13px] font-medium text-primary hover:border-primary pointer-coarse:h-11 [&>option]:bg-paper-raised [&>option]:text-ink",
                    RING
                  )}
                >
                  <option value="" disabled hidden>
                    {t.add}
                  </option>
                  {spare.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.title[locale]}
                    </option>
                  ))}
                </select>
              </span>
            )}
            {answer.customized && (
              <button
                type="button"
                onClick={() => void save({ ...answer, customized: false, shortcuts: answer.defaults }, () => dashboardResetHomePanels(apiClient, workspaceId))}
                className={cn("cursor-pointer rounded text-[13px] font-medium text-ink-soft hover:text-ink hover:underline pointer-coarse:py-3", RING)}
              >
                {t.reset}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {columns.map((column, at) => (
          <ul key={at} className="grid min-w-0 grid-cols-1 gap-4">
            {column.map(({ panel, index }) => {
          const title = panel.title[locale];
          const Glyph = panel.icon;
          return (
            <li key={panel.id} className="min-w-0">
              <Card data-slot="home-panel" className="board-card min-w-0 gap-0 overflow-hidden p-0">
                <div className="flex min-w-0 items-center gap-2 py-2.5 ps-4 pe-2 md:ps-5 md:pe-3">
                  <Glyph aria-hidden strokeWidth={1.75} className="size-[18px] shrink-0 text-primary" />
                  {answer ? (
                    <TitleMenu
                      as="h3"
                      label={fmt(t.pick, { n: index + 1 })}
                      value={panel.id}
                      options={offered.map((option) => ({ value: option.id, label: option.title[locale] }))}
                      onChange={(next) => arrange(withPanel(shown, index, next))}
                    />
                  ) : (
                    <h3 className="flex min-h-9 min-w-0 items-center truncate text-base font-semibold text-ink pointer-coarse:min-h-11">{title}</h3>
                  )}
                  <ViewLink
                    to={panel.to}
                    className={cn("ms-auto shrink-0 rounded px-1 text-[13px] font-medium text-primary hover:underline pointer-coarse:py-3", RING)}
                  >
                    {t.viewAll}
                  </ViewLink>
                  {answer && (
                    <button
                      type="button"
                      aria-label={fmt(t.remove, { title })}
                      onClick={() => arrange(shown.filter((id) => id !== panel.id))}
                      className={cn("grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-ink-soft hover:bg-paper-sunken hover:text-ink pointer-coarse:size-11", RING)}
                    >
                      <IconClose className="size-4" aria-hidden />
                    </button>
                  )}
                </div>
                <div className={cn("min-w-0 flex-1 transition-opacity", period.overview.loading && period.overview.data && "opacity-60")}>
                  <PanelBody id={panel.id} title={title} period={period} recent={recent} />
                </div>
              </Card>
            </li>
          );
            })}
          </ul>
        ))}
      </div>
    </div>
  );
}
