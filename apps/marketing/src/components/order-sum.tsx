import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionary";
import { fill, formatDeduction, formatPrice } from "@/lib/format";
import { ORDER_LINES, ORDER_RETURN_LOSS, SAMPLE_ORDER } from "@/lib/sample-store";
import { Icon3D } from "./icon-3d";

/**
 * The followed order's money under its road (components/order-journey.tsx):
 * its value, each cost that comes off it, and what is left, on one line on a
 * computer and one under the other on a phone; then the same order refused at
 * the door, and what that costs. Every figure is lib/sample-store.ts's.
 */
export function OrderSum({ copy, locale }: { copy: Pick<Dictionary["journey"], "sum" | "back">; locale: Locale }) {
  const { sum, back } = copy;
  const money = (pounds: number) => formatPrice(pounds * 100, "EGP", locale);

  return (
    <>
      <dl className="zm-osum rv" aria-label={sum.label}>
        {ORDER_LINES.map(({ id, amount }) => (
          <div key={id} className={id}>
            <dt>{sum.lines[id]}</dt>
            <dd>
              <bdi>{id === "value" || id === "profit" ? money(amount) : formatDeduction(amount * 100, "EGP", locale)}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      <aside className="zm-oback rv">
        <Icon3D name="package" size={44} />
        <div>
          <h3>{back.title}</h3>
          <p>{fill(back.body, { shipping: money(SAMPLE_ORDER.shipping), returnShipping: money(SAMPLE_ORDER.returnShipping), ads: money(SAMPLE_ORDER.ads) })}</p>
        </div>
        <b>{fill(back.result, { loss: money(ORDER_RETURN_LOSS) })}</b>
      </aside>
    </>
  );
}
