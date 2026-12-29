"use client";
/* eslint-disable @next/next/no-img-element -- one small picture, already sized and compressed. */

import { useId, useState, type CSSProperties } from "react";
import type { HomeCopy } from "@/content/home";
import { PAY_METHODS, SHOP_COLOURS, type PayMethod, type ShopColour } from "@/content/home/types";
import type { Locale } from "@/i18n/config";
import { formatPrice } from "@/lib/format";
import { LAB_PRICE } from "@/lib/sample-store";
import { SwapSides } from "./icons";
import { SectionHead } from "./section-head";

/** The store's own colours, not the page's: white is read on each of them. */
const COLOURS: Record<ShopColour, string> = { berry: "#9c243b", blue: "#1654c9", green: "#155e4f", navy: "#242438" };

const MARKS: Record<"cash" | "card", string> = {
  cash: "M2 6h20v12H2zM6 12h.1M18 12h.1M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  card: "M2 5h20v14H2zM2 10h20M6 15h4",
};

/** The ways known by a logo: InstaPay's own, and those of the wallets a transfer can come from (public/payments). */
const LOGOS: Record<"instapay" | "wallet", readonly string[]> = { instapay: ["instapay"], wallet: ["vodafone", "orange", "we"] };

/** A way of paying at a glance, before its name is read. Decoration: the name is beside it. */
function PayMark({ method }: { method: PayMethod }) {
  if (method === "instapay" || method === "wallet") {
    return (
      <i className="zm-pay__logos" aria-hidden>
        {LOGOS[method].map((logo) => (
          <img key={logo} src={`/payments/${logo}.png`} width={logo === "instapay" ? 152 : 96} height={96} alt="" loading="lazy" decoding="async" />
        ))}
      </i>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={MARKS[method]} />
    </svg>
  );
}

/**
 * Two sections on one small store: a name and a colour to try on it, then the
 * end of an order in it, paid each way a store can take. They share the name
 * and the colour, so the store a visitor made is the one that is paid. All of
 * it stays in the browser, and nothing typed is sent or kept.
 */
export function StoreLab({ lab, payments, locale }: { lab: HomeCopy["lab"]; payments: HomeCopy["payments"]; locale: Locale }) {
  const [typed, setTyped] = useState("");
  const [colour, setColour] = useState<ShopColour>("berry");
  const [flipped, setFlipped] = useState(false);
  const [method, setMethod] = useState<PayMethod>("cash");
  const id = useId();

  const name = typed.trim() || lab.namePlaceholder;
  const price = formatPrice(LAB_PRICE * 100, "EGP", locale);
  const shop = { "--shop": COLOURS[colour] } as CSSProperties;

  return (
    <>
      <section className="lz-sec" id="platform" aria-labelledby="platform-heading" data-section="lab">
        <div className="lz-in zm-lab">
          <div>
            <SectionHead id="platform-heading" heading={lab.heading} lead={lab.lead} />
            <label className="zm-lab__name">
              {lab.nameLabel}
              <input dir="auto" maxLength={28} autoComplete="off" value={typed} placeholder={lab.namePlaceholder} onChange={(event) => setTyped(event.target.value)} />
            </label>
            <div className="zm-lab__ways">
              <fieldset className="zm-lab__colours">
                <legend>{lab.colourLabel}</legend>
                {SHOP_COLOURS.map((one) => (
                  <label key={one} style={{ "--shop": COLOURS[one] } as CSSProperties}>
                    <input type="radio" name={`${id}-colour`} aria-label={lab.colours[one]} checked={one === colour} onChange={() => setColour(one)} />
                  </label>
                ))}
              </fieldset>
              <button type="button" className="lz-link" aria-pressed={flipped} onClick={() => setFlipped(!flipped)}>
                <SwapSides size={20} />
                {lab.flip}
              </button>
            </div>
          </div>

          <div className="zm-lab__ground" style={shop}>
            <div className="zm-shop">
              <p className="zm-shop__bar">
                <b dir="auto">{name}</b>
              </p>
              <div className={`zm-shop__item${flipped ? " is-flipped" : ""}`}>
                <img src="/product/iphone.webp" width={578} height={800} alt={lab.productAlt} loading="lazy" decoding="async" />
                <div>
                  <small>{lab.badge}</small>
                  <h3>{lab.product}</h3>
                  <p>{price}</p>
                  <a href="#payments">{lab.buy}</a>
                </div>
              </div>
            </div>
            <p className="zm-lab__note">{lab.note}</p>
          </div>
        </div>
      </section>

      <section className="lz-sec" id="payments" aria-labelledby="payments-heading" data-section="payments">
        <div className="lz-in zm-lab">
          <div>
            <SectionHead id="payments-heading" heading={payments.heading} lead={payments.lead} />
            <fieldset className="zm-pay">
              <legend className="sr-only">{payments.listLabel}</legend>
              {PAY_METHODS.map((one) => (
                <label key={one}>
                  <PayMark method={one} />
                  <span>{payments.methods[one].title}</span>
                  <small>{payments.methods[one].tag}</small>
                  <input type="radio" name={`${id}-pay`} checked={one === method} onChange={() => setMethod(one)} />
                </label>
              ))}
            </fieldset>
          </div>

          <div className="zm-lab__ground" style={shop}>
            <div className="zm-shop">
              <p className="zm-shop__bar">
                <b dir="auto">{name}</b> <span>{payments.summary}</span>
              </p>
              <p className="zm-shop__line">
                <img src="/product/iphone.webp" width={578} height={800} alt="" loading="lazy" decoding="async" />
                <span>{lab.product}</span> <b>{price}</b>
              </p>
              <div aria-live="polite">
                {PAY_METHODS.map((one) => (
                  <div key={one} hidden={one !== method}>
                    <div className="zm-shop__how">
                      <PayMark method={one} />
                      <h3>{payments.methods[one].title}</h3>
                      <p>{payments.methods[one].body}</p>
                    </div>
                    <p className="zm-shop__line">
                      <span>{payments.methods[one].due}</span> <b>{price}</b>
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <p className="zm-lab__note">{payments.note}</p>
          </div>
        </div>
      </section>
    </>
  );
}
