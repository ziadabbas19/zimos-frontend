import type { CSSProperties } from "react";
import type { HomeCopy } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { formatDeduction, formatOrderCount, formatPrice } from "@/lib/format";
import { MONTH_LINES, SAMPLE_MONTH } from "@/lib/sample-store";
import { Arrow } from "./icons";

const whole = SAMPLE_MONTH.total.amount;

/**
 * The statement's bars, on one scale from nothing to the month's total sales:
 * a sum starts at the edge, and what comes off it hangs from the end of what
 * was left, so each line picks up where the one above it stopped.
 */
const BARS = MONTH_LINES.reduce<{ id: (typeof MONTH_LINES)[number]["id"]; sum: boolean; from: number; left: number }[]>((bars, { id, sum }) => {
  const { amount } = SAMPLE_MONTH[id];
  const before = bars.at(-1)?.left ?? 0;
  return [...bars, sum ? { id, sum, from: 0, left: amount } : { id, sum, from: before - amount, left: before - amount }];
}, []);

const share = (amount: number) => `${((amount / whole) * 100).toFixed(2)}%`;

/**
 * A month of the sample store, from what was ordered down to what was kept:
 * the figures of its Real profit page (lib/sample-store.ts), drawn once more
 * so that they read at a glance. Under the lines merchants mix up, what each
 * one is, and under the last, what the profit here leaves out.
 */
export function ProfitStatement({ copy, locale }: { copy: HomeCopy["profit"]; locale: Locale }) {
  const price = (pounds: number) => formatPrice(pounds * 100, "EGP", locale);
  const amounts: Record<string, string> = { "{sales}": price(whole), "{profit}": price(SAMPLE_MONTH.profit.amount) };

  return (
    <section className="lz-band zm-profit" id="profit" aria-labelledby="profit-heading" data-section="profit">
      <div className="lz-in">
        <header className="lz-head">
          <h2 className="lz-h" id="profit-heading">
            {copy.heading.split(/(\{\w+\})/).map((part, i) => (part in amounts ? <em key={i}>{amounts[part]}</em> : part))}
          </h2>
          <p className="lz-lead">{copy.lead}</p>
        </header>

        <dl className="zm-sum" aria-label={copy.listLabel}>
          {BARS.map(({ id, sum, from }) => {
            const { amount, orders } = SAMPLE_MONTH[id];
            return (
              <div key={id} className={`${sum ? "is-sum" : ""}${id === "profit" ? " is-end" : ""}`}>
                <dt>
                  {copy.lines[id]} {orders === null ? null : <small>{formatOrderCount(orders, locale)}</small>}
                </dt>
                <dd>
                  <i aria-hidden style={{ "--from": share(from), "--size": share(amount) } as CSSProperties} />
                  <b>{sum ? price(amount) : formatDeduction(amount * 100, "EGP", locale)}</b>
                  {copy.notes[id] ? <p>{copy.notes[id]}</p> : null}
                </dd>
              </div>
            );
          })}
        </dl>

        <a className="lz-link" href={`/${locale}/features#reports`}>
          {copy.link}
          <Arrow size={18} className="lz-arrow" />
        </a>
      </div>
    </section>
  );
}
