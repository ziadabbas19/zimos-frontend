import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import {
  reportsBoardExplore,
  reportsBoardGet,
  reportsBoardGetTargets,
  reportsGetSales,
  type ReportsBoardCardSize,
  type ReportsBoardDimension,
  type ReportsBoardExplore,
  type ReportsBoardTargets,
} from "@store-builder/api-client";
import { Button, cn } from "@store-builder/ui";
import { DataState } from "@/components/DataState";
import { IconCaretDown, IconExpand, IconRefresh, IconSearch, IconSliders, IconMilestone, IconTip } from "@/components/icons";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { overlayTarget } from "@/components/overlayRoot";
import { saveBoardLook, useAnalyticsBoard } from "@/lib/analyticsBoard";
import { REPORT_CURRENCIES_ENABLED } from "@/lib/features";
import { useReportMoney } from "@/lib/reportCurrencies";
import { apiClient } from "@/lib/apiClient";
import { useErrorMessage } from "@/lib/errorMessages";
import { useVisibleInterval } from "@/lib/useVisibleInterval";
import { hasPermission } from "@/lib/permissions";
import { getStoreZone, rangeKey, reportQuery, startOfStoreDay, storeToday, useReport, type ReportRange } from "@/lib/reportRange";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { Insights } from "../reports/Insights";
import { BoardEditor } from "./BoardEditor";
import { BoardCardOf, BoardNumber } from "./boardCards";
import { EXPLORE_PATH, withRange } from "./boardMetrics";
import { boardParts, sizeOf, type BoardPart } from "./boardLayout";
import { inCurrency, targetsInCurrency } from "./boardMoney";
import { BOARD_CATALOG, isNumber } from "./cardCatalog";
import { CurrencySwitch } from "./CurrencySwitch";
import { MoneyButton } from "./MoneyButton";
import { NotesButton } from "./NotesButton";
import { SavedCard } from "./SavedCard";
import { TargetsCard, TargetsDialog } from "./Targets";
import { useTimeline } from "./timeline";
import { ViewLink } from "@/components/ViewLink";
import { dateFormat } from "@/lib/dates";

const STRINGS = {
  en: {
    refreshed: "Updated at {time}",
    refresh: "Refresh the numbers",
    auto: "Auto-refresh",
    fullscreen: "Full screen",
    leaveFullscreen: "Leave full screen",
    customize: "Customize",
    targets: "Targets",
    explore: "All reports",
    more: "More tools",
    less: "Fewer tools",

    comparison: "Comparison",
    insights: "Insights",
    nothing: "No cards in this section yet.",
    empty: "Your board is empty. Press Customize to add cards.",
  },
  ar: {
    refreshed: "آخر تحديث {time}",
    refresh: "تحديث الأرقام",
    auto: "تحديث تلقائي",
    fullscreen: "ملء الشاشة",
    leaveFullscreen: "الخروج من ملء الشاشة",
    customize: "تخصيص",
    targets: "الأهداف",
    explore: "كل التقارير",
    more: "أدوات أكثر",
    less: "أدوات أقل",

    comparison: "المقارنة",
    insights: "قراءة الأرقام",
    nothing: "لا توجد بطاقات في هذا القسم بعد.",
    empty: "لوحتك فارغة. اضغط «تخصيص» لإضافة بطاقات.",
  },
} satisfies Messages;

const AUTO_KEY = "zimos.analytics.autoRefresh";
// Whether this member keeps the board's other tools open: shut for a first look, remembered once opened.
const MORE_KEY = "zimos.analytics.moreTools";

const AUTO_EVERY = 60_000;
/** Before the server has answered (or if it never does): its default board, the eight numbers and every card. */
const DEFAULT_IDS = BOARD_CATALOG.filter((def, index) => !isNumber(def) || index < 8).map((def) => def.id);

const COLUMNS: Record<ReportsBoardCardSize, string> = { small: "", wide: "md:col-span-2", full: "md:col-span-2 lg:col-span-3" };

/** "1 – 21 Dec", with the year where the two periods are not of the same one. */
function periodLabel(range: { from: string; to: string }, withYear: boolean): string {
  const format = dateFormat({ day: "numeric", month: "short", year: withYear ? "numeric" : undefined, timeZone: getStoreZone() });
  return format.formatRange(new Date(range.from), new Date(new Date(range.to).getTime() - 1));
}

function readMore(): boolean {
  try {
    return localStorage.getItem(MORE_KEY) === "1";
  } catch {
    return false;
  }
}

function readAuto(): boolean {
  try {
    return localStorage.getItem(AUTO_KEY) === "1";

  } catch {
    return false;
  }
}

/**
 * The board over the whole window, and the browser's own full screen where it
 * grants one. Drawn in the overlay root, not made the full screen element
 * itself: a dialog opened from it would be left behind it, unseen.
 */
function useFullView() {
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return;
    const page = document.documentElement;
    const overflow = page.style.overflow;
    page.style.overflow = "hidden";
    // Refused in some windows and embedded browsers: the board still fills the window.
    page.requestFullscreen?.()?.catch(() => undefined);
    const onChange = () => !document.fullscreenElement && setFull(false);
    // The browser's full screen takes Escape for itself; without it Escape comes here.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("[role=dialog]")) setFull(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKey);
      page.style.overflow = overflow;
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, [full]);
  return [full, setFull] as const;
}

/**
 * The Analytics overview: the numbers on top, then the cards, all as this
 * member arranged them, each against the comparison period. Two requests feed
 * every card, so the figures on the page are of one moment.
 */
export function BoardTab({ workspaceId, range, onRefresh }: { workspaceId: string; range: ReportRange; onRefresh: () => void }) {
  const t = useT(STRINGS);
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const mayEditTargets = hasPermission(currentWorkspace?.permissions, "workspace.manage");
  const [full, setFull] = useFullView();
  const [customizing, setCustomizing] = useState(false);
  const [editingTargets, setEditingTargets] = useState(false);
  const [auto, setAuto] = useState(readAuto);
  const [more, setMore] = useState(readMore);
  const moreId = useId();


  const { answer, hint } = useAnalyticsBoard(workspaceId, user?.id);
  const permissions = currentWorkspace?.permissions;
  const parts = boardParts(answer?.shortcuts ?? hint ?? DEFAULT_IDS, answer?.sections ?? {}, permissions);
  const sizes = answer?.sizes ?? {};
  const money = useReportMoney(workspaceId, user?.id);
  const toast = useToast();
  const errorMessage = useErrorMessage();

  const { data: loaded, loading, error, reload } = useReport(async () => {
    const query = reportQuery(range);
    const [sales, board] = await Promise.all([reportsGetSales(apiClient, workspaceId, query), reportsBoardGet(apiClient, workspaceId, query)]);
    return { sales, board };
  }, [workspaceId, rangeKey(range)]);

  const data = useMemo(() => loaded && { sales: inCurrency(loaded.sales, money), board: inCurrency(loaded.board, money) }, [loaded, money]);

  // The splits only a saved report shows, each asked for once per reading of the board.
  // Another currency is a different reading of the same rows, not another request.
  const asked = JSON.stringify([rangeKey(range), loaded?.board.refreshedAt]);
  const read = useMemo(() => {
    const kept = new Map<ReportsBoardDimension, Promise<ReportsBoardExplore>>();
    const [key] = JSON.parse(asked) as [string];
    return (by: ReportsBoardDimension) => {
      const running = kept.get(by) ?? reportsBoardExplore(apiClient, workspaceId, { ...(JSON.parse(key) as ReturnType<typeof reportQuery>), by, limit: 200 });
      kept.set(by, running);
      // A failed one is asked again when its card is.
      running.catch(() => kept.delete(by));
      return running;
    };
  }, [asked, workspaceId]);
  const explore = useMemo(() => (by: ReportsBoardDimension) => read(by).then((report) => inCurrency(report, money)), [read, money]);
  const timeline = useTimeline(workspaceId, range);

  // Asking again moves the range's end to now. A range that ended before today has no
  // later end, so it is read again as it is: its orders still get delivered and returned.
  const ended = new Date(range.to).getTime() <= startOfStoreDay(storeToday()).getTime();
  const refresh = ended ? reload : onRefresh;

  // Beside the numbers, never in their way: a board without its targets is still a board.
  const refreshedAt = data?.board.refreshedAt;
  // Read with the first board, and again with each later one: the first board's own arrival asks for nothing.
  const firstBoard = useRef<string | undefined>(undefined);
  if (refreshedAt && !firstBoard.current) firstBoard.current = refreshedAt;
  const laterBoard = refreshedAt === firstBoard.current ? undefined : refreshedAt;
  const [targets, setTargets] = useState<ReportsBoardTargets | null>(null);
  useEffect(() => {
    let left = false;
    reportsBoardGetTargets(apiClient, workspaceId)
      .then((answer) => !left && setTargets(answer))
      .catch(() => undefined);
    return () => {
      left = true;
    };
  }, [workspaceId, laterBoard]);

  useVisibleInterval(refresh, AUTO_EVERY, auto);


  function toggleMore() {
    setMore(!more);
    try {
      localStorage.setItem(MORE_KEY, more ? "0" : "1");
    } catch {
      // Private mode: for this visit only.
    }
  }

  function toggleAuto() {
    setAuto(!auto);
    try {
      localStorage.setItem(AUTO_KEY, auto ? "0" : "1");
    } catch {
      // Private mode: on for this visit only.
    }
  }

  const link = useCallback((to: string) => withRange(to, params), [params]);
  const setInsights = (on: boolean) => saveBoardLook(workspaceId, { insights: on }).catch((err: unknown) => toast.error(errorMessage(err)));

  const years = data && new Set([data.sales.range, data.sales.previousRange].flatMap((r) => (r ? [new Date(r.from).getFullYear(), new Date(r.to).getFullYear()] : []))).size > 1;

  const targetsCard = targets && <TargetsCard targets={targetsInCurrency(targets, money)} onEdit={mayEditTargets ? () => setEditingTargets(true) : undefined} />;

  const view = (
    <div data-slot="analytics-board" className={cn("space-y-[var(--bento-gap,1rem)]", full && "fixed inset-0 z-40 overflow-y-auto bg-paper p-6")}>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5">
        <Button variant="ghost" size="sm" onClick={refresh} aria-label={t.refresh} title={t.refresh} className="-ms-2 font-normal text-ink-soft">
          <IconRefresh className={cn("size-4", loading && "opacity-40")} aria-hidden />
          {refreshedAt && fmt(t.refreshed, { time: dateFormat({ timeStyle: "short" }).format(new Date(refreshedAt)) })}
        </Button>
        {/* Reading the numbers needs only these; the board's other tools wait behind one button, kept open by whoever opens it. */}
        <span className="me-auto" />
        <Button asChild variant="ghost" size="sm">
          <ViewLink to={link(EXPLORE_PATH)}>
            <IconSearch className="size-4" aria-hidden />
            {t.explore}
          </ViewLink>
        </Button>
        <Button variant="outline" size="sm" disabled={!answer} onClick={() => setCustomizing(true)}>
          <IconSliders className="size-4" aria-hidden />
          {t.customize}
        </Button>
        <Button variant="ghost" size="sm" aria-expanded={more} aria-controls={moreId} onClick={toggleMore}>
          {more ? t.less : t.more}
          <IconCaretDown className={cn("size-4 transition-transform", more && "rotate-180")} aria-hidden />
        </Button>
      </div>
      {more && (
        <div id={moreId} className="flex flex-wrap items-center justify-end gap-x-1 gap-y-1.5 rounded-xl border border-line bg-paper-raised/60 px-2 py-1">
          <label className="flex min-h-9 cursor-pointer items-center gap-2 px-2 text-sm text-ink-soft pointer-coarse:min-h-11">
            <input type="checkbox" checked={auto} onChange={toggleAuto} className="size-4 accent-primary" />
            {t.auto}
          </label>
          <Button variant="ghost" size="sm" aria-pressed={full} onClick={() => setFull(!full)} className="max-sm:hidden">
            <IconExpand className="size-4" aria-hidden />
            {full ? t.leaveFullscreen : t.fullscreen}
          </Button>
          {targets && mayEditTargets && (
            <Button variant="ghost" size="sm" onClick={() => setEditingTargets(true)}>
              <IconMilestone className="size-4" aria-hidden />
              {t.targets}
            </Button>
          )}
          <NotesButton workspaceId={workspaceId} timeline={timeline} />
          {/* With the store's rates, the currency is the address's and every member's; without, each member keeps their own. */}
          {REPORT_CURRENCIES_ENABLED ? <CurrencySwitch workspaceId={workspaceId} /> : answer && loaded && <MoneyButton workspaceId={workspaceId} money={money} base={loaded.sales.currency} />}
          {answer && !answer.insights && (
            <Button variant="ghost" size="sm" onClick={() => void setInsights(true)}>
              <IconTip className="size-4" aria-hidden />
              {t.insights}
            </Button>
          )}
        </div>
      )}


      <DataState loading={loading && !data} error={error} onRetry={reload}>
        {data && (
          <div aria-busy={loading} className={cn("space-y-[var(--bento-gap,1rem)] transition-opacity", loading && "opacity-60")}>
            {parts.length === 0 && <p className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-ink-soft">{t.empty}</p>}
            {parts.map((part, index) => (
              <Part key={part.id ?? "top"} part={part} empty={t.nothing}>
                {part.numbers.length > 0 && (
                  <div className="grid grid-cols-2 gap-[var(--bento-gap,1rem)] lg:grid-cols-4">
                    {part.numbers.map((def) => (
                      <BoardNumber key={def.id} def={def} sales={data.sales} link={link} />
                    ))}
                  </div>
                )}
                {index === 0 && targetsCard}
                {part.cards.length > 0 && (
                  <div className="grid grid-flow-dense gap-[var(--bento-gap,1rem)] md:grid-cols-2 lg:grid-cols-3">
                    {part.cards.map((def) => {
                      const props = {
                        sales: data.sales,
                        currentLabel: periodLabel(data.sales.range, Boolean(years)),
                        previousLabel: data.sales.previousRange ? periodLabel(data.sales.previousRange, Boolean(years)) : t.comparison,
                        link,
                        notes: timeline.entries,
                      };
                      return (
                        <div key={def.id} data-card={def.id} className={cn("min-w-0", COLUMNS[sizeOf(def, sizes)])}>
                          {def.report || def.list ? (
                            <SavedCard def={def} workspaceId={workspaceId} range={range} explore={explore} {...props} />
                          ) : (
                            <BoardCardOf def={def} board={data.board} {...props} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Part>
            ))}
            {parts.length === 0 && targetsCard}
          </div>
        )}
      </DataState>

      {/* After the cards: the page opens on the numbers themselves. */}
      {(answer?.insights ?? true) && <Insights workspaceId={workspaceId} range={range} money={money} onHide={answer ? () => void setInsights(false) : undefined} />}

      {customizing && answer && (
        <BoardEditor workspaceId={workspaceId} answer={answer} permissions={permissions} onClose={() => setCustomizing(false)} />
      )}
      {editingTargets && targets && (
        <TargetsDialog workspaceId={workspaceId} targets={targets} onClose={() => setEditingTargets(false)} onSaved={setTargets} />
      )}
    </div>
  );
  return full ? createPortal(view, overlayTarget()) : view;
}

const CLOSED_KEY = "zimos.analytics.closedSections";
function readClosed(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(CLOSED_KEY) ?? "[]");
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

/** The cards under one heading, which folds them away on this device. Those before the first heading have none. */
function Part({ part, empty, children }: { part: BoardPart; empty: string; children: ReactNode }) {
  const id = useId();
  const [closed, setClosed] = useState(() => part.id !== null && readClosed().includes(part.id));
  if (part.id === null) return <>{children}</>;

  function toggle() {
    setClosed(!closed);
    try {
      const others = readClosed().filter((other) => other !== part.id);
      localStorage.setItem(CLOSED_KEY, JSON.stringify(closed ? others : [...others, part.id]));
    } catch {
      // Private mode: for this visit only.
    }
  }

  return (
    <section aria-labelledby={id} className="space-y-[var(--bento-gap,1rem)] pt-2">
      <h2>
        <button
          id={id}
          type="button"
          aria-expanded={!closed}
          onClick={toggle}
          className="-ms-1 flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-1 text-base font-semibold text-ink hover:text-primary focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:min-h-11"
        >
          <IconCaretDown className={cn("size-4 text-ink-soft transition-transform motion-reduce:transition-none", closed && "-rotate-90 rtl:rotate-90")} aria-hidden />
          <bdi>{part.name}</bdi>
        </button>
      </h2>
      {!closed &&
        (part.numbers.length + part.cards.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-ink-soft">{empty}</p>
        ) : (
          children
        ))}
    </section>
  );
}
