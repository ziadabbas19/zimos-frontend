import { formatMoney as formatMoneyIn, parseMoney } from "@store-builder/api-client";
import type { OrderAddressSnapshot, Variant } from "@store-builder/api-client";
import { ARABIC_INTL, getIntlLocale, getLocale } from "@/i18n/LocaleContext";

export { parseMoney };

/**
 * Integer minor units -> display string, in the app's language: Arabic
 * words with Latin digits under "ar", as under "en". Both use the Egyptian
 * region. An explicit `locale` still wins. A whole amount shows no ".00", as
 * every figure of the analytics does: 510 ج.م., and 510.50 ج.م. when it is not.
 */
export function formatMoney(
  amountMinorUnits: number | string | null | undefined,
  currency = "EGP",
  locale: string = getLocale() === "ar" ? ARABIC_INTL : "en-EG"
): string {
  // A cost of nothing is 0, not "-0".
  const minor = parseMoney(amountMinorUnits) || 0;
  if (minor % 100 !== 0) return formatMoneyIn(minor, currency, locale);
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(minor / 100);
  } catch {
    return formatMoneyIn(minor, currency, locale);
  }
}

const minorDigits = new Map<string, number>();

/** Decimal places of a currency's minor unit (EGP/USD 2, JPY 0, KWD 3), from Intl. */
function minorUnitDigits(currency: string): number {
  let digits = minorDigits.get(currency);
  if (digits === undefined) {
    try {
      digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
    } catch {
      digits = 2;
    }
    minorDigits.set(currency, digits);
  }
  return digits;
}

/**
 * A plan price (minor units of its own currency, as the API sends every
 * amount) for display, divided by that currency's own unit rather than by a
 * fixed 100: "799 ج.م." / "EGP 799". Whole amounts show no decimals.
 */
/** A currency's short name beside an amount box: "EGP", «ج.م.» on an Arabic page. */
export function currencyLabel(currency: string): string {
  if (getLocale() !== "ar") return currency;
  const part = new Intl.NumberFormat(getIntlLocale(), { style: "currency", currency }).formatToParts(0).find((p) => p.type === "currency");
  // Intl wraps the Arabic sign in a direction mark, of no use on its own.
  return part ? part.value.replace(/\p{Cf}/gu, "") : currency;
}

/** A product's price across its variants, one figure when they are all the same, in the page's digits. */
export function formatMoneyRange(low: number | string | null | undefined, high: number | string | null | undefined, currency = "EGP"): string {
  const [from, to] = [parseMoney(low), parseMoney(high)];
  return from === to ? formatMoney(from, currency) : `${formatMoney(from, currency)} – ${formatMoney(to, currency)}`;
}

export function formatMinorMoney(minor: number | string | null | undefined, currency: string): string {
  const value = (parseMoney(minor) || 0) / 10 ** minorUnitDigits(currency);
  const locale = getLocale() === "ar" ? ARABIC_INTL : "en-EG";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: Number.isInteger(value) ? 0 : minorUnitDigits(currency),
    }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
}

/**
 * Display form of a product's `productCode`, e.g. "#482910573". Returns null
 * when the field is absent (older responses / backend not deployed) so callers
 * can skip rendering the label entirely. Tolerates a value that already has a
 * leading "#".
 */
export function formatProductCode(code: string | null | undefined): string | null {
  if (!code) return null;
  const digits = String(code).replace(/^#/, "").trim();
  return digits ? `#${digits}` : null;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(getIntlLocale(), { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(getIntlLocale(), {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** { Size: "M", Color: "Red" } -> "Size: M · Color: Red" */
export function formatOptions(options: Record<string, string> | null | undefined): string {
  if (!options) return "";
  const entries = Object.entries(options);
  if (entries.length === 0) return "";
  return entries.map(([k, v]) => `${k}: ${v}`).join(" · ");
}

/**
 * A place name in the screen's language. The storefront saves known places as
 * "القاهرة (Cairo)"; the Arabic screen shows «القاهرة», the English one
 * "Cairo". Anything else is shown as it is.
 */
export function placeName(name: string | null | undefined): string {
  if (!name) return "";
  const match = /^(.+?)\s*\(([^()]+)\)\s*$/.exec(name.trim());
  if (!match) return name;
  const [, first, second] = match;
  const arabic = /[\u0600-\u06FF]/;
  const ar = arabic.test(first) ? first : arabic.test(second) ? second : null;
  const latin = !arabic.test(second) ? second : !arabic.test(first) ? first : null;
  if (!ar || !latin) return name;
  return getLocale() === "ar" ? ar.trim() : latin.trim();
}

export function formatAddress(address: OrderAddressSnapshot | null | undefined): string {
  if (!address) return getLocale() === "ar" ? "لا يوجد عنوان شحن" : "No shipping address";
  return [address.addressLine, address.city, address.province, address.postalCode, address.country]
    .filter(Boolean)
    .join(", ");
}

/** Human label for a variant in a picker: options, or SKU, or a short id. */
export function variantLabel(variant: Variant): string {
  const opts = formatOptions(variant.optionValues);
  if (opts) return opts;
  if (variant.sku) return variant.sku;
  return `Variant ${variant.id.slice(0, 8)}`;
}

const HUMANIZE: Record<string, string> = {
  partially_paid: "Partially paid",
  partially_refunded: "Partially refunded",
  partially_fulfilled: "Partially fulfilled",
  out_for_delivery: "Out for delivery",
  in_transit: "In transit",
  picked_up: "Picked up",
  no_longer_wanted: "No longer wanted",
  not_as_described: "Not as described",
  wrong_item: "Wrong item",
  arrived_late: "Arrived late",
  bank_transfer: "Bank transfer",
  cod: "Cash on delivery",
  valu: "valU",
};

/** "partially_paid" -> "Partially paid" */
export function humanize(value: string | null | undefined): string {
  if (!value) return "—";
  if (HUMANIZE[value]) return HUMANIZE[value];
  return value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, " ");
}

// --- Money input helpers: the API speaks integer minor units (piastres) -----

/** "199.50" (major units, as typed) -> 19950 (integer minor units). NaN if unparseable. */
export function majorToMinor(input: string): number {
  const trimmed = input.trim();
  if (trimmed === "") return NaN;
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return NaN;
  return Math.round(value * 100);
}

/** 19950 (minor units, string or number) -> "199.50" for an editable field. */
export function minorToMajorInput(minor: string | number | null | undefined): string {
  if (minor === null || minor === undefined || minor === "") return "";
  const n = parseMoney(minor);
  return (n / 100).toFixed(2);
}

// --- Percentage helpers: the API speaks basis points where 100 = 1% --------
// (10% -> 1000, 100% -> 10000). Same maths as the money helpers above but a
// distinct name so call sites read correctly.

/** "10" or "12.5" (percent, as typed) -> 1000 / 1250 (integer basis points). NaN if unparseable. */
export function percentToBasisPoints(input: string): number {
  const trimmed = input.trim();
  if (trimmed === "") return NaN;
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return NaN;
  return Math.round(value * 100);
}

/** 1000 (basis points, string or number) -> "10" for an editable percent field. */
export function basisPointsToPercentInput(bp: string | number | null | undefined): string {
  if (bp === null || bp === undefined || bp === "") return "";
  const n = typeof bp === "number" ? bp : Number(bp);
  if (!Number.isFinite(n)) return "";
  return String(n / 100);
}

/** 1000 (basis points, string or number) -> "10%" for display. */
export function formatPercent(bp: string | number | null | undefined): string {
  const text = basisPointsToPercentInput(bp);
  return text === "" ? "—" : `${text}%`;
}

/**
 * 0.1234 -> "12.3%". Takes a ratio (not basis points) — used for
 * period-over-period deltas on <KpiCard>, where the change is already a
 * fraction. `formatPercent` above is the basis-points variant the discount
 * and tax screens use.
 */
export function formatPercentValue(ratio: number | null | undefined, digits = 1): string {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) return "—";
  return new Intl.NumberFormat(getIntlLocale(), {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(ratio);
}
