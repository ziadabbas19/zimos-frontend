import { getIntlLocale } from "@/i18n/LocaleContext";

/**
 * Every count, rate and size the dashboard shows is written here, in the
 * app's language (Latin digits, Egyptian grouping): a screen never builds
 * its own `Intl.NumberFormat` or calls `toLocaleString`, so "1,250" reads
 * the same on every page and follows the language switch.
 * `theme/oneSource.test.ts` holds the rest of the code to that.
 * Money has its own helpers in lib/format (formatMoney…), built on this.
 */

const cache = new Map<string, Intl.NumberFormat>();

/** The one number formatter: `opts` in the app's language (or `locale`), made once per language and options. */
export function numberFormat(opts: Intl.NumberFormatOptions = {}, locale: string = getIntlLocale()): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(opts)}`;
  let format = cache.get(key);
  if (!format) {
    format = new Intl.NumberFormat(locale, opts);
    cache.set(key, format);
  }
  return format;
}

/** "1,250" — a count with the language's grouping; "—" when there is none. */
export function formatNumber(value: number | null | undefined, opts?: Intl.NumberFormatOptions): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return numberFormat(opts).format(value);
}
