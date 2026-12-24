import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { reportsBoardExplore, reportsGetSales, type ReportsCompare } from "@store-builder/api-client";
import { Card } from "@store-builder/ui";
import { Change, PeakCard, RankBars } from "@/components/board";
import { DataState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { ReportTable, type ReportColumn } from "@/components/report";
import { Select } from "@/components/Select";
import { apiClient } from "@/lib/apiClient";
import { formatWindow } from "@/lib/analytics";
import { formatBucket, rangeKey, reportQuery, useReport, useReportRange, type ReportRange } from "@/lib/reportRange";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { DateRangeControl } from "../reports/DateRangeControl";
import { changePercent } from "../reports/parts";
import { EXPLORE_BY, METRICS_BY, changeOf, exploreLink, formatMetric, formatMetricAxis, isInverted, numberOf, seriesPoints, withRange, type BoardMetric, type ExploreBy } from "./boardMetrics";
import { BOARD_WORDS, exploreTitle, useRowName } from "./boardWords";
import { BoardButton } from "./BoardButton";
import { reportCardId } from "./boardLayout";
import { inCurrency } from "./boardMoney";
import { BOARD_CATALOG, isNumber } from "./cardCatalog";
import { NotesButton } from "./NotesButton";
import { PinButton } from "./PinButton";
import { ReportLibrary } from "./ReportLibrary";
import { useTimeline, withMarks } from "./timeline";
import { useAuth } from "@/context/AuthContext";
import { REPORT_CURRENCIES_ENABLED } from "@/lib/features";
import { useReportMoney } from "@/lib/reportCurrencies";
import { CurrencySwitch } from "./CurrencySwitch";

const STRINGS = {
  en: {
    library: "All reports",
    libraryHint: "Open a report, then change its number, what it is split by, and its dates.",
    backToBoard: "Analytics",
    metric: "Number",
    by: "Split by",
    total: "Total",
    previous: "Before",
    change: "Change",
    visitsNote: "Orders and sales here are those of the visits themselves. An order added by hand came from no visit.",
    ordersNote: "Every order of the period, wherever it was placed.",
    empty: "No data for these dates.",
  },
  ar: {
    library: "كل التقارير",
    libraryHint: "افتح أي تقرير، ثم غيّر الرقم وطريقة التقسيم والفترة.",
    backToBoard: "التحليلات",
    metric: "الرقم",
    by: "التقسيم حسب",
    total: "الإجمالي",
    previous: "قبلها",
    change: "التغيّر",
    visitsNote: "الطلبات والمبيعات هنا هي ما جاء من الزيارات نفسها. الطلب المضاف يدويًا لم يأتِ من زيارة.",
    ordersNote: "كل طلبات الفترة، أيًا كان مكان تسجيلها.",
    empty: "لا توجد بيانات في هذه الفترة.",
  },
} satisfies Messages;

interface ExploreRow {
  key: string;
  label: string;
  numbers: object;
  previous: object | null;
  /** The comparison period's own name for this row, over time only. */
  previousLabel?: string;
}

interface Explored {
  currency: string;
  compare: ReportsCompare;
  range: { from: string; to: string };
  previousRange: { from: string; to: string } | null;
  rows: ExploreRow[];
  /** Over time only: the period's own totals, which are not the rows added up (a session or a rate). */
  overTime: Awaited<ReturnType<typeof reportsGetSales>> | null;
}

const BARS = 10;
const VISIT_SPLITS = new Set<ExploreBy>(["device", "location", "landing", "referrer", "source", "social"]);

function Exploration({ workspaceId, range, metric, by, title }: { workspaceId: string; range: ReportRange; metric: BoardMetric; by: ExploreBy; title: string }) {
  const t = useT(STRINGS);
  const words = useT(BOARD_WORDS);
  const rowName = useRowName();
  const { user } = useAuth();
  const money = useReportMoney(workspaceId, user?.id);
  const timeline = useTimeline(workspaceId, range, by === "time");

  // What was read, as it came: the currency and the language only change how it reads, never ask again.
  const { data: read, loading, error, reload } = useReport(async () => {
    const query = reportQuery(range);
    if (by === "time") return { by, sales: await reportsGetSales(apiClient, workspaceId, query), split: null };
    return { by, sales: null, split: await reportsBoardExplore(apiClient, workspaceId, { ...query, by, limit: 200 }) };
  }, [workspaceId, rangeKey(range), by]);

  const data = useMemo<(Explored & { by: ExploreBy }) | null>(() => {
    if (!read) return null;
    if (read.sales) {
      const report = inCurrency(read.sales, money);
      return {
        ...report,
        by: read.by,
        overTime: report,
        rows: report.series.map((row, i) => {
          const before = report.previousSeries?.[i] ?? null;
          return {
            key: row.bucket,
            label: formatBucket(row.bucket, report.unit),
            numbers: row,
            previous: before,
            previousLabel: before ? formatBucket(before.bucket, report.unit) : undefined,
          };
        }),
      };
    }
    const report = inCurrency(read.split!, money);
    return { ...report, by: read.by, overTime: null, rows: report.rows.map((row) => ({ key: row.key ?? "-", label: rowName(read.by, row), numbers: row, previous: row.previous })) };
    // rowName is new each render; the name it gives a row changes with the language only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [read, money, rowName("source", { key: "direct" })]);

  // The rows on screen may still be those of the split before, while the next one loads.
  const shown = data && METRICS_BY[data.by].includes(metric) ? data : null;
  const compared = shown !== null && shown.compare !== "none";

  const columns = useMemo<ReportColumn<ExploreRow>[]>(() => {
    if (!shown) return [];
    const value = (row: ExploreRow, m: BoardMetric) => formatMetric(m, numberOf(row.numbers, m), shown.currency);
    const number = (m: BoardMetric): ReportColumn<ExploreRow> => ({
      key: m,
      header: words[m],
      align: "end",
      cell: (row) => <bdi className={m === metric ? "font-semibold text-ink" : undefined}>{value(row, m)}</bdi>,
      sortValue: (row) => numberOf(row.numbers, m),
      csv: (row) => csvNumber(m, numberOf(row.numbers, m)),
    });
    const change = (row: ExploreRow) => changeOf({ ...row.numbers, previous: row.previous }, metric);
    return [
      { key: "label", header: words[`by_${shown.by}`], cell: (row) => <bdi>{row.label}</bdi>, sortValue: (row) => (shown.by === "time" ? row.key : row.label), csv: (row) => row.label },
      number(metric),
      ...(compared
        ? ([
            {
              key: "previous",
              header: t.previous,
              align: "end",
              cell: (row) => <bdi title={row.previousLabel}>{formatMetric(metric, numberOf(row.previous, metric) ?? 0, shown.currency)}</bdi>,
              sortValue: (row) => numberOf(row.previous, metric) ?? 0,
              csv: (row) => csvNumber(metric, numberOf(row.previous, metric) ?? 0),
            },
            { key: "change", header: t.change, align: "end", cell: (row) => <Change percent={change(row)} inverted={isInverted(metric)} />, sortValue: change, csv: change },
          ] satisfies ReportColumn<ExploreRow>[])
        : []),
      ...METRICS_BY[shown.by].filter((m) => m !== metric).map(number),
    ];
  }, [shown, metric, compared, words, t]);

  const top = useMemo(() => {
    const amount = (row: ExploreRow) => numberOf(row.numbers, metric) ?? 0;
    return [...(shown?.rows ?? [])]
      .filter((row) => amount(row) > 0)
      .sort((a, b) => amount(b) - amount(a))
      .slice(0, BARS);
  }, [shown, metric]);

  const label = (r: { from: string; to: string } | null) => (r ? formatWindow(r.from, r.to) : "");
  const total = shown?.overTime?.kpis[metric as "totalSales"];

  return (
    <DataState loading={loading && !shown} error={error} onRetry={reload}>
      {shown && (
        <div aria-busy={loading} className="space-y-4">
          {shown.overTime && (
            <div className="-mb-2 flex justify-end">
              <NotesButton workspaceId={workspaceId} timeline={timeline} />
            </div>
          )}
          {shown.overTime ? (
            <PeakCard
              currentLabel={label(shown.range)}
              previousLabel={label(shown.previousRange)}
              height={300}
              metrics={[
                {
                  key: metric,
                  label: title,
                  value: total?.value ?? 0,
                  change: compared ? changePercent(total?.value, total?.previous) : undefined,
                  format: (value) => formatMetric(metric, value, shown.currency),
                  formatAxis: (value) => formatMetricAxis(metric, value),
                  points: withMarks(seriesPoints(shown.overTime, metric), shown.rows.map((row) => row.key), shown.overTime.unit, timeline.entries),
                },
              ]}
            />
          ) : (
            <Card className="gap-0 p-4 sm:p-5">
              <h2 className="mb-4 text-base font-semibold text-ink">{title}</h2>
              <RankBars
                empty={t.empty}
                currentLabel={label(shown.range)}
                previousLabel={label(shown.previousRange)}
                max={metric.endsWith("Rate") ? 100 : undefined}
                rows={top.map((row) => {
                  const previous = compared ? (numberOf(row.previous, metric) ?? 0) : null;
                  return {
                    key: row.key,
                    label: row.label,
                    value: numberOf(row.numbers, metric) ?? 0,
                    previous,
                    display: formatMetric(metric, numberOf(row.numbers, metric), shown.currency),
                    displayPrevious: previous === null ? undefined : formatMetric(metric, previous, shown.currency),
                    change: compared ? changeOf({ ...row.numbers, previous: row.previous }, metric) : undefined,
                    inverted: isInverted(metric),
                    to: shown.by === "product" ? `/catalog/${row.key}` : undefined,
                  };
                })}
              />
            </Card>
          )}
          <ReportTable
            key={shown.by}
            caption={title}
            note={shown.by === "time" ? undefined : VISIT_SPLITS.has(shown.by) ? t.visitsNote : t.ordersNote}
            columns={columns}
            rows={shown.rows}
            rowKey={(row) => row.key}
            defaultSort={shown.by === "time" ? undefined : { key: metric, dir: "desc" }}
            exportName={`zimos-${metric}-${shown.by}${money ? `-${shown.currency.toLowerCase()}` : ""}`}
            range={range}
            pageSize={20}
            empty={t.empty}
          />
        </div>
      )}
    </DataState>
  );
}

/** Money in major units in the file, as a spreadsheet adds it up; the rest as it is. */
function csvNumber(metric: BoardMetric, value: number | null): number | null {
  if (value === null) return null;
  return /Sales$|^discounts$|Value$/.test(metric) ? value / 100 : value;
}

/**
 * `/analytics/explore`: with nothing picked, the list of every report; with a
 * number and a way to split it in the address, that report as a chart and a
 * table that exports. Any report is a link.
 */
export function ExplorePage() {
  const t = useT(STRINGS);
  const words = useT(BOARD_WORDS);
  const { locale } = useLocale();
  const workspaceId = useWorkspaceId();
  const [params, setParams] = useSearchParams();
  const { range, setPreset, setDays, setCompare } = useReportRange();

  const asked = params.get("by") as ExploreBy | null;
  const by = asked && EXPLORE_BY.includes(asked) ? asked : null;
  if (!by) {
    return (
      <div>
        <PageHeader title={t.library} description={t.libraryHint} back={{ to: withRange("/analytics", params), label: t.backToBoard }} />
        <ReportLibrary />
      </div>
    );
  }

  const known = METRICS_BY[by];
  const askedMetric = params.get("metric") as BoardMetric | null;
  const metric = askedMetric && known.includes(askedMetric) ? askedMetric : known[0];
  const title = exploreTitle(locale, metric, by);
  // A report the board has a card for is pinned under the card's name, as the list names it.
  const pin = BOARD_CATALOG.find((def) => !isNumber(def) && def.to === exploreLink(metric, by))?.id ?? `${metric}:${by}`;

  const set = (key: "metric" | "by", value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set(key, value);
        return next;
      },
      { replace: true }
    );

  return (
    <div>
      <PageHeader title={title} detail={formatWindow(range.from, range.to)} back={{ to: withRange("/analytics/explore", params), label: t.library }} actions={
          <>
            <BoardButton id={reportCardId(metric, by)} />
            <PinButton key={pin} id={pin} title={title} />
          </>
        } />
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <label className="min-w-0 max-sm:flex-1">
          <span className="mb-1 block text-xs font-medium text-ink-soft">{t.metric}</span>
          <Select value={metric} onChange={(event) => set("metric", event.target.value)} className="min-w-44 pointer-coarse:h-11 max-sm:min-w-0">
            {known.map((value) => (
              <option key={value} value={value}>
                {words[value]}
              </option>
            ))}
          </Select>
        </label>
        <label className="min-w-0 max-sm:flex-1">
          <span className="mb-1 block text-xs font-medium text-ink-soft">{t.by}</span>
          <Select value={by} onChange={(event) => set("by", event.target.value)} className="min-w-44 pointer-coarse:h-11 max-sm:min-w-0">
            {EXPLORE_BY.map((value) => (
              <option key={value} value={value}>
                {words[`by_${value}`]}
              </option>
            ))}
          </Select>
        </label>
        {REPORT_CURRENCIES_ENABLED && <CurrencySwitch workspaceId={workspaceId} layout="field" />}
        <div className="max-sm:w-full sm:ms-auto">
          <DateRangeControl range={range} onPreset={setPreset} onDays={setDays} onCompare={setCompare} />
        </div>
      </div>
      <Exploration workspaceId={workspaceId} range={range} metric={metric} by={by} title={title} />
    </div>
  );
}
