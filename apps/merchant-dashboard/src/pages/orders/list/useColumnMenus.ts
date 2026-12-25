import { ORDER_SOURCES, type OrderPipeline, type OrderRiskCounts, type OrderSort, type OrderStage } from "@store-builder/api-client";
import { useWorkspace } from "@/context/WorkspaceContext";
import { getLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { addDays, dayString, storeToday } from "@/lib/reportRange";
import { useRiskLevelLabel, type RiskLevel } from "@/pages/fraud/RiskBadge";
import { PAYMENT_METHODS, useSourceLabel, type OrderFilterKey, type OrderFilterOptions } from "../components/OrderListFilters";
import { useOrderLabels } from "../orderLabels";
import type { ColumnMenuGroup, ColumnMenuOption, ColumnMenuState } from "./ColumnMenu";
import { COD_STAGE_ORDER, type OrdersQuery } from "./useOrdersQuery";

const STRINGS = {
  en: {
    any: "All",
    seen: "Opened or not",
    seen_false: "Not opened yet",
    seen_true: "Opened",
    source: "Source",
    governorate: "Governorate",
    risk: "Risk",
    product: "Product",
    sort: "Sort",
    high: "High to low",
    low: "Low to high",
    payment: "Payment method",
    stage: "Status",
    newest: "Newest first",
    oldest: "Oldest first",
    period: "Period",
    today: "Today",
    last7: "Last 7 days",
    last30: "Last 30 days",
    moreDates: "Choose the dates",
  },
  ar: {
    any: "الكل",
    seen: "المشاهدة",
    seen_false: "لم يُفتح بعد",
    seen_true: "تم فتحه",
    source: "المصدر",
    governorate: "المحافظة",
    risk: "الخطورة",
    product: "المنتج",
    sort: "الترتيب",
    high: "من الأعلى إلى الأقل",
    low: "من الأقل إلى الأعلى",
    payment: "طريقة الدفع",
    stage: "الحالة",
    newest: "الأحدث أولًا",
    oldest: "الأقدم أولًا",
    period: "الفترة",
    today: "اليوم",
    last7: "آخر 7 أيام",
    last30: "آخر 30 يومًا",
    moreDates: "اختيار التواريخ",
  },
} satisfies Messages;

const PERIODS = [
  ["today", 0],
  ["last7", 6],
  ["last30", 29],
] as const;
const RISKS: readonly RiskLevel[] = ["high", "moderate", "low"];

/** The days a period stands for, ending today on the store's calendar: the list reads them on its clock. */
function periodDays(back: number, timeZone: string | undefined): { from: string; to: string } {
  const today = storeToday(timeZone);
  return { from: dayString(addDays(today, -back)), to: dayString(today) };
}

/** The headings of the orders table that sort or filter. Delivery chance is worked out per page, so the server has nothing to sort it by. */
export type MenuColumn = "customer" | "place" | "products" | "amount" | "status" | "date";

/**
 * What each heading of the orders table offers: the same filters and sorts as
 * the Filters sheet, written to the same place in the URL, so the chips under
 * the toolbar, the sheet and the headings always say the same thing.
 */
export function useColumnMenus({
  query,
  options,
  pipeline,
  riskCounts,
  onOpen,
  onMoreDates,
}: {
  query: OrdersQuery;
  options: OrderFilterOptions | null;
  pipeline: OrderPipeline | null;
  riskCounts: OrderRiskCounts | null;
  /** A menu that lists the store's own values was opened: time to read them. */
  onOpen: () => void;
  onMoreDates: () => void;
}): Record<MenuColumn, ColumnMenuState> {
  const t = useT(STRINGS);
  const labels = useOrderLabels();
  const sourceLabel = useSourceLabel();
  const riskLabel = useRiskLevelLabel();
  const { values } = query.extra;
  const timeZone = useWorkspace().currentWorkspace?.timezone;

  const any: ColumnMenuOption = { value: "", label: t.any };
  const filter = (id: OrderFilterKey, label: string, choices: readonly ColumnMenuOption[] | null): ColumnMenuGroup => ({
    id,
    label,
    value: values[id],
    options: choices && [any, ...choices],
    onChange: (next) => query.patch({ [id]: next || null }),
  });
  const sort = (choices: ReadonlyArray<[OrderSort, string]>): ColumnMenuGroup => ({
    id: "sort",
    label: t.sort,
    value: query.sort,
    options: choices.map(([value, label]) => ({ value, label })),
    onChange: (next) => query.setSort(next as OrderSort),
  });

  const dated = Boolean(query.from || query.to);
  const period = PERIODS.find(([, back]) => {
    const days = periodDays(back, timeZone);
    return days.from === query.from && days.to === query.to;
  })?.[0];
  // Null: this role may not read the governorates. The sheet still takes one typed.
  const governorates = options ? options.governorates : [];

  return {
    customer: {
      filtered: Boolean(values.seen || values.source || query.risk),
      onOpen,
      groups: [
        filter("seen", t.seen, [
          { value: "false", label: t.seen_false },
          { value: "true", label: t.seen_true },
        ]),
        filter(
          "source",
          t.source,
          ORDER_SOURCES.map((source) => ({ value: source, label: sourceLabel(source) }))
        ),
        {
          id: "risk",
          label: t.risk,
          value: query.risk ?? "",
          options: [any, ...RISKS.map((level) => ({ value: level, label: riskLabel(level), count: riskCounts?.[level] }))],
          onChange: (next) => query.setRisk((next || null) as RiskLevel | null),
        },
      ],
    },
    place: {
      filtered: Boolean(values.governorate),
      onOpen,
      // The value the API matches is the name as orders keep it: "القاهرة (Cairo)".
      groups: governorates
        ? [
            filter(
              "governorate",
              t.governorate,
              options && governorates.map((g) => ({ value: `${g.ar} (${g.en})`, label: getLocale() === "ar" ? g.ar : g.en }))
            ),
          ]
        : [],
    },
    products: {
      filtered: Boolean(values.productId),
      onOpen,
      groups: [filter("productId", t.product, options && options.products.map((p) => ({ value: p.id, label: p.name })))],
    },
    amount: {
      sorted: query.sort === "total_desc" ? "descending" : query.sort === "total_asc" ? "ascending" : undefined,
      filtered: Boolean(values.paymentMethod),
      groups: [
        sort([
          ["total_desc", t.high],
          ["total_asc", t.low],
        ]),
        filter(
          "paymentMethod",
          t.payment,
          PAYMENT_METHODS.map((method) => ({ value: method, label: labels.paymentMethod(method) }))
        ),
      ],
    },
    status: {
      filtered: Boolean(query.stage),
      groups: [
        {
          id: "stage",
          label: t.stage,
          value: query.stage ?? "",
          options: [
            { ...any, count: pipeline?.total },
            ...COD_STAGE_ORDER.map((stage) => ({ value: stage, label: labels.stage(stage), count: pipeline?.stages[stage] })),
          ],
          onChange: (next) => query.setStage((next || null) as OrderStage | null),
        },
      ],
    },
    date: {
      // Newest first is how the list always stands: the heading says so in its arrow only once it is turned round.
      sorted: query.sort === "oldest" ? "ascending" : undefined,
      filtered: dated,
      groups: [
        sort([
          ["newest", t.newest],
          ["oldest", t.oldest],
        ]),
        {
          id: "period",
          label: t.period,
          value: dated ? (period ?? "custom") : "",
          options: [any, ...PERIODS.map(([key]) => ({ value: key, label: t[key] }))],
          onChange: (next) => {
            const back = PERIODS.find(([key]) => key === next)?.[1];
            query.patch(back === undefined ? { from: null, to: null } : periodDays(back, timeZone));
          },
        },
      ],
      more: { label: t.moreDates, onSelect: onMoreDates },
    },
  };
}
