/* eslint-disable @next/next/no-img-element -- a small mark, already sized and compressed. */
import type { HomeCopy } from "@/content/home";
import type { JourneyStepId } from "@/content/home/types";
import type { Locale } from "@/i18n/config";
import { formatDeduction, formatPrice } from "@/lib/format";
import { ORDER_RECEIVED, SAMPLE_ORDER } from "@/lib/sample-store";
import { Good, Ticked } from "./deal-parts";

/**
 * A step of the followed order, drawn as a card with two or three lines on
 * it, so the step is seen before it is read. One picture to a screen reader.
 */
export function OrderScene({ id, copy, locale }: { id: Exclude<JourneyStepId, "profit">; copy: HomeCopy["journey"]; locale: Locale }) {
  const { drawn, product } = copy;
  const price = (pounds: number) => <bdi>{formatPrice(pounds * 100, "EGP", locale)}</bdi>;
  return (
    <div className={`zm-deal lz-rise is-${id}`} role="img" aria-label={copy.steps[id].alt}>
      {id === "ad" && (
        <>
          <div className="zm-deal__goods">
            <Good name="iphone" />
          </div>
          <p className="zm-deal__row">
            <img src="/integrations/meta.svg" width={22} height={22} alt="" loading="lazy" />
            <span>{drawn.ad}</span>
            <b>{drawn.campaign}</b>
          </p>
        </>
      )}
      {id === "order" && (
        <>
          <p className="zm-deal__row">
            <Good name="iphone" />
            <span>{product}</span>
            <b>{price(SAMPLE_ORDER.price)}</b>
          </p>
          <Ticked as="is-on">
            <span>{drawn.cash}</span>
          </Ticked>
          <p className="zm-deal__add">{drawn.buy}</p>
        </>
      )}
      {id === "confirm" && (
        <>
          <p className="zm-deal__row">
            <span>{drawn.customer}</span>
            <b>{price(SAMPLE_ORDER.price)}</b>
          </p>
          <p className="zm-deal__add">{drawn.call}</p>
          <Ticked as="is-done">
            <span>{drawn.confirmed}</span>
          </Ticked>
        </>
      )}
      {id === "ship" && (
        <>
          <div className="zm-deal__goods">
            <svg className="zm-deal__box" viewBox="0 0 120 104" aria-hidden>
              <path d="M60 4 112 26v52L60 100 8 78V26z" />
              <path d="M8 26 60 48l52-22M60 48v52" />
              <path d="m34 15 52 22v18" />
            </svg>
          </div>
          <Ticked as="is-done">
            <span>{drawn.waybill}</span>
          </Ticked>
          <Ticked as="is-done">
            <span>{drawn.shipped}</span>
          </Ticked>
        </>
      )}
      {id === "deliver" &&
        drawn.track.map((stop) => (
          <Ticked key={stop} as="is-done">
            <span>{stop}</span>
          </Ticked>
        ))}
      {id === "transfer" && (
        <>
          <p className="zm-deal__row">
            <span>{drawn.collected}</span>
            <b>{price(SAMPLE_ORDER.price)}</b>
          </p>
          <p className="zm-deal__row">
            <span>{drawn.fees}</span>
            <b>
              <bdi>{formatDeduction((SAMPLE_ORDER.price - ORDER_RECEIVED) * 100, "EGP", locale)}</bdi>
            </b>
          </p>
          <p className="zm-deal__row is-on is-sum">
            <span>{drawn.received}</span>
            <b>{price(ORDER_RECEIVED)}</b>
          </p>
        </>
      )}
    </div>
  );
}
