import { getIntlLocale } from "@/i18n/LocaleContext";
import { numberFormat } from "./numbers";

/**
 * Every date, time, "3 hours ago", length of time and deadline the dashboard
 * shows is written here, in the app's language (Arabic words with Latin
 * digits under "ar", like the money). A screen never builds its own
 * `Intl.DateTimeFormat` or calls `toLocaleString`: a date then reads the same
 * on every page, and the language switch reaches all of them.
 * `theme/oneSource.test.ts` holds the rest of the code to that.
 *
 * The older doors (`lib/format` formatDate / formatDateTime,
 * `lib/relativeTime`, `lib/orderTimeline`, `lib/wholeNumber` formatDay) stay
 * open and lead here.
 */

const cache = new Map<string, Intl.DateTimeFormat>();

/** The one date formatter: `opts` in the app's language (or `locale`), made once per language and options. */
export function dateFormat(opts: Intl.DateTimeFormatOptions, locale: string = getIntlLocale()): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(opts)}`;
  let format = cache.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, opts);
    cache.set(key, format);
  }
  return format;
}

const valid = (iso: string | null | undefined): Date | null => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "24 Dec 2026" — a moment's day. */
export function formatDate(iso: string | null | undefined): string {
  const d = valid(iso);
  return d ? dateFormat({ year: "numeric", month: "short", day: "numeric" }).format(d) : "—";
}

/** "24 Dec 2026, 09:30 PM" — a moment, to the minute. */
export function formatDateTime(iso: string | null | undefined): string {
  const d = valid(iso);
  return d ? dateFormat({ year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(d) : "—";
}

/** "09:30 PM" — the clock time alone. */
export function formatTime(iso: string | number | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" }): string {
  if (iso === null || iso === undefined) return "—";
  const d = iso instanceof Date ? iso : new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : dateFormat(opts).format(d);
}

/**
 * A calendar day ("YYYY-MM-DD") in the viewer's language — read as that day
 * itself, never shifted by the device's time zone.
 */
export function formatDay(ymd: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }): string {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return "";
  const date = new Date(`${ymd}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return dateFormat({ ...opts, timeZone: "UTC" }).format(date);
}

/** "9 PM" — an hour of the day (0–23), for a chart's axis or a schedule. */
export function hourName(hour: number, opts: Intl.DateTimeFormatOptions = { hour: "numeric" }): string {
  return dateFormat({ ...opts, timeZone: "UTC" }).format(new Date(Date.UTC(2026, 0, 1, hour)));
}

/** "Sunday" — a day of the week, 0 for Sunday. */
export function weekdayName(day: number, weekday: "long" | "short" | "narrow" = "long", locale?: string): string {
  return dateFormat({ weekday, timeZone: "UTC" }, locale).format(new Date(Date.UTC(2026, 0, 4 + day)));
}

/** "December 2026" / "December" — a month (1–12). */
export function monthName(year: number, month: number, opts: Intl.DateTimeFormatOptions = { month: "long", year: "numeric" }): string {
  return dateFormat({ ...opts, timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)));
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const relative = (locale: string) => new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

/**
 * "3 minutes ago" / "in 2 days" — the reading a chat list and an
 * integration's "last checked" line want, where an absolute date reads as
 * noise. `now` is injectable so tests do not have to freeze the clock.
 */
export function formatRelativeTime(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const diffSec = Math.round((t - now) / 1000);
  const abs = Math.abs(diffSec);
  const rtf = relative(getIntlLocale());
  if (abs < MINUTE) return rtf.format(diffSec, "second");
  if (abs < HOUR) return rtf.format(Math.round(diffSec / MINUTE), "minute");
  if (abs < DAY) return rtf.format(Math.round(diffSec / HOUR), "hour");
  if (abs < 30 * DAY) return rtf.format(Math.round(diffSec / DAY), "day");
  if (abs < 365 * DAY) return rtf.format(Math.round(diffSec / (30 * DAY)), "month");
  return rtf.format(Math.round(diffSec / (365 * DAY)), "year");
}

/**
 * "3 hours ago" / "قبل ٣ ساعات", from `now`, for what already happened. A
 * time in the future (a clock a little ahead of the server) reads as "now".
 */
export function formatRelative(iso: string, now: number, intlLocale: string): string {
  const seconds = Math.round((now - new Date(iso).getTime()) / 1000);
  const rtf = relative(intlLocale);
  if (!Number.isFinite(seconds) || seconds < 45) return rtf.format(0, "second");
  if (seconds < HOUR) return rtf.format(-Math.max(1, Math.round(seconds / MINUTE)), "minute");
  if (seconds < DAY) return rtf.format(-Math.round(seconds / HOUR), "hour");
  if (seconds < 30 * DAY) return rtf.format(-Math.round(seconds / DAY), "day");
  if (seconds < 365 * DAY) return rtf.format(-Math.round(seconds / (30 * DAY)), "month");
  return rtf.format(-Math.round(seconds / (365 * DAY)), "year");
}

/**
 * A length of time: "25 min", "2 hr, 5 min", "3 days" — and the Arabic
 * forms with their proper plurals ("٢٥ دقيقة", "ساعتان و٥ دقائق"), from Intl
 * rather than hand-made suffixes.
 */
export function formatDuration(minutes: number, intlLocale: string, arabic: boolean): string {
  const unit = (value: number, name: "minute" | "hour" | "day") =>
    numberFormat({ style: "unit", unit: name, unitDisplay: arabic ? "long" : "short" }, intlLocale).format(value);
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return unit(m, "minute");
  if (m < 48 * 60) {
    const hours = Math.floor(m / 60);
    const rest = m % 60;
    if (rest === 0) return unit(hours, "hour");
    return new Intl.ListFormat(intlLocale, { type: "unit", style: arabic ? "long" : "short" }).format([unit(hours, "hour"), unit(rest, "minute")]);
  }
  return unit(Math.round(m / (60 * 24)), "day");
}

/**
 * Whole days from today to a deadline day ("YYYY-MM-DD", or a moment whose
 * day counts): 0 on the day itself, below 0 once it has passed — read in the
 * device's calendar, like the day the merchant sees on the page.
 */
export function daysUntil(day: string, now: Date = new Date()): number {
  const target = /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(`${day}T00:00:00`) : new Date(day);
  const start = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((start.getTime() - today.getTime()) / (DAY * 1000));
}
