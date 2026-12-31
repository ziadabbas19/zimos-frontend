"use client";

/* eslint-disable @next/next/no-img-element -- the captures are already sized and compressed for the page. */
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionary";
import { asset } from "@/lib/asset";
import { fill, formatDeduction, formatPrice } from "@/lib/format";
import { ORDER_LINES, ORDER_PROFIT, ORDER_RECEIVED, SAMPLE_OFFERS, SAMPLE_ORDER } from "@/lib/sample-store";
import { ChartBar, Check, House, Package, User } from "./duo-icons";
import { Keyed } from "./keyed";
import { SectionLabel } from "./section-label";

const two = (n: number) => String(n).padStart(2, "0");
const kth = (k: number) => ({ "--k": k }) as CSSProperties;

/** The week's profit, day by day, as each bar's height (an example's figures). */
const WEEK = [38, 52, 44, 66, 58, 82, 96];

/** How long each step stays open while the journey plays by itself. */
const STEP_MS = 6500;

/**
 * An order's road on the panel that follows the theme (light blue by day,
 * night blue by night), from the ad that brought it to the profit it left:
 * five steps down one side, and beside them a phone showing the screen each
 * one happens on — the ad, the sales page, the confirmation queue with its
 * counts and the orders waiting, the shipment with its courier, its address
 * and its road, the sum with the week's chart — drawn in HTML, animated in
 * CSS, over the phone's own tab bar. Each step ends with what it does to the
 * order's money; the whole sum (order-sum.tsx, `children`) stands under both.
 *
 * The steps play one after the other by themselves: the open step's line
 * fills, and when it is full the next one opens. The line is a CSS
 * animation, so it holds while the pointer or the focus is on the list or
 * the section is off screen, and never starts under reduced motion.
 * Choosing a step stops the play there. Each step is a button that opens
 * its own paragraph; the phone is decoration, and the words say the same.
 */
export function OrderJourney({ copy, locale, children }: { copy: Pick<Dictionary["journey"], "kicker" | "heading" | "intro" | "steps" | "demo" | "sum" | "note">; locale: Locale; children?: ReactNode }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const baseId = useId();
  const { steps, demo, sum } = copy;
  const money = (pounds: number) => formatPrice(pounds * 100, "EGP", locale);
  const figures = {
    price: money(SAMPLE_ORDER.price),
    ads: money(SAMPLE_ORDER.ads),
    shipping: money(SAMPLE_ORDER.shipping),
    collection: money(SAMPLE_ORDER.collection),
    received: money(ORDER_RECEIVED),
    profit: money(ORDER_PROFIT),
  };

  return (
    <section className="zm-night zm-sec" id="how" aria-labelledby="zm-how" data-section="journey">
      <div className="zm-in">
        <header className="zm-sh rv">
          <SectionLabel n="05" text={copy.kicker} />
          <h2 id="zm-how">{copy.heading}</h2>
          <p>
            <Keyed text={copy.intro} />
          </p>
        </header>

        <div className="zm-jgrid">
          <ol className={playing ? "zm-jlist" : "zm-jlist is-held"} style={{ "--dur": `${STEP_MS}ms` } as CSSProperties}>
            {steps.map((item, i) => {
              const open = i === step;
              return (
                <li key={item.id} className={open ? "zm-js on" : "zm-js"}>
                  {open && playing ? <i key={step} className="bar" aria-hidden onAnimationEnd={() => setStep((at) => (at + 1) % steps.length)} /> : null}
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`${baseId}-${item.id}`}
                    onClick={() => {
                      setPlaying(false);
                      setStep(i);
                    }}
                  >
                    <span className="n ltr" aria-hidden>
                      {two(i + 1)}
                    </span>
                    <span>
                      <small>{item.label}</small>
                      <b>{item.title}</b>
                    </span>
                  </button>
                  <p id={`${baseId}-${item.id}`} hidden={!open}>
                    <Keyed text={item.body} />
                    <em>{fill(item.money, figures)}</em>
                  </p>
                </li>
              );
            })}
          </ol>

          <div className="zm-jstage rv" aria-hidden>
            <div className="zm-jph">
              <Demo step={step} demo={demo} sum={sum} locale={locale} />
              <div className="zm-tabbar">
                <i className="on">
                  <House size={16} />
                </i>
                <i>
                  <Package size={16} />
                </i>
                <i>
                  <ChartBar size={16} />
                </i>
                <i>
                  <User size={16} />
                </i>
              </div>
            </div>
          </div>
        </div>

        {children}

        <p className="zm-cap">{copy.note}</p>
      </div>
    </section>
  );
}

function Demo({ step, demo, sum, locale }: { step: number; demo: Dictionary["journey"]["demo"]; sum: Dictionary["journey"]["sum"]; locale: Locale }) {
  const money = (pounds: number) => formatPrice(pounds * 100, "EGP", locale);
  const price = money(SAMPLE_ORDER.price);
  const phone = <img src={asset("/product/iphone.webp")} width={578} height={800} alt="" loading="lazy" decoding="async" />;
  if (step === 0) {
    return (
      <div className="zm-jin" key="ad">
        <div className="who">
          <i />
          <span>
            <b>{demo.storeName}</b>
            <small>{demo.sponsored}</small>
          </span>
        </div>
        <p>{fill(demo.adText, { price })}</p>
        <div className="img">{phone}</div>
        <div className="cta">
          <span>
            <b>{demo.product}</b>
            <br />
            <span className="site ltr">yourstore.zimos.co</span>
          </span>
          <em>{demo.shopNow}</em>
        </div>
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="zm-jin" key="page">
        <div className="img img--short">{phone}</div>
        <div className="row title">
          <span>{demo.product}</span>
          <span>{price}</span>
        </div>
        {demo.fields.map((field, k) => (
          <div key={field} className="zm-fld" style={kth(k)}>
            {field}
          </div>
        ))}
        <div className="zm-bump">
          <i>
            <Check size={10} />
          </i>
          {fill(demo.bump, { now: money(SAMPLE_OFFERS.caseWithPhone), was: money(SAMPLE_OFFERS.case) })}
        </div>
        <div className="zm-order">{demo.orderNow}</div>
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="zm-jin zm-jin--queue" key="confirm">
        <b className="title">{demo.queue}</b>
        <div className="zm-qcount">
          {demo.counts.map((count) => (
            <span key={count.label}>
              <b className="ltr">{count.value}</b>
              {count.label}
            </span>
          ))}
        </div>
        <div className="zm-q">
          <div className="row">
            <b>{demo.orderNumber}</b>
            <em className="zm-risk">{demo.risk}</em>
          </div>
          <div className="row soft">
            <span>{demo.product}</span>
            <span>{price}</span>
          </div>
          <div className="zm-acts">
            <span className="ok">{demo.confirmed}</span>
            <span>{demo.refused}</span>
            <span>{demo.later}</span>
          </div>
        </div>
        {demo.nextOrders.map((order, k) => (
          <div key={order.number} className="zm-q zm-q--slim" style={kth(k)}>
            <div className="row">
              <b>{order.number}</b>
              <em className="zm-risk">{demo.risk}</em>
            </div>
            <div className="row soft">
              <span>{order.item}</span>
              <span>{order.total}</span>
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (step === 3) {
    return (
      <div className="zm-jin" key="ship">
        <b className="title">{demo.shipment}</b>
        <div>
          {[demo.courier, { label: demo.collect, value: price }, demo.deliverTo].map((line) => (
            <div key={line.label} className="zm-kv">
              <span>{line.label}</span>
              <b>{line.value}</b>
            </div>
          ))}
        </div>
        <span className="site">{demo.tracking}</span>
        <div className="zm-trk ltr">ZM-20481-EG</div>
        <ul className="zm-tl">
          {demo.statuses.map((status, k) => (
            <li key={status} style={kth(k)}>
              {status}
              <small>{demo.statusTimes[k]}</small>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="zm-jin" key="profit">
      <b className="title">{demo.profitTitle}</b>
      <div className="zm-pf">
        {ORDER_LINES.filter(({ id }) => id !== "profit").map(({ id, amount }, k) => (
          <div key={id} className="row" style={kth(k)}>
            <span>{sum.lines[id]}</span>
            <b>
              <bdi>{id === "value" ? money(amount) : formatDeduction(amount * 100, "EGP", locale)}</bdi>
            </b>
          </div>
        ))}
        <div className="net">
          <span>{sum.lines.profit}</span>
          <strong>{money(ORDER_PROFIT)}</strong>
        </div>
      </div>
      <div className="zm-bars">
        {WEEK.map((height, k) => (
          <i key={k} style={{ "--h": `${height}%`, "--k": k } as CSSProperties} />
        ))}
      </div>
      <div className="zm-kv">
        <span>{demo.week.label}</span>
        <b className="up ltr">{demo.week.value}</b>
      </div>
    </div>
  );
}
