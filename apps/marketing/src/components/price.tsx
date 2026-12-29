import type { Locale } from "@/i18n/config";
import { priceParts } from "@/lib/format";

/** A price as a plan draws it: the number large, the currency small on the side Intl writes it, then the period. */
export function Price({ minor, currency, locale, per }: { minor: number; currency: string; locale: Locale; per: string }) {
  const parts = priceParts(minor, currency, locale);
  const symbol = <small>{parts.symbol}</small>;
  return (
    <p className="zp-amount">
      {parts.before ? <>{symbol} </> : null}
      <strong>{parts.number(parts.value)}</strong>
      {parts.before ? null : <> {symbol}</>} <small>{per}</small>
    </p>
  );
}
