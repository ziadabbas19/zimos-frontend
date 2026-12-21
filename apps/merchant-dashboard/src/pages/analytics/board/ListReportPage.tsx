import { useMemo } from "react";
import { Navigate, useParams, useSearchParams } from "react-router-dom";
import { reportsBoardList, type ReportsBoardColumnType, type ReportsBoardList, type ReportsBoardListRow } from "@store-builder/api-client";
import { Card } from "@store-builder/ui";
import { PeakCard, RankBars } from "@/components/board";
import { DataState } from "@/components/DataState";
import { PageHeader } from "@/components/PageHeader";
import { ReportTable, type ReportColumn } from "@/components/report";
import { fmt, getIntlLocale, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount, formatWindow } from "@/lib/analytics";
import { apiClient } from "@/lib/apiClient";
import { formatDate, formatMinorMoney, placeName } from "@/lib/format";
import { providerName } from "@/lib/providers";
import { formatBucket, formatCompactMoney, useReport, useReportRange, type ReportRange } from "@/lib/reportRange";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { DateRangeControl } from "../reports/DateRangeControl";
import { formatRate } from "../reports/parts";
import { EXPLORE_PATH, withRange } from "./boardMetrics";
import { useRowName } from "./boardWords";
import { listReport, type ListReportDef } from "./listReports";
import { LIST_WORDS, type ListWord } from "./listWords";
import { PinButton } from "./PinButton";

const STRINGS = {
  en: {
    library: "All reports",
    today: "As it stands today",
    empty: "No data for these dates.",
    emptyNow: "Nothing here yet.",
    first: "The first {n} rows. Pick shorter dates to see the rest.",
  },
  ar: {
    library: "كل التقارير",
    today: "الوضع الحالي اليوم",
    empty: "لا توجد بيانات في هذه الفترة.",
    emptyNow: "لا يوجد شيء هنا بعد.",
    first: "أول {n} صف. اختر فترة أقصر لترى الباقي.",
  },
} satisfies Messages;

const BARS = 10;
const NUMBERS = new Set<ReportsBoardColumnType>(["count", "money", "rate", "decimal", "hours", "days", "ms", "score"]);
const OPENS: Partial<Record<ReportsBoardColumnType, [idKey: string, path: string]>> = {
  order: ["orderId", "/orders"],
  customer: ["customerId", "/customers"],
  product: ["productId", "/catalog"],
};

const number = (value: number) => new Intl.NumberFormat(getIntlLocale(), { maximumFractionDigits: 1 }).format(value);

/** A cell as it is read, by its column's type. */
function useCellText(report: ReportsBoardList | null) {
  const words = useT(LIST_WORDS);
  const rowName = useRowName();
  return (key: string, type: ReportsBoardColumnType, value: string | number | null | undefined): string => {
    if (value === null || value === undefined || value === "") return NUMBERS.has(type) ? "—" : words.none;
    switch (type) {
      case "money":
        return formatMinorMoney(Number(value), report?.currency ?? "EGP");
      case "rate":
        return formatRate(Number(value));
      case "count":
        return formatCount(Number(value));
      case "decimal":
        return number(Number(value));
      case "ms":
        return Number(value) < 1000 ? fmt(words.msShort, { n: number(Math.round(Number(value))) }) : fmt(words.secondsShort, { n: number(Number(value) / 1000) });
      case "score":
        return new Intl.NumberFormat(getIntlLocale(), { maximumFractionDigits: 3 }).format(Number(value));
      case "hours":
        return fmt(words.hoursShort, { n: number(Number(value)) });
      case "days":
        return fmt(words.daysShort, { n: number(Number(value)) });
      case "bucket":
        return formatBucket(String(value), report?.unit ?? "day");
      case "date":
        return formatDate(String(value));
      case "hour":
        return new Intl.DateTimeFormat(getIntlLocale(), { hour: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(2020, 0, 1, Number(value))));
      case "place":
        return placeName(String(value));
      case "provider":
        return providerName(String(value));
      // Where a buyer came from, in turn; the arrow points the way the line is read.
      case "path":
        return String(value).split(">").map((source) => rowName("source", { key: source })).join(words.then);
      case "word": {
        const word = `${key}_${value}`;
        return Object.prototype.hasOwnProperty.call(words, word) ? words[word as ListWord] : rowName(key === "method" ? "payment" : key === "device" ? "device" : "source", { key: String(value) });
      }
      default:
        return String(value);
    }
  };
}

function ListReport({ def, workspaceId, range }: { def: ListReportDef; workspaceId: string; range: ReportRange }) {
  const t = useT(STRINGS);
  const words = useT(LIST_WORDS);
  const { locale } = useLocale();
  const title = def.title[locale];
  const { data, loading, error, reload } = useReport(
    () => reportsBoardList(apiClient, workspaceId, def.id, { from: range.from, to: range.to }),
    [workspaceId, def.id, range.from, range.to]
  );
  // The rows on screen may still be another report's, while this one loads.
  const shown = data?.name === def.id ? data : null;
  const text = useCellText(shown);

  const columns = useMemo<ReportColumn<ReportsBoardListRow>[]>(
    () =>
      (shown?.columns ?? []).map(({ key, type }) => {
        const isNumber = NUMBERS.has(type);
        return {
          key,
          header: words[key as ListWord] ?? key,
          align: isNumber ? "end" : "start",
          cell: (row) => <bdi>{text(key, type, row[key])}</bdi>,
          sortValue: (row) => row[key],
          // Money in major units in the file, as a spreadsheet adds it up; a name as it reads here.
          csv: (row) => {
            const value = row[key];
            if (isNumber) return type === "money" && typeof value === "number" ? value / 100 : value;
            return type === "bucket" || type === "date" ? value : text(key, type, value);
          },
        };
      }),
    // `text` is made anew on each render from what is already listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shown, words]
  );

  const names = shown?.columns.filter((c) => !NUMBERS.has(c.type)) ?? [];
  const figures = shown?.columns.filter((c) => NUMBERS.has(c.type)) ?? [];
  const lead = names[0];
  const main = figures[0];
  const opens = lead && OPENS[lead.type];
  const rowTo = (row: ReportsBoardListRow) => (opens && row[opens[0]] ? `${opens[1]}/${row[opens[0]]}` : null);
  // Two rows may share their names (two orders of one product); the place in the list tells them apart.
  const rowKeys = useMemo(() => new Map(shown?.rows.map((row, index) => [row, String(index)])), [shown]);

  const axis = (type: ReportsBoardColumnType, value: number) => (type === "money" ? formatCompactMoney(value) : type === "rate" ? formatRate(value) : type === "score" ? value.toFixed(2) : number(value));
  const amount = (row: ReportsBoardListRow, key: string) => (typeof row[key] === "number" ? (row[key] as number) : 0);
  const ranked = main
    ? [...(shown?.rows ?? [])]
        .filter((row) => amount(row, main.key) > 0)
        .sort((a, b) => (lead?.type === "hour" || main.type === "days" ? 0 : amount(b, main.key) - amount(a, main.key)))
        .slice(0, lead?.type === "hour" ? 24 : BARS)
    : [];

  return (
    <DataState loading={loading && !shown} error={error} onRetry={reload}>
      {shown && (
        <div aria-busy={loading} className="space-y-4">
          {shown.totals ? (
            <PeakCard
              key={def.id}
              currentLabel={formatWindow(shown.range.from, shown.range.to)}
              previousLabel=""
              height={300}
              metrics={figures.map(({ key, type }) => ({
                key,
                label: words[key as ListWord] ?? key,
                value: amount(shown.totals!, key),
                format: (value) => text(key, type, value),
                formatAxis: (value) => axis(type, value),
                // A day with nothing to measure has no rate and no time: it is left out, not drawn as zero.
                points: shown.rows.filter((row) => row[key] !== null).map((row) => ({ label: text("bucket", "bucket", row.bucket), value: amount(row, key), previous: null })),
              }))}
            />
          ) : (
            // One order beside another, or one day's line, is no ranking: those lists are their table.
            main && lead?.type !== "order" && lead?.type !== "date" && ranked.length > 0 && (
              <Card className="gap-0 p-4 sm:p-5">
                <h2 className="mb-4 text-sm font-semibold text-ink">{words[main.key as ListWord] ?? main.key}</h2>
                <RankBars
                  empty={t.empty}
                  currentLabel=""
                  previousLabel=""
                  max={main.type === "rate" ? 100 : undefined}
                  rows={ranked.map((row) => ({
                    key: rowKeys.get(row)!,
                    label: names
                      .slice(0, 2)
                      .filter((c) => c.type !== "date" && c.key !== "grade")
                      .map((c) => text(c.key, c.type, row[c.key]))
                      .join(names.filter((c) => c.type === "product").length > 1 ? " + " : " / "),
                    value: amount(row, main.key),
                    display: text(main.key, main.type, row[main.key]),
                    to: rowTo(row) ?? undefined,
                  }))}
                />
              </Card>
            )
          )}
          <ReportTable
            key={def.id}
            caption={title}
            detail={shown.rows.length >= shown.limit ? fmt(t.first, { n: formatCount(shown.limit) }) : undefined}
            columns={columns}
            rows={shown.rows}
            rowKey={(row) => rowKeys.get(row) ?? ""}
            rowTo={rowTo}
            exportName={`zimos-${def.id.replaceAll("_", "-")}`}
            range={shown.now ? undefined : range}
            pageSize={20}
            empty={shown.now ? t.emptyNow : t.empty}
          />
        </div>
      )}
    </DataState>
  );
}

const TODAY = new Set(["gift_card_balance", "store_credit_balance"]);

/** `/analytics/list/:report`: one of the reports that are a list of their own, as a chart and a table that exports. */
export function ListReportPage() {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const workspaceId = useWorkspaceId();
  const [params] = useSearchParams();
  const { range, setPreset, setDays, setCompare } = useReportRange();
  const def = listReport(useParams().report);
  if (!def) return <Navigate to={withRange(EXPLORE_PATH, params)} replace />;
  const today = TODAY.has(def.id);

  return (
    <div>
      <PageHeader
        title={def.title[locale]}
        description={def.note?.[locale]}
        detail={today ? t.today : formatWindow(range.from, range.to)}
        back={{ to: withRange(EXPLORE_PATH, params), label: t.library }}
        actions={<PinButton id={def.id} title={def.title[locale]} />}
      />
      {!today && (
        <div className="mb-5">
          <DateRangeControl range={range} onPreset={setPreset} onDays={setDays} onCompare={setCompare} showCompare={false} />
        </div>
      )}
      <ListReport def={def} workspaceId={workspaceId} range={range} />
    </div>
  );
}
