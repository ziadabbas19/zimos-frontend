import type { Locale } from "@/i18n/config";

/** Figures in 0-9 in both languages, as the dashboard and the stores write them. */
const intlLocale = (locale: Locale) => (locale === "ar" ? "ar-EG-u-nu-latn" : "en-US");

/** The pound as the site's text writes it, "ج.م": Intl ends it with a dot, which would close the sentence, and a direction mark. */
const plainSymbol = (text: string) => text.replace(/ج\.م\.\u200f?/g, "ج.م");

/** Decimal places of a currency's minor unit (EGP/USD 2, JPY 0, KWD 3), from Intl. */
function minorUnitDigits(currency: string): number {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

/**
 * A price from the API — minor units of its currency — as a reader sees it,
 * divided by the currency's own unit: 79900 EGP → "799 ج.م" / "EGP 799".
 * Whole amounts show no decimals.
 */
export function formatPrice(minor: number, currency: string, locale: Locale): string {
  const digits = minorUnitDigits(currency);
  const value = minor / 10 ** digits;
  try {
    return plainSymbol(
      new Intl.NumberFormat(intlLocale(locale), {
        style: "currency",
        currency,
        maximumFractionDigits: Number.isInteger(value) ? 0 : digits,
      }).format(value)
    );
  } catch {
    return `${value} ${currency}`;
  }
}

/** What comes off a sum: "−EGP 180", and in Arabic "−180 ج.م" with the sign on the figure's left, where the dashboard shows it. */
export function formatDeduction(minor: number, currency: string, locale: Locale): string {
  return formatPrice(-minor, currency, locale).replace("-", "−");
}

/**
 * A price from the API (minor units) split the way a plan card draws it:
 * the currency small, on the side Intl puts it, the number large. `number`
 * writes any figure of it, so a counting number keeps its format.
 */
export function priceParts(minor: number, currency: string, locale: Locale) {
  const digits = minorUnitDigits(currency);
  const value = minor / 10 ** digits;
  const fraction = Number.isInteger(value) ? 0 : digits;
  let symbol = currency;
  let before = true;
  try {
    const parts = new Intl.NumberFormat(intlLocale(locale), { style: "currency", currency, maximumFractionDigits: fraction }).formatToParts(value);
    const at = parts.findIndex((part) => part.type === "currency");
    symbol = at >= 0 ? plainSymbol(parts[at].value).trim() : currency;
    before = at >= 0 && at < parts.findIndex((part) => part.type === "integer");
  } catch {
    /* keep the code */
  }
  const number = (n: number) => new Intl.NumberFormat(intlLocale(locale), { minimumFractionDigits: fraction, maximumFractionDigits: fraction }).format(n);
  return { value, symbol, before, number };
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}

/** "14" for "{days}-day", "14 يوما" in Arabic, with the noun agreeing with its count. */
export function formatDays(days: number, locale: Locale): string {
  if (locale === "en") return String(days);
  const n = formatNumber(days, locale);
  if (days === 1) return "يوم واحد";
  if (days === 2) return "يومان";
  if (days >= 3 && days <= 10) return `${n} أيام`;
  return `${n} يوما`;
}

/** "10 months"; in Arabic as it follows "ادفع", the noun agreeing with its count: "شهرا واحدا", "شهرين", "10 أشهر", "11 شهرا". */
export function formatMonths(months: number, locale: Locale): string {
  const n = formatNumber(months, locale);
  if (locale === "en") return months === 1 ? "1 month" : `${n} months`;
  if (months === 1) return "شهرا واحدا";
  if (months === 2) return "شهرين";
  return months <= 10 ? `${n} أشهر` : `${n} شهرا`;
}

/**
 * A number of orders after "first" / "أول": "order", "10 orders" in English;
 * in Arabic the noun agrees with the count as it follows أول — "طلب",
 * "طلبين", "10 طلبات", "11 طلبا", "100 طلب".
 */
export function formatOrderCount(count: number, locale: Locale): string {
  const n = formatNumber(count, locale);
  if (locale === "en") return count === 1 ? "order" : `${n} orders`;
  if (count === 1) return "طلب";
  if (count === 2) return "طلبين";
  const lastTwo = count % 100;
  if (lastTwo >= 3 && lastTwo <= 10) return `${n} طلبات`;
  if (lastTwo >= 11) return `${n} طلبا`;
  return `${n} طلب`;
}

/** 2026-10-01 → "1 October 2026" / "1 أكتوبر 2026". */
export function formatLongDate(isoDate: string, locale: Locale): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

/** A line with its {braces} filled in. A brace with no value stays as written, so a missing one is seen. */
export function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (brace, key: string) => values[key] ?? brace);
}
