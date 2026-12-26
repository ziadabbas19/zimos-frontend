import { useId } from "react";
import { Link } from "react-router-dom";
import type { ExchangeRate } from "@store-builder/api-client";
import { Button, cn } from "@store-builder/ui";
import { IconCoins } from "@/components/icons";
import { Select } from "@/components/Select";
import { useWorkspace } from "@/context/WorkspaceContext";
import { hasPermission } from "@/lib/permissions";
import { RATES_SETTINGS_PATH, formatRate, formatRateDay, useReportCurrency } from "@/lib/reportCurrencies";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    currency: "Currency",
    own: "{code} (the store's)",
    // "At 1 USD = 50.00 EGP, your rate from 3 Dec"
    line: "At 1 {currency} = {rate} {base}, your rate from {day}",
    addRates: "Currencies",
    addRatesHint: "Add the rates you use, to read your analytics in another currency",
  },
  ar: {
    currency: "العملة",
    own: "{code} (عملة المتجر)",
    line: "بسعر 1 {currency} = {rate} {base}، سعرك من {day}",
    addRates: "العملات",
    addRatesHint: "أضف الأسعار التي تستخدمها لتقرأ تحليلاتك بعملة أخرى",
  },
} satisfies Messages;

/** The rate the amounts on screen are divided by, said once under the switch. */
export function RateLine({ rate, base, className }: { rate: ExchangeRate; base: string; className?: string }) {
  const t = useT(STRINGS);
  return (
    <p data-slot="rate-line" className={cn("text-xs text-ink-soft", className)}>
      {fmt(t.line, { currency: rate.currency, rate: formatRate(rate.rate), base, day: formatRateDay(rate.setAt) })}
    </p>
  );
}

/**
 * The currency a report is read in: the store's first, then each one with a
 * rate. `toolbar` is a small select among the board's buttons; `field` one with
 * its label above, among the explorer's selects. The line saying which rate is
 * used takes a row of its own in either (its parent wraps).
 *
 * A store with no rate yet shows its managers the way to Settings, and the
 * others nothing: there is nothing to choose.
 */
export function CurrencySwitch({ workspaceId, layout = "toolbar" }: { workspaceId: string; layout?: "toolbar" | "field" }) {
  const t = useT(STRINGS);
  const id = useId();
  const { currentWorkspace } = useWorkspace();
  const { base, rates, rate, choose } = useReportCurrency(workspaceId);
  if (!base) return null;
  if (rates.length === 0) {
    if (!hasPermission(currentWorkspace?.permissions, "workspace.manage")) return null;
    return (
      <Button asChild variant="ghost" size="sm" className={cn(layout === "field" && "self-end")}>
        <Link to={RATES_SETTINGS_PATH} title={t.addRatesHint}>
          <IconCoins className="size-4" aria-hidden />
          {t.addRates}
        </Link>
      </Button>
    );
  }

  const select = (
    <Select
      id={id}
      aria-label={layout === "toolbar" ? t.currency : undefined}
      dir="ltr"
      value={rate?.currency ?? ""}
      onChange={(event) => choose(event.target.value || null)}
      className={layout === "toolbar" ? "h-9 w-auto min-w-24 pointer-coarse:h-11" : "min-w-32 pointer-coarse:h-11 max-sm:min-w-0"}
    >
      <option value="">{fmt(t.own, { code: base })}</option>
      {rates.map((row) => (
        <option key={row.currency} value={row.currency}>
          {row.currency}
        </option>
      ))}
    </Select>
  );

  return (
    <>
      {layout === "toolbar" ? (
        select
      ) : (
        <div className="min-w-0 max-sm:flex-1">
          <label htmlFor={id} className="mb-1 block text-xs font-medium text-ink-soft">
            {t.currency}
          </label>
          {select}
        </div>
      )}
      {rate && <RateLine rate={rate} base={base} className="order-last basis-full" />}
    </>
  );
}
