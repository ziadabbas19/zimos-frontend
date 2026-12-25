import { useT, type Messages } from "@/i18n/LocaleContext";
import { dateFormat } from "@/lib/dates";
import { parseDay, type Days } from "@/lib/reportRange";

/**
 * Every period the dashboard can name, in one place: a page offers the ones
 * its report can answer (DateRangePicker `presets`), and the same period has
 * the same words on all of them.
 */
const PRESETS = {
  en: {
    any: "Any time",
    today: "Today",
    yesterday: "Yesterday",
    "24h": "Last 24 hours",
    "7d": "Last 7 days",
    "30d": "Last 30 days",
    "90d": "Last 90 days",
    "6m": "Last 6 months",
    "12m": "Last 12 months",
    "365d": "Last 365 days",
    week: "This week",
    month: "This month",
    quarter: "This quarter",
    year: "This year",
    lastWeek: "Last week",
    lastMonth: "Last month",
    lastQuarter: "Last quarter",
    lastYear: "Last year",
    whiteFriday: "White Friday sale",
    all: "All time",
  },
  ar: {
    any: "أي وقت",
    today: "اليوم",
    yesterday: "أمس",
    "24h": "آخر 24 ساعة",
    "7d": "آخر 7 أيام",
    "30d": "آخر 30 يومًا",
    "90d": "آخر 90 يومًا",
    "6m": "آخر 6 أشهر",
    "12m": "آخر 12 شهرًا",
    "365d": "آخر 365 يومًا",
    week: "هذا الأسبوع",
    month: "هذا الشهر",
    quarter: "هذا الربع",
    year: "هذا العام",
    lastWeek: "الأسبوع الماضي",
    lastMonth: "الشهر الماضي",
    lastQuarter: "الربع الماضي",
    lastYear: "العام الماضي",
    whiteFriday: "تخفيضات الجمعة البيضاء",
    all: "كل الوقت",
  },
} satisfies Messages;

export type DatePreset = keyof (typeof PRESETS)["en"];

export const useDatePresetNames = (): Record<DatePreset, string> => useT(PRESETS);

/** "1 – 21 Dec 2026", in the dashboard's language; one day is written once. */
export function formatDays({ fromDay, toDay }: Days): string {
  const [from, to] = [parseDay(fromDay), parseDay(toDay)];
  if (!from || !to) return "";
  const format = dateFormat({ day: "numeric", month: "short", year: "numeric" });
  return fromDay === toDay ? format.format(from) : format.formatRange(from, to);
}
