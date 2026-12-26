import { Suspense, lazy } from "react";
import type { ReportsBoardDimension, ReportsBoardExplore, ReportsKpiKey } from "@store-builder/api-client";
import { BoardCard, RankBars, TrendChart } from "@/components/board";
import { DataState } from "@/components/DataState";
import { useReport, type ReportRange } from "@/lib/reportRange";
import { useLocale, useT, textIn, type Messages } from "@/i18n/LocaleContext";
import { ROWS, kpiChange, markedPoints, type BoardCardProps } from "./boardCards";
import type { SavedCardDef } from "./boardLayout";
import { changeOf, formatMetric, formatMetricAxis, isInverted, numberOf, type BoardMetric } from "./boardMetrics";
import { useRowName } from "./boardWords";

// The list reports' own reading of a table: fetched only for a board that holds one.
const ListReportCard = lazy(() => import("./ListReportPage").then((page) => ({ default: page.ListReportCard })));

const STRINGS = {
  en: { empty: "No data for these dates." },
  ar: { empty: "لا توجد بيانات في هذه الفترة." },
} satisfies Messages;

export interface SavedCardProps extends Omit<BoardCardProps, "def" | "board"> {
  def: SavedCardDef;
  workspaceId: string;
  range: ReportRange;
  /** One split's rows, asked for once however many cards show it. */
  explore: (by: ReportsBoardDimension) => Promise<ReportsBoardExplore>;
}

/** A report this member kept on their board: its line, or its first rows. */
export function SavedCard(props: SavedCardProps) {
  const { def, sales, currentLabel, previousLabel, link, notes, workspaceId, range } = props;
  const { locale } = useLocale();
  const title = textIn(def.title, locale);
  const to = def.to && link(def.to);

  if (def.list) {
    return (
      <Suspense fallback={<BoardCard title={title} to={to} />}>
        <ListReportCard def={def.list} title={title} to={to} workspaceId={workspaceId} range={range} notes={notes} />
      </Suspense>
    );
  }
  if (!def.report) return null;
  const { metric, by } = def.report;
  if (by !== "time") return <SplitCard {...props} title={title} to={to} metric={metric} by={by} />;
  const kpi = metric as ReportsKpiKey;
  return (
    <BoardCard title={title} to={to} value={formatMetric(metric, sales.kpis[kpi].value, sales.currency)} change={kpiChange(sales, kpi)} inverted={isInverted(metric)}>
      <TrendChart
        points={markedPoints(sales, metric, notes)}
        format={(value) => formatMetric(metric, value, sales.currency)}
        formatAxis={(value) => formatMetricAxis(metric, value)}
        summary={title}
        currentLabel={currentLabel}
        previousLabel={previousLabel}
      />
    </BoardCard>
  );
}

function SplitCard({ title, to, metric, by, explore, currentLabel, previousLabel }: SavedCardProps & { title: string; to?: string; metric: BoardMetric; by: ReportsBoardDimension }) {
  const t = useT(STRINGS);
  const rowName = useRowName();
  const { data, loading, error, reload } = useReport(() => explore(by), [explore, by]);
  const value = (row: object) => numberOf(row, metric) ?? 0;
  const rows = data
    ? [...data.rows]
        .filter((row) => value(row) > 0)
        .sort((a, b) => value(b) - value(a))
        .slice(0, ROWS)
    : [];
  return (
    <BoardCard title={title} to={to}>
      <DataState loading={loading && !data} error={error} onRetry={reload}>
        {data && (
          <RankBars
            empty={t.empty}
            currentLabel={currentLabel}
            previousLabel={previousLabel}
            max={metric.endsWith("Rate") ? 100 : undefined}
            rows={rows.map((row) => {
              const previous = data.compare === "none" ? null : (numberOf(row.previous, metric) ?? 0);
              return {
                key: row.key ?? "-",
                label: rowName(by, row),
                value: value(row),
                previous,
                display: formatMetric(metric, value(row), data.currency),
                displayPrevious: previous === null ? undefined : formatMetric(metric, previous, data.currency),
                change: previous === null ? undefined : changeOf(row, metric),
                inverted: isInverted(metric),
                to: by === "product" && row.key ? `/catalog/${row.key}` : undefined,
              };
            })}
          />
        )}
      </DataState>
    </BoardCard>
  );
}
