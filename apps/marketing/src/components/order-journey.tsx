"use client";

/* eslint-disable @next/next/no-img-element -- the photograph is already sized and compressed for the page. */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { HomeCopy } from "@/content/home";
import { JOURNEY_STEPS, type JourneyStepId, type JourneyWho } from "@/content/home/types";
import type { Locale } from "@/i18n/config";
import { fill, formatDeduction, formatPrice } from "@/lib/format";
import { ORDER_LINES, ORDER_PROFIT, ORDER_RECEIVED, ORDER_RETURN_LOSS, SAMPLE_ORDER, type OrderLine } from "@/lib/sample-store";
import { Keyed } from "./keyed";
import { OrderScene } from "./order-scene";
import { SectionHead } from "./section-head";

/** Who does each step: ZIMOS what it does by itself, people the rest. */
const WHO: Record<JourneyStepId, JourneyWho> = {
  ad: "customer",
  order: "customer",
  confirm: "team",
  ship: "team",
  deliver: "courier",
  transfer: "team",
  profit: "zimos",
};

const LAST = JOURNEY_STEPS.length - 1;

/** The order's value as the bar cuts it, from what is kept to what is spent first: each cost shortens it from its end. */
const PARTS: readonly OrderLine[] = ["profit", "delivery", "goods", "ads"];

const LINE = Object.fromEntries(ORDER_LINES.map((line) => [line.id, line])) as Record<OrderLine, (typeof ORDER_LINES)[number]>;

const isSum = (id: OrderLine) => id === "value" || id === "profit";

/** The sum's bars, on the order's value: a cost hangs from the end of what was left before it. */
const BARS = ORDER_LINES.reduce<{ id: OrderLine; amount: number; from: number; left: number }[]>((bars, { id, amount }) => {
  const from = isSum(id) ? 0 : (bars.at(-1)?.left ?? 0) - amount;
  return [...bars, { id, amount, from, left: isSum(id) ? amount : from }];
}, []);

const share = (amount: number) => `${((amount / SAMPLE_ORDER.price) * 100).toFixed(2)}%`;

/**
 * One order of the sample store from the ad that brought it to what it left,
 * on a dark ground in both themes. Seven steps, each with when, who, what
 * happens, where the money is and a drawing of it (order-scene.tsx); the last is the
 * order's sum, drawn. Beside them its card goes along: each step is ticked as
 * it is read, and every cost shortens the bar of what is left. Every amount
 * comes from lib/sample-store.ts, and sample-store.test.ts checks that they
 * add up.
 *
 * On a phone the card is a strip at the window's foot. The HTML holds the
 * last step, with every amount known: without script it reads as the result.
 */
export function OrderJourney({ copy, locale }: { copy: HomeCopy["journey"]; locale: Locale }) {
  const [at, setAt] = useState(LAST);
  const list = useRef<HTMLOListElement>(null);

  // The step being read: the last one whose top has passed the middle of the window.
  useEffect(() => {
    const steps = Array.from(list.current?.children ?? []);
    if (steps.length === 0 || typeof IntersectionObserver === "undefined") return;
    const read = () => {
      const line = window.innerHeight * 0.55;
      const passed = steps.filter((step) => step.getBoundingClientRect().top < line).length;
      setAt(Math.max(0, passed - 1));
    };
    // Told whenever a step crosses the middle, in either direction.
    const observer = new IntersectionObserver(read, { rootMargin: "-55% 0px -45% 0px" });
    steps.forEach((step) => observer.observe(step));
    read();
    return () => observer.disconnect();
  }, []);

  const price = (pounds: number) => formatPrice(pounds * 100, "EGP", locale);
  const minus = (pounds: number) => formatDeduction(pounds * 100, "EGP", locale);
  const money = {
    price: price(SAMPLE_ORDER.price),
    goods: price(SAMPLE_ORDER.goods),
    packaging: price(SAMPLE_ORDER.packaging),
    shipping: price(SAMPLE_ORDER.shipping),
    collection: price(SAMPLE_ORDER.collection),
    ads: price(SAMPLE_ORDER.ads),
    returnShipping: price(SAMPLE_ORDER.returnShipping),
    received: price(ORDER_RECEIVED),
    profit: price(ORDER_PROFIT),
    loss: price(ORDER_RETURN_LOSS),
  };

  const known = (line: OrderLine) => JOURNEY_STEPS.indexOf(LINE[line].from) <= at;
  const spent = ORDER_LINES.filter(({ id }) => id !== "value" && id !== "profit" && known(id)).reduce((sum, { amount }) => sum + amount, 0);
  const left = (known("value") ? SAMPLE_ORDER.price : 0) - spent;
  // Before the order there is nothing to cut; after the transfer what is left is in the merchant's hands.
  const stage = !known("value") ? "is-before" : at >= JOURNEY_STEPS.indexOf("transfer") ? "is-paid" : "is-due";

  const step = JOURNEY_STEPS[at];

  return (
    <section className="dark lz-panel zm-road" data-ground="dark" id="how" aria-labelledby="how-heading" data-section="journey">
      <div className="lz-in">
        <SectionHead id="how-heading" heading={copy.heading} lead={copy.lead} />

        <div className="zm-road__body">
          <ol className="zm-steps" ref={list}>
            {JOURNEY_STEPS.map((id) => {
              const { title, body, time, money: line } = copy.steps[id];
              return (
                <li key={id}>
                  <div>
                    <p className="zm-steps__meta">
                      <b>{copy.who[WHO[id]]}</b>
                      <span>{time}</span>
                    </p>
                    <h3>{title}</h3>
                    <p>
                      <Keyed text={body} />
                    </p>
                    <p className="zm-steps__money">{fill(line, money)}</p>
                  </div>
                  {id === "profit" ? (
                    <dl className="zm-order-sum" aria-label={copy.sumLabel}>
                      {BARS.map((bar) => (
                        <div key={bar.id} className={isSum(bar.id) ? `is-sum${bar.id === "profit" ? " is-end" : ""}` : undefined}>
                          <dt>{copy.sum[bar.id]}</dt>
                          <dd>
                            <b>{isSum(bar.id) ? price(bar.amount) : minus(bar.amount)}</b>
                            <i aria-hidden style={{ "--from": share(bar.from), "--size": share(bar.amount) } as CSSProperties} />
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <OrderScene id={id} copy={copy} locale={locale} />
                  )}
                </li>
              );
            })}
          </ol>

          <aside className={`zm-money ${stage}${step === "profit" ? " is-end" : ""}`} aria-label={copy.cardLabel}>
            <div className="zm-money__order">
              <img src="/product/iphone.webp" width={578} height={800} alt="" loading="lazy" decoding="async" />
              <p>
                <b className="ltr">{SAMPLE_ORDER.number}</b>
                <span>{copy.product}</span>
              </p>
              <em key={step}>{copy.steps[step].status}</em>
            </div>
            <ol>
              {JOURNEY_STEPS.map((id, i) => (
                <li key={id} className={`${i <= at ? "is-read" : ""}${i === at ? " is-at" : ""}`}>
                  {copy.steps[id].title} <small>{copy.steps[id].time}</small>
                </li>
              ))}
            </ol>
            <div className="zm-money__left">
              <p>
                {copy.leftLabel} <b key={left}>{left < 0 ? minus(-left) : price(left)}</b>
              </p>
              <div className="zm-money__bar" aria-hidden>
                {PARTS.map((id) => (
                  <i key={id} className={id !== "profit" && known(id) ? "is-spent" : undefined} style={{ flexGrow: LINE[id].amount }} />
                ))}
              </div>
            </div>
          </aside>
        </div>

        <div className="zm-back">
          <div>
            <h3>{copy.back.title}</h3>
            <p>{fill(copy.back.body, money)}</p>
          </div>
          <b>{fill(copy.back.result, money)}</b>
        </div>
        <p className="zm-note">{copy.note}</p>
      </div>
    </section>
  );
}
