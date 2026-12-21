import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { reportsBoardGet, reportsBoardGetTargets, reportsGetSales, type ReportsBoardTargets } from "@store-builder/api-client";
import { Button, cn } from "@store-builder/ui";
import { DataState } from "@/components/DataState";
import { IconExpand, IconRefresh, IconSearch, IconSliders, IconMilestone } from "@/components/icons";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { readAnalyticsBoard, resetAnalyticsBoard, saveAnalyticsBoard, seedAnalyticsBoard, useAnalyticsBoard } from "@/lib/analyticsBoard";
import { apiClient } from "@/lib/apiClient";
import { hasPermission } from "@/lib/permissions";
import { rangeKey, reportQuery, useReport, type ReportRange } from "@/lib/reportRange";
import { fmt, getIntlLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { ShortcutRowEditor, type ShortcutRowEditorProps } from "@/pages/home/CustomizeShortcutsDialog";
import { BoardCardOf, BoardNumber } from "./boardCards";
import { EXPLORE_PATH, withRange } from "./boardMetrics";
import { BOARD_CATALOG, BOARD_CATEGORIES, BOARD_ENTRIES, cardsOf, isNumber } from "./cardCatalog";
import { TargetsCard, TargetsDialog } from "./Targets";
import { ViewLink } from "@/components/ViewLink";

const STRINGS = {
  en: {
    refreshed: "Updated at {time}",
    refresh: "Refresh the numbers",
    auto: "Auto-refresh",
    fullscreen: "Full screen",
    customize: "Customize",
    targets: "Targets",
    explore: "All reports",
    comparison: "Comparison",
    empty: "Your board is empty. Press Customize to add cards.",
  },
  ar: {
    refreshed: "آخر تحديث {time}",
    refresh: "تحديث الأرقام",
    auto: "تحديث تلقائي",
    fullscreen: "ملء الشاشة",
    customize: "تخصيص",
    targets: "الأهداف",
    explore: "كل التقارير",
    comparison: "المقارنة",
    empty: "لوحتك فارغة. اضغط «تخصيص» لإضافة كروت.",
  },
} satisfies Messages;

const EDITOR_WORDS: ShortcutRowEditorProps["words"] = {
  en: {
    title: "Customize your board",
    description: "Choose the cards of your Analytics page and their order. This is yours alone, in this store.",
    current: "On your board",
    none: "Nothing here yet. Add a card from the list.",
    add: "Add a card",
    search: "Search cards",
    noMatch: "No card matches your search.",
    saved: "Your board is updated.",
    restored: "Default board restored. Press Done to save.",
  },
  ar: {
    title: "تخصيص لوحتك",
    description: "اختر كروت صفحة التحليلات وترتيبها. هذا الترتيب لك وحدك في هذا المتجر.",
    current: "على لوحتك",
    none: "لا يوجد شيء هنا بعد. أضف كارتًا من القائمة.",
    add: "إضافة كارت",
    search: "ابحث في الكروت",
    noMatch: "لا يوجد كارت يطابق بحثك.",
    saved: "تم تحديث لوحتك.",
    restored: "استُعيدت اللوحة الافتراضية. اضغط «تم» للحفظ.",
  },
};

const AUTO_KEY = "zimos.analytics.autoRefresh";
const AUTO_EVERY = 60_000;
/** Before the server has answered (or if it never does): its default board, the eight numbers and every card. */
const DEFAULT_IDS = BOARD_CATALOG.filter((def, index) => !isNumber(def) || index < 8).map((def) => def.id);

/** "1 – 21 Dec", with the year where the two periods are not of the same one. */
function periodLabel(range: { from: string; to: string }, withYear: boolean): string {
  const format = new Intl.DateTimeFormat(getIntlLocale(), { day: "numeric", month: "short", year: withYear ? "numeric" : undefined });
  return format.formatRange(new Date(range.from), new Date(new Date(range.to).getTime() - 1));
}

function readAuto(): boolean {
  try {
    return localStorage.getItem(AUTO_KEY) === "1";
  } catch {
    return false;
  }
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
  const boardRef = useRef<HTMLDivElement>(null);
  const [customizing, setCustomizing] = useState(false);
  const [editingTargets, setEditingTargets] = useState(false);
  const [auto, setAuto] = useState(readAuto);

  const { answer, hint } = useAnalyticsBoard(workspaceId, user?.id);
  const cards = cardsOf(answer?.shortcuts ?? hint ?? DEFAULT_IDS);

  const { data, loading, error, reload } = useReport(async () => {
    const query = reportQuery(range);
    const [sales, board] = await Promise.all([reportsGetSales(apiClient, workspaceId, query), reportsBoardGet(apiClient, workspaceId, query)]);
    return { sales, board };
  }, [workspaceId, rangeKey(range)]);

  // Beside the numbers, never in their way: a board without its targets is still a board.
  const refreshedAt = data?.board.refreshedAt;
  const [targets, setTargets] = useState<ReportsBoardTargets | null>(null);
  useEffect(() => {
    let left = false;
    reportsBoardGetTargets(apiClient, workspaceId)
      .then((answer) => !left && setTargets(answer))
      .catch(() => undefined);
    return () => {
      left = true;
    };
  }, [workspaceId, refreshedAt]);

  useEffect(() => {
    if (!auto) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") onRefresh();
    }, AUTO_EVERY);
    return () => window.clearInterval(timer);
  }, [auto, onRefresh]);

  function toggleAuto() {
    setAuto(!auto);
    try {
      localStorage.setItem(AUTO_KEY, auto ? "0" : "1");
    } catch {
      // Private mode: on for this visit only.
    }
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void boardRef.current?.requestFullscreen?.();
  }

  const link = useCallback((to: string) => withRange(to, params), [params]);
  const refreshRow = useCallback(() => void readAnalyticsBoard(workspaceId), [workspaceId]);

  const years = data && new Set([data.sales.range, data.sales.previousRange].flatMap((r) => (r ? [new Date(r.from).getFullYear(), new Date(r.to).getFullYear()] : []))).size > 1;
  const numbers = cards.filter(isNumber);
  const others = cards.filter((def) => !isNumber(def));

  return (
    <div ref={boardRef} data-slot="analytics-board" className="space-y-[var(--bento-gap,1rem)] [&:fullscreen]:overflow-y-auto [&:fullscreen]:bg-paper [&:fullscreen]:p-6">
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5">
        <Button variant="ghost" size="sm" onClick={onRefresh} aria-label={t.refresh} title={t.refresh} className="-ms-2 font-normal text-ink-soft">
          <IconRefresh className={cn("size-4", loading && "opacity-40")} aria-hidden />
          {refreshedAt && fmt(t.refreshed, { time: new Intl.DateTimeFormat(getIntlLocale(), { timeStyle: "short" }).format(new Date(refreshedAt)) })}
        </Button>
        <label className="me-auto flex min-h-9 cursor-pointer items-center gap-2 px-2 text-sm text-ink-soft pointer-coarse:min-h-11">
          <input type="checkbox" checked={auto} onChange={toggleAuto} className="size-4 accent-primary" />
          {t.auto}
        </label>
        <Button variant="ghost" size="sm" onClick={toggleFullscreen} className="max-sm:hidden">
          <IconExpand className="size-4" aria-hidden />
          {t.fullscreen}
        </Button>
        {targets && mayEditTargets && (
          <Button variant="ghost" size="sm" onClick={() => setEditingTargets(true)}>
            <IconMilestone className="size-4" aria-hidden />
            {t.targets}
          </Button>
        )}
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
      </div>

      <DataState loading={loading && !data} error={error} onRetry={reload}>
        {data && (
          <div aria-busy={loading} className={cn("space-y-[var(--bento-gap,1rem)] transition-opacity", loading && "opacity-60")}>
            {cards.length === 0 && <p className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-ink-soft">{t.empty}</p>}
            {numbers.length > 0 && (
              <div className="grid grid-cols-2 gap-[var(--bento-gap,1rem)] lg:grid-cols-4">
                {numbers.map((def) => (
                  <BoardNumber key={def.id} def={def} sales={data.sales} link={link} />
                ))}
              </div>
            )}
            {targets && <TargetsCard targets={targets} onEdit={mayEditTargets ? () => setEditingTargets(true) : undefined} />}
            {others.length > 0 && (
              <div className="grid grid-flow-dense gap-[var(--bento-gap,1rem)] md:grid-cols-2 lg:grid-cols-3">
                {others.map((def) => (
                  <div key={def.id} data-card={def.id} className={cn("min-w-0", def.wide && "md:col-span-2")}>
                    <BoardCardOf
                      def={def}
                      sales={data.sales}
                      board={data.board}
                      currentLabel={periodLabel(data.sales.range, Boolean(years))}
                      previousLabel={data.sales.previousRange ? periodLabel(data.sales.previousRange, Boolean(years)) : t.comparison}
                      link={link}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </DataState>

      {customizing && answer && (
        <ShortcutRowEditor
          open
          onOpenChange={setCustomizing}
          answer={answer}
          catalog={BOARD_ENTRIES}
          groups={BOARD_CATEGORIES}
          idPrefix="analytics-board"
          words={EDITOR_WORDS}
          refresh={refreshRow}
          save={(ids) => saveAnalyticsBoard(workspaceId, ids)}
          reset={() => resetAnalyticsBoard(workspaceId)}
          onSaved={(saved) => seedAnalyticsBoard(workspaceId, saved)}
        />
      )}
      {editingTargets && targets && (
        <TargetsDialog workspaceId={workspaceId} targets={targets} onClose={() => setEditingTargets(false)} onSaved={setTargets} />
      )}
    </div>
  );
}
