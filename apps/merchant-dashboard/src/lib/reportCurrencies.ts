import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useSearchParams } from "react-router-dom";
import { exchangeRatesList, type ExchangeRate, type ExchangeRates, type ReportsBoardMoney } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useBoardMoney } from "@/lib/analyticsBoard";
import { REPORT_CURRENCIES_ENABLED } from "@/lib/features";
import { onSessionEnd } from "@/lib/requestCache";
import { getIntlLocale } from "@/i18n/LocaleContext";
import { dateFormat } from "@/lib/dates";

/**
 * The currency the analytics are read in, at the store's own rates
 * (REPORT_CURRENCIES_ENABLED; backend currencies/exchangeRates.js). The rates
 * are kept for the session by store, as the pins are (lib/reportPins), and the
 * choice is the address's `?currency=`, as the dates are, so a link shows the
 * same figures to whoever opens it. Every amount is then divided by the one
 * rate in pages/analytics/board/boardMoney.ts; counts and rates never are.
 */
export const CURRENCY_PARAM = "currency";

/** Where the store's rates are written (pages/settings/ExchangeRatesSection). */
export const RATES_SETTINGS_PATH = "/settings?tab=account-settings";

/** "50.00", "3.6725": at least the cents, and every decimal the merchant wrote. */
export const formatRate = (rate: number) => new Intl.NumberFormat(getIntlLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 6 }).format(rate);

/** "Dec 3" (as the language writes it), with the year only when it is not this one. */
export function formatRateDay(iso: string, now = new Date()): string {
  const day = new Date(iso);
  return dateFormat({ day: "numeric", month: "short", ...(day.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }) }).format(day);
}

/** The bounds the API holds a rate to (currencies/exchangeRateRoutes.js). */
const MAX_RATE = 1_000_000;
const RATE_TEXT = /^\d+(\.\d{1,6})?$/;

/** A rate as typed, or null when the API would refuse it: a dot for decimals, at most six of them. */
export function parseRate(text: string): number | null {
  const trimmed = text.trim();
  if (!RATE_TEXT.test(trimmed)) return null;
  const value = Number(trimmed);
  return value > 0 && value <= MAX_RATE ? value : null;
}

const kept = new Map<string, ExchangeRates>();
const listeners = new Set<() => void>();
const asked = new Map<string, Promise<void>>();

/** Keeps the store's rates as they are now: from the server, or after Settings saved one. */
export function keepExchangeRates(workspaceId: string, rates: ExchangeRates) {
  kept.set(workspaceId, rates);
  listeners.forEach((listener) => listener());
}

/** Asks once however many switches are on the page. A failed read keeps what was known; the next visit asks again. */
export function readExchangeRates(workspaceId: string): Promise<void> {
  const running = asked.get(workspaceId);
  if (running) return running;
  const read = exchangeRatesList(apiClient, workspaceId)
    .then((rates) => {
      if (asked.get(workspaceId) === read) keepExchangeRates(workspaceId, rates);
    })
    .catch(() => undefined)
    .finally(() => {
      if (asked.get(workspaceId) === read) asked.delete(workspaceId);
    });
  asked.set(workspaceId, read);
  return read;
}

/** The session ended. Also the test seam. */
export function forgetExchangeRates() {
  kept.clear();
  asked.clear();
  listeners.forEach((listener) => listener());
}
onSessionEnd(forgetExchangeRates);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The store's rates, null until the server answered (or while the switch is off). Asked for on first use. */
export function useExchangeRates(workspaceId: string): ExchangeRates | null {
  const rates = useSyncExternalStore(subscribe, () => (workspaceId ? (kept.get(workspaceId) ?? null) : null));
  const missing = REPORT_CURRENCIES_ENABLED && Boolean(workspaceId) && !rates;
  useEffect(() => {
    if (missing) void readExchangeRates(workspaceId);
  }, [missing, workspaceId]);
  return REPORT_CURRENCIES_ENABLED ? rates : null;
}

/**
 * The reports count in hundredths of the store's currency: a store counted
 * otherwise (none, thousandths) is offered no other currency rather than
 * figures a power of ten off. The API refuses such rates for the same reason.
 */
export function inHundredths(code: string): boolean {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency: code }).resolvedOptions().maximumFractionDigits === 2;
  } catch {
    return false;
  }
}

export interface ReportCurrency {
  /** The store's currency; null until the rates are in. */
  base: string | null;
  /** The currencies that have a rate, by code. */
  rates: ExchangeRate[];
  /** The rate the amounts are divided by now; null: the store's own currency. */
  rate: ExchangeRate | null;
  /** Reads the reports in `code`, or in the store's own currency (null). Kept in the address. */
  choose: (code: string | null) => void;
}

/**
 * The currency the address asks for, at the store's rate. One whose rate was
 * taken away (or never written) reads in the store's own currency.
 */
export function useReportCurrency(workspaceId: string): ReportCurrency {
  const [params, setParams] = useSearchParams();
  const answer = useExchangeRates(workspaceId);
  const asked = params.get(CURRENCY_PARAM);
  const usable = answer !== null && inHundredths(answer.base);
  const rates = useMemo(() => (usable ? answer.rates : []), [usable, answer]);
  const rate = (asked && rates.find((row) => row.currency === asked)) || null;
  const choose = useCallback(
    (code: string | null) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (code) next.set(CURRENCY_PARAM, code);
          else next.delete(CURRENCY_PARAM);
          return next;
        },
        { replace: true }
      ),
    [setParams]
  );
  return { base: answer?.base ?? null, rates, rate, choose };
}

/**
 * What the report pages divide their amounts by. With the store's rates on it is
 * the address's currency; off, each member's own rate on the board, as before.
 * The same object until the currency or its rate changes.
 */
export function useReportMoney(workspaceId: string, userId: string | undefined): ReportsBoardMoney | null {
  const own = useBoardMoney(workspaceId, userId);
  const { rate } = useReportCurrency(workspaceId);
  const [currency, value] = [rate?.currency, rate?.rate];
  const store = useMemo(() => (currency && value ? { currency, rate: value } : null), [currency, value]);
  return REPORT_CURRENCIES_ENABLED ? store : own;
}
